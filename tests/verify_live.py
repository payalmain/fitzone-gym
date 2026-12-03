from __future__ import annotations

import http.client
import json
import threading
import time
from pathlib import Path

import uvicorn

from backend.main import app


def http_req(port: int, path: str, method: str = "GET", body: dict | None = None, token: str = ""):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    payload = json.dumps(body).encode("utf-8") if body is not None else None
    try:
        conn.request(method, path, body=payload, headers=headers)
        resp = conn.getresponse()
        raw = resp.read()
        ctype = resp.getheader("Content-Type", "")
        parsed = json.loads(raw.decode("utf-8")) if "application/json" in ctype else raw
        return resp.status, ctype, parsed
    finally:
        conn.close()


def main():
    root = Path(__file__).resolve().parent.parent
    db_file = root / "fitzone_demo.db"
    if db_file.exists():
        db_file.unlink()

    port = 8011
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    results = {"ok": False, "error": None}

    def run_tests():
        try:
            ready = False
            for _ in range(80):
                if server.started:
                    ready = True
                    break
                time.sleep(0.25)
            if not ready:
                # Try direct HTTP ping even if server.started flag lags
                for _ in range(20):
                    try:
                        code, _, health = http_req(port, "/api/health")
                        if code == 200 and health.get("status") == "ok":
                            ready = True
                            break
                    except Exception:
                        time.sleep(0.25)
            assert ready, "Uvicorn server failed to start in main thread"
            code, _, health = http_req(port, "/api/health")
            assert code == 200 and health.get("status") == "ok"
            print("1. Live Uvicorn server ready:", health, flush=True)
            _execute_http_suite(port)
            results["ok"] = True
        except Exception as exc:
            import traceback
            results["error"] = traceback.format_exc()
        finally:
            server.should_exit = True

    t = threading.Thread(target=run_tests, daemon=True)
    t.start()
    try:
        server.run()
    finally:
        t.join(timeout=5)
        if db_file.exists():
            db_file.unlink()
    if not results["ok"]:
        raise AssertionError(results["error"] or "Verification failed")


