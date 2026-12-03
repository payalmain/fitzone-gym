from __future__ import annotations

from pathlib import Path

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from backend.auth import get_current_user, require_admin
from backend.database import Base, SessionLocal, engine
from backend.main import app
from backend.routers import admin, public, user
from backend.schemas import (
    AdminClassCreate,
    AdminEnquiryUpdate,
    AdminMembershipUpdate,
    AdminTrainerCreate,
    ClassBookRequest,
    ContactEnquiryRequest,
    MembershipSelectRequest,
    NewsletterRequest,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserRegisterRequest,
)
from backend.seed import seed_database


def run_verification():
    root = Path(__file__).resolve().parent.parent
    db_file = root / "fitzone_demo.db"

    # 1. Verify FastAPI OpenAPI schema generation (checks all routes, schemas, dependencies)
    schema = app.openapi()
    assert "/api/health" in schema["paths"]
    assert "/api/overview" in schema["paths"]
    assert "/api/classes/{class_id}/book" in schema["paths"]
    assert "/api/admin/dashboard" in schema["paths"]
    print(f"1. OpenAPI schema verified ({len(schema['paths'])} endpoints)")

    # 2. Initialize Fresh DB & Seed
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)

        health = public.health_check(db)
        assert health["status"] == "ok" and health["records_ready"] is True
        print("2. Database health & seed verified:", health)

        # 3. Overview, Programs (8), Plans (3), Trainers (6), Transformations (3), Blogs (3), Images
        ov = public.get_overview(current_user=None, db=db)
        assert len(ov["programs"]) == 8
        assert len(ov["plans"]) == 3
        assert len(ov["trainers"]) == 6
        assert len(ov["transformations"]) == 3
        assert len(ov["blogs"]) == 3

        for rel in (
            ["/static/images/hero-gym.jpg", "/static/images/about-gym.jpg"]
            + [p["image_url"] for p in ov["programs"]]
            + [t["image_url"] for t in ov["trainers"]]
            + [tr["image_url"] for tr in ov["transformations"]]
            + [b["image_url"] for b in ov["blogs"]]
        ):
            img_path = root / rel.lstrip("/")
            assert img_path.exists() and img_path.stat().st_size > 10_000, f"Missing/empty image: {rel}"
        print("3. All 8 programs, 3 plans, 6 trainers, 3 transformations, 3 blogs & 22 image files verified")

        # 4. User registration, duplicate prevention, login, profile update, membership selection
        reg = user.register_user(
            UserRegisterRequest(
                full_name="Verification Athlete",
                email="verify.athlete@example.com",
                phone="+1 555 202 9090",
                password="StrongPassword1",
                goal="Muscle Building",
            ),
            db=db,
        )
        token = reg["access_token"]
        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
        current = get_current_user(creds, db)

        # Profile update
        prof = user.update_profile(
            UserProfileUpdateRequest(age=28, height_cm=180, weight_kg=78.5),
            current_user=current,
            db=db,
        )
        assert prof["user"]["weight_kg"] == 78.5

        # Membership activation
        plan_id = ov["plans"][1]["id"]
        mem = user.select_membership(
            MembershipSelectRequest(plan_id=plan_id, payment_method="card"),
            current_user=current,
            db=db,
        )
        assert mem["user"]["membership_status"] == "active"
        assert mem["user"]["membership_plan"]["id"] == plan_id
        print("4. Registration, JWT auth, profile update & membership activation verified")

        # 5. Schedule & Booking rules (allow open class, block sold-out class, cancel restores seat)
        classes = public.list_classes(day=None, current_user=current, db=db)
        full_cls = next(c for c in classes if c["is_full"])
        open_cls = next(c for c in classes if not c["is_full"])
        seats_before = open_cls["seats_available"]

        try:
            user.book_class(full_cls["id"], ClassBookRequest(), current_user=current, db=db)
            raise AssertionError("Booking a full class should have failed")
        except HTTPException as exc:
            assert exc.status_code == 400
            assert "no seats available" in exc.detail.lower()

        booked = user.book_class(
            open_cls["id"],
            ClassBookRequest(notes="Test note"),
            current_user=current,
            db=db,
        )
        booking_id = booked["booking"]["id"]
        assert booked["booking"]["booking_reference"].startswith("FZ-")

        classes_after = public.list_classes(day=None, current_user=current, db=db)
        updated_open = next(c for c in classes_after if c["id"] == open_cls["id"])
        assert updated_open["seats_available"] == seats_before - 1
        assert updated_open["already_booked"] is True

        user.cancel_booking(booking_id, current_user=current, db=db)
        classes_restored = public.list_classes(day=None, current_user=current, db=db)
        restored_open = next(c for c in classes_restored if c["id"] == open_cls["id"])
        assert restored_open["seats_available"] == seats_before
        print("5. Class schedule, sold-out lock, booking confirmation & cancellation verified")

        # 6. Contact & Newsletter
        c_res = public.submit_contact_enquiry(
            ContactEnquiryRequest(
                name="Demo Client",
                email="client@fitnessbiz.com",
                phone="+1 555 777 8888",
                interest="Personal Training",
                message="Requesting corporate gym demo consultation.",
            ),
            db=db,
        )
        assert c_res["enquiry_id"] > 0

        n1 = public.subscribe_newsletter(NewsletterRequest(email="news.demo@example.com"), db=db)
        assert n1["already_subscribed"] is False
        n2 = public.subscribe_newsletter(NewsletterRequest(email="news.demo@example.com"), db=db)
        assert n2["already_subscribed"] is True
        print("6. Contact enquiry & newsletter subscription verified")

        # 7. Admin RBAC & Full Admin Dashboard CRUD
        try:
            require_admin(current)
            raise AssertionError("Member should not pass require_admin")
        except HTTPException as exc:
            assert exc.status_code == 403

        adm_login = user.login_user(
            UserLoginRequest(email="admin@fitzone.club", password="Admin@123"),
            db=db,
        )
        adm_creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=adm_login["access_token"])
        adm_user = require_admin(get_current_user(adm_creds, db))

        dash = admin.get_admin_dashboard(_admin=adm_user, db=db)
        assert dash["metrics"]["total_trainers"] == 6
        assert len(dash["charts"]["weekly_occupancy"]) == 7
        assert len(dash["charts"]["monthly_growth"]) == 6

        # Admin Trainer Create -> Delete
        tr_res = admin.admin_create_trainer(
            AdminTrainerCreate(
                name="Temp Coach",
                role="Mobility Coach",
                specialization="Flexibility",
                experience_years=5,
                certifications=["FRC"],
                bio="Certified joint mobility and recovery coach.",
            ),
            _admin=adm_user,
            db=db,
        )
        admin.admin_delete_trainer(tr_res["id"], _admin=adm_user, db=db)

        # Admin Class Create -> Delete
        cls_res = admin.admin_create_class(
            AdminClassCreate(
                title="Evening Recovery Flow",
                day_of_week="Sunday",
                trainer_id=ov["trainers"][3]["id"],
                start_time="05:00 PM",
                end_time="06:00 PM",
                room="Zen Studio",
                capacity=16,
            ),
            _admin=adm_user,
            db=db,
        )
        admin.admin_delete_class(cls_res["id"], _admin=adm_user, db=db)

        # Admin Membership & Enquiry Update
        admin.admin_update_membership(
            current.id,
            AdminMembershipUpdate(membership_plan_id=ov["plans"][2]["id"], membership_status="active"),
            _admin=adm_user,
            db=db,
        )
        enqs = admin.admin_list_enquiries(_admin=adm_user, db=db)
        assert len(enqs) >= 1
        admin.admin_update_enquiry(enqs[0]["id"], AdminEnquiryUpdate(status="resolved"), _admin=adm_user, db=db)
        print("7. Admin RBAC, analytics charts data, trainer/class/membership/enquiry CRUD verified")

        # 8. Static HTML/CSS/JS presence, ID matching, images & ES module imports
        import re

        for f in [
            "static/index.html",
            "static/admin.html",
            "static/css/styles.css",
            "static/css/admin.css",
            "static/js/api.js",
            "static/js/app.js",
            "static/js/admin.js",
            "static/js/components/ui.js",
            "static/js/components/calculators.js",
            "static/js/components/modals.js",
        ]:
            fp = root / f
            assert fp.exists() and fp.stat().st_size > 200, f"Missing frontend file: {f}"

        index_html = (root / "static/index.html").read_text(encoding="utf-8")
        for src in re.findall(r'<img[^>]+src="([^"]+)"', index_html):
            assert (root / src.lstrip("/")).exists(), f"Missing HTML img: {src}"

        html_ids = set(re.findall(r'id="([^"]+)"', index_html))
        dynamic_modal_ids = {
            "booking-notes",
            "booking-modal-err",
            "cancel-book-modal",
            "confirm-book-modal",
            "done-booking-btn",
        }
        for js_name in ["static/js/app.js", "static/js/components/calculators.js"]:
            code = (root / js_name).read_text(encoding="utf-8")
            for elem_id in re.findall(r'getElementById\("([^"]+)"\)', code):
                if elem_id not in dynamic_modal_ids:
                    assert elem_id in html_ids, f"{js_name} references missing HTML id: {elem_id}"

        for js_path in (root / "static/js").rglob("*.js"):
            text = js_path.read_text(encoding="utf-8")
            for imp in re.findall(r'from\s+"(\.[^"]+)"', text):
                assert (js_path.parent / imp).resolve().exists(), f"Broken ES import {imp} in {js_path}"

        print("8. All frontend HTML, CSS, IDs, images, and ES module imports verified")
        print("ALL FITZONE VERIFICATION CHECKS PASSED!")
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
        # Re-seed clean initial demo database ready for immediate user demo
        clean_db = SessionLocal()
        try:
            seed_database(clean_db)
        finally:
            clean_db.close()
        engine.dispose()


if __name__ == "__main__":
    run_verification()
