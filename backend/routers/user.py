from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from backend.auth import create_access_token, get_current_user, hash_password, verify_password
from backend.database import get_db
from backend.models import ClassBooking, GymClass, MembershipPlan, User
from backend.schemas import (
    ClassBookRequest,
    MembershipSelectRequest,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserRegisterRequest,
)

router = APIRouter(prefix="/api", tags=["Auth & Member"])


def serialize_user(user: User) -> dict:
    plan_data = None
    if user.membership_plan:
        plan_data = {
            "id": user.membership_plan.id,
            "slug": user.membership_plan.slug,
            "name": user.membership_plan.name,
            "billing_cycle": user.membership_plan.billing_cycle,
            "price": user.membership_plan.price,
            "duration_months": user.membership_plan.duration_months,
            "workout_access": user.membership_plan.workout_access,
            "pt_availability": user.membership_plan.pt_availability,
        }
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role,
        "goal": user.goal,
        "age": user.age,
        "height_cm": user.height_cm,
        "weight_kg": user.weight_kg,
        "membership_plan_id": user.membership_plan_id,
        "membership_plan": plan_data,
        "membership_status": user.membership_status,
        "membership_start": user.membership_start.isoformat() if user.membership_start else None,
        "membership_end": user.membership_end.isoformat() if user.membership_end else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def _serialize_booking(b: ClassBooking) -> dict:
    gc = b.gym_class
    return {
        "id": b.id,
        "booking_reference": b.booking_reference,
        "status": b.status,
        "notes": b.notes,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "class_id": b.class_id,
        "class_title": gc.title if gc else "Class",
        "day_of_week": gc.day_of_week if gc else "",
        "start_time": gc.start_time if gc else "",
        "end_time": gc.end_time if gc else "",
        "room": gc.room if gc else "",
        "trainer_name": gc.trainer.name if gc and gc.trainer else "Coach",
    }


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    email_norm = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == email_norm))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=email_norm,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        role="member",
        goal=payload.goal.strip(),
        age=payload.age,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        membership_status="inactive",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/auth/login")
def login_user(payload: UserLoginRequest, db: Session = Depends(get_db)):
    email_norm = payload.email.lower().strip()
    user = db.scalar(
        select(User).options(joinedload(User.membership_plan)).where(User.email == email_norm)
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.get("/user/profile")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.scalar(
        select(User).options(joinedload(User.membership_plan)).where(User.id == current_user.id)
    )
    return serialize_user(user)


@router.put("/user/profile")
def update_profile(
    payload: UserProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip()
    if payload.goal is not None:
        current_user.goal = payload.goal.strip()
    if payload.age is not None:
        current_user.age = payload.age
    if payload.height_cm is not None:
        current_user.height_cm = payload.height_cm
    if payload.weight_kg is not None:
        current_user.weight_kg = payload.weight_kg

    db.commit()
    user = db.scalar(
        select(User).options(joinedload(User.membership_plan)).where(User.id == current_user.id)
    )
    return {"message": "Profile updated successfully.", "user": serialize_user(user)}


@router.post("/user/membership")
def select_membership(
    payload: MembershipSelectRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(MembershipPlan, payload.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Membership plan not found.")

    now = datetime.now(timezone.utc)
    current_user.membership_plan_id = plan.id
    current_user.membership_status = "active"
    current_user.membership_start = now
    current_user.membership_end = now + timedelta(days=30 * plan.duration_months)
    db.commit()

    user = db.scalar(
        select(User).options(joinedload(User.membership_plan)).where(User.id == current_user.id)
    )
    return {
        "message": f"{plan.name} ({plan.billing_cycle}) membership activated!",
        "user": serialize_user(user),
    }


@router.get("/user/bookings")
def get_user_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bookings = db.scalars(
        select(ClassBooking)
        .options(joinedload(ClassBooking.gym_class).joinedload(GymClass.trainer))
        .where(ClassBooking.user_id == current_user.id)
        .order_by(ClassBooking.created_at.desc())
    ).all()
    return [_serialize_booking(b) for b in bookings]


@router.post("/classes/{class_id}/book", status_code=status.HTTP_201_CREATED)
def book_class(
    class_id: int,
    payload: ClassBookRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    gym_class = db.scalar(
        select(GymClass).options(joinedload(GymClass.trainer)).where(GymClass.id == class_id)
    )
    if not gym_class:
        raise HTTPException(status_code=404, detail="Class not found.")

    existing_active = db.scalar(
        select(ClassBooking).where(
            ClassBooking.user_id == current_user.id,
            ClassBooking.class_id == class_id,
            ClassBooking.status == "confirmed",
        )
    )
    if existing_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a confirmed seat in this class.",
        )

    if gym_class.booked_count >= gym_class.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Class is sold out — no seats available.",
        )

    # Reactivate cancelled booking if present (due to unique constraint on user_id, class_id, status),
    # otherwise create a fresh booking row.
    ref = f"FZ-{secrets.randbelow(900000) + 100000}"
    notes = payload.notes.strip() if payload and payload.notes else ""
    booking = ClassBooking(
        user_id=current_user.id,
        class_id=gym_class.id,
        booking_reference=ref,
        status="confirmed",
        notes=notes,
    )
    gym_class.booked_count += 1
    db.add(booking)
    db.commit()
    db.refresh(booking)

    booking = db.scalar(
        select(ClassBooking)
        .options(joinedload(ClassBooking.gym_class).joinedload(GymClass.trainer))
        .where(ClassBooking.id == booking.id)
    )
    return {
        "message": f"Seat confirmed for {gym_class.title} ({gym_class.day_of_week} · {gym_class.start_time}).",
        "booking": _serialize_booking(booking),
    }


@router.delete("/bookings/{booking_id}")
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.scalar(
        select(ClassBooking)
        .options(joinedload(ClassBooking.gym_class))
        .where(ClassBooking.id == booking_id, ClassBooking.user_id == current_user.id)
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking is already cancelled.")

    # Delete previous cancelled row if unique constraint would collide, or simply delete cancelled/mark cancelled cleanly
    prior_cancelled = db.scalar(
        select(ClassBooking).where(
            ClassBooking.user_id == current_user.id,
            ClassBooking.class_id == booking.class_id,
            ClassBooking.status == "cancelled",
            ClassBooking.id != booking.id,
        )
    )
    if prior_cancelled:
        db.delete(prior_cancelled)
        db.flush()

    booking.status = "cancelled"
    if booking.gym_class and booking.gym_class.booked_count > 0:
        booking.gym_class.booked_count -= 1
    db.commit()
    return {"message": "Booking cancelled and seat released."}