def _execute_http_suite(port: int):

        # Static HTML, CSS, JS checks
        for path in [
            "/",
            "/admin",
            "/static/css/styles.css",
            "/static/css/admin.css",
            "/static/js/api.js",
            "/static/js/app.js",
            "/static/js/admin.js",
            "/static/js/components/ui.js",
            "/static/js/components/calculators.js",
            "/static/js/components/modals.js",
            "/static/images/hero-gym.jpg",
            "/static/images/about-gym.jpg",
        ]:
            code, _, _ = http_req(port, path)
            assert code == 200, f"Static {path} returned {code}"
        print("2. All HTML, CSS, JS, hero & about images returned HTTP 200", flush=True)

        # Overview & all dynamic images
        code, _, ov = http_req(port, "/api/overview")
        assert code == 200
        assert len(ov["programs"]) == 8, f"Expected 8 programs, got {len(ov['programs'])}"
        assert len(ov["plans"]) == 3, f"Expected 3 plans, got {len(ov['plans'])}"
        assert len(ov["trainers"]) >= 6
        assert len(ov["transformations"]) == 3
        assert len(ov["blogs"]) == 3

        for img_url in (
            [p["image_url"] for p in ov["programs"]]
            + [t["image_url"] for t in ov["trainers"]]
            + [tr["image_url"] for tr in ov["transformations"]]
            + [b["image_url"] for b in ov["blogs"]]
        ):
            c, ctype, _ = http_req(port, img_url)
            assert c == 200 and "image/" in ctype, f"Broken image {img_url}: {c} {ctype}"
        print("3. All 8 programs, 3 plans, 6 trainers, 3 transformations, 3 blogs & 20+ images verified", flush=True)

        # Member registration, profile edit, membership activation
        code, _, reg = http_req(
            port,
            "/api/auth/register",
            "POST",
            {
                "full_name": "Live Verification User",
                "email": "live.verify@example.com",
                "phone": "+1 555 222 3333",
                "password": "Password123",
                "goal": "Muscle Building",
            },
        )
        assert code == 201, reg
        user_token = reg["access_token"]

        code, _, prof = http_req(
            port,
            "/api/user/profile",
            "PUT",
            {"weight_kg": 75.0, "height_cm": 180.0, "age": 27},
            token=user_token,
        )
        assert code == 200 and prof["user"]["weight_kg"] == 75.0

        code, _, mem = http_req(
            port,
            "/api/user/membership",
            "POST",
            {"plan_id": ov["plans"][1]["id"], "payment_method": "card"},
            token=user_token,
        )
        assert code == 200 and mem["user"]["membership_status"] == "active"
        print("4. User registration, profile update & membership activation passed", flush=True)

        # Class booking & full-class enforcement
        code, _, classes = http_req(port, "/api/classes", token=user_token)
        assert code == 200
        full_cls = next(c for c in classes if c["is_full"])
        open_cls = next(c for c in classes if not c["is_full"])
        initial_seats = open_cls["seats_available"]

        code, _, blocked = http_req(port, f"/api/classes/{full_cls['id']}/book", "POST", {}, token=user_token)
        assert code == 400 and "no seats available" in blocked["detail"].lower()

        code, _, booked = http_req(
            port,
            f"/api/classes/{open_cls['id']}/book",
            "POST",
            {"notes": "Test booking"},
            token=user_token,
        )
        assert code == 201, booked
        booking_id = booked["booking"]["id"]

        code, _, classes_after = http_req(port, "/api/classes", token=user_token)
        updated_open = next(c for c in classes_after if c["id"] == open_cls["id"])
        assert updated_open["seats_available"] == initial_seats - 1
        assert updated_open["already_booked"] is True

        code, _, _ = http_req(port, f"/api/bookings/{booking_id}", "DELETE", token=user_token)
        assert code == 200
        print("5. Class booking, sold-out rejection, seat decrement & cancellation passed", flush=True)

        # Contact & Newsletter
        code, _, c_res = http_req(
            port,
            "/api/contact",
            "POST",
            {
                "name": "Sarah Jenkins",
                "email": "sarah.j@example.com",
                "phone": "+1 555 444 1212",
                "interest": "Membership",
                "message": "Would like to schedule a tour this Friday morning.",
            },
        )
        assert code == 201
        code, _, n_res = http_req(port, "/api/newsletter", "POST", {"email": "sarah.j@example.com"})
        assert code == 201
        print("6. Contact enquiry & newsletter subscription passed", flush=True)

        # Admin RBAC, Dashboard, CRUD
        code, _, _ = http_req(port, "/api/admin/dashboard", token=user_token)
        assert code == 403

        code, _, adm_login = http_req(
            port,
            "/api/auth/login",
            "POST",
            {"email": "admin@fitzone.club", "password": "Admin@123"},
        )
        assert code == 200
        adm_token = adm_login["access_token"]

        code, _, dash = http_req(port, "/api/admin/dashboard", token=adm_token)
        assert code == 200 and dash["metrics"]["total_trainers"] >= 6

        code, _, tr_add = http_req(
            port,
            "/api/admin/trainers",
            "POST",
            {
                "name": "Temp Test Coach",
                "role": "Guest Coach",
                "specialization": "Mobility",
                "experience_years": 4,
                "certifications": ["NASM-CPT"],
                "bio": "Experienced mobility and conditioning coach.",
            },
            token=adm_token,
        )
        assert code == 201
        tr_id = tr_add["id"]
        assert http_req(port, f"/api/admin/trainers/{tr_id}", "DELETE", token=adm_token)[0] == 200

        code, _, cls_add = http_req(
            port,
            "/api/admin/classes",
            "POST",
            {
                "title": "Temp Test WOD",
                "day_of_week": "Friday",
                "trainer_id": ov["trainers"][0]["id"],
                "start_time": "04:00 PM",
                "end_time": "05:00 PM",
                "room": "Turf Zone",
                "capacity": 15,
            },
            token=adm_token,
        )
        assert code == 201
        cls_id = cls_add["id"]
        assert http_req(port, f"/api/admin/classes/{cls_id}", "DELETE", token=adm_token)[0] == 200

        code, _, enqs = http_req(port, "/api/admin/enquiries", token=adm_token)
        assert code == 200 and len(enqs) >= 1
        assert http_req(
            port,
            f"/api/admin/enquiries/{enqs[0]['id']}",
            "PATCH",
            {"status": "resolved"},
            token=adm_token,
        )[0] == 200
        print("7. Admin RBAC, analytics, trainer/class/enquiry CRUD passed", flush=True)
        print("ALL FITZONE LIVE HTTP VERIFICATION CHECKS PASSED!", flush=True)


if __name__ == "__main__":
    main()
