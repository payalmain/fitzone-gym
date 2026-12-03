from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from backend.auth import get_optional_user
from backend.database import ACTIVE_DIALECT, ACTIVE_MODE, get_db
from backend.models import (
    BlogPost,
    ClassBooking,
    ContactEnquiry,
    GymClass,
    MembershipPlan,
    NewsletterSubscriber,
    Program,
    Trainer,
    Transformation,
    User,
)
from backend.schemas import ContactEnquiryRequest, NewsletterRequest

router = APIRouter(prefix="/api", tags=["Public"])

DAY_ORDER = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

TESTIMONIALS = [
    {
        "id": 1,
        "name": "Sophia Alvarez",
        "role": "Premium Member · 14 Months",
        "rating": 5,
        "quote": "FITZONE is in a different league from big-box gyms. Every barbell is calibrated, coaches remember your lifts, and the 6 PM HIIT crowd pushes you to your best.",
        "metric": "-11 kg · 100% Consistency",
    },
    {
        "id": 2,
        "name": "Liam O'Connor",
        "role": "Elite Member · Powerlifter",
        "rating": 5,
        "quote": "Coach Marcus fixed my deadlift setup in 15 minutes. Six months later I pulled 220 kg pain-free. Worth every penny for the platforms and recovery sauna alone.",
        "metric": "+55 kg Deadlift PR",
    },
    {
        "id": 3,
        "name": "Nadia Chen",
        "role": "CrossFit & Mobility Member",
        "rating": 5,
        "quote": "Booking classes takes two taps, capacities are respected so the floor never feels overcrowded, and Maya's mobility classes saved my shoulders.",
        "metric": "180+ Classes Completed",
    },
]

FAQS = [
    {
        "q": "Can I tour FITZONE or book a trial session before joining?",
        "a": "Yes! Submit the contact form or message us on WhatsApp to book a complimentary 1-day VIP gym pass and facility tour with one of our coaches.",
    },
    {
        "q": "Can I upgrade, pause, or switch my membership plan later?",
        "a": "Absolutely. You can upgrade from Basic Monthly to Premium Quarterly or Elite Yearly directly from your member profile at any time, or freeze your membership for travel up to 30 days/year.",
    },
    {
        "q": "What happens if a group class shows 0 seats available?",
        "a": "We cap every class between 12 and 24 athletes so coaches can give real form feedback and everyone gets dedicated equipment. Full classes automatically lock booking to keep floor quality high.",
    },
    {
        "q": "Are beginners welcome in CrossFit and Strength Training?",
        "a": "100%. Every program includes scaled progressions and movement demos. Our onboarding assessment ensures you start with safe loads and clear technique cues.",
    },
    {
        "q": "What are FITZONE's opening hours and parking facilities?",
        "a": "Premium and Elite members enjoy 24/7 biometric access. Staffed coaching hours run 5:30 AM – 10:30 PM daily, with complimentary 2-hour underground valet/member parking.",
    },
]


def _serialize_plan(p: MembershipPlan) -> dict:
    return {
        "id": p.id,
        "slug": p.slug,
        "name": p.name,
        "billing_cycle": p.billing_cycle,
        "duration_months": p.duration_months,
        "price": p.price,
        "original_price": p.original_price,
        "badge": p.badge,
        "workout_access": p.workout_access,
        "pt_availability": p.pt_availability,
        "features": p.features or [],
        "is_popular": p.is_popular,
    }


def _serialize_program(pr: Program) -> dict:
    return {
        "id": pr.id,
        "slug": pr.slug,
        "title": pr.title,
        "category": pr.category,
        "tagline": pr.tagline,
        "description": pr.description,
        "duration": pr.duration,
        "difficulty": pr.difficulty,
        "calories_burn": pr.calories_burn,
        "schedule_note": pr.schedule_note,
        "image_url": pr.image_url,
        "highlights": pr.highlights or [],
        "featured": pr.featured,
    }


def _serialize_trainer(t: Trainer) -> dict:
    return {
        "id": t.id,
        "name": t.name,
        "role": t.role,
        "specialization": t.specialization,
        "experience_years": t.experience_years,
        "certifications": t.certifications or [],
        "bio": t.bio,
        "image_url": t.image_url,
        "rating": t.rating,
        "clients_transformed": t.clients_transformed,
        "availability": t.availability,
        "instagram": t.instagram,
    }


def _serialize_class(c: GymClass, booked_class_ids: set[int]) -> dict:
    seats_left = max(0, c.capacity - c.booked_count)
    return {
        "id": c.id,
        "title": c.title,
        "program_slug": c.program_slug,
        "trainer_id": c.trainer_id,
        "trainer_name": c.trainer.name if c.trainer else "FITZONE Coach",
        "trainer_image": c.trainer.image_url if c.trainer else "/static/images/trainer-1.jpg",
        "day_of_week": c.day_of_week,
        "start_time": c.start_time,
        "end_time": c.end_time,
        "duration_mins": c.duration_mins,
        "room": c.room,
        "capacity": c.capacity,
        "booked_count": c.booked_count,
        "seats_available": seats_left,
        "is_full": seats_left == 0,
        "already_booked": c.id in booked_class_ids,
        "intensity": c.intensity,
    }


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    member_count = db.scalar(select(func.count(User.id))) or 0
    return {
        "status": "ok",
        "app": "FITZONE",
        "mode": ACTIVE_MODE,
        "database_dialect": ACTIVE_DIALECT,
        "records_ready": member_count > 0,
    }


@router.get("/overview")
def get_overview(
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    programs = db.scalars(select(Program).order_by(Program.id)).all()
    plans = db.scalars(select(MembershipPlan).order_by(MembershipPlan.price)).all()
    trainers = db.scalars(select(Trainer).order_by(Trainer.id)).all()
    transformations = db.scalars(select(Transformation).order_by(Transformation.id)).all()
    blogs = db.scalars(select(BlogPost).order_by(BlogPost.id)).all()
    total_classes = db.scalar(select(func.count(GymClass.id))) or 21
    total_members = db.scalar(select(func.count(User.id)).where(User.role == "member")) or 0

    return {
        "mode": ACTIVE_MODE,
        "stats": {
            "members": 2840 + total_members,
            "trainers": len(trainers),
            "experience_years": 12,
            "weekly_classes": total_classes,
        },
        "programs": [_serialize_program(p) for p in programs],
        "plans": [_serialize_plan(p) for p in plans],
        "trainers": [_serialize_trainer(t) for t in trainers],
        "transformations": [
            {
                "id": tr.id,
                "member_name": tr.member_name,
                "age": tr.age,
                "duration_weeks": tr.duration_weeks,
                "program_used": tr.program_used,
                "before_stats": tr.before_stats,
                "after_stats": tr.after_stats,
                "weight_change": tr.weight_change,
                "quote": tr.quote,
                "image_url": tr.image_url,
            }
            for tr in transformations
        ],
        "blogs": [
            {
                "id": b.id,
                "slug": b.slug,
                "title": b.title,
                "category": b.category,
                "read_time": b.read_time,
                "author": b.author,
                "excerpt": b.excerpt,
                "content": b.content,
                "image_url": b.image_url,
                "published_at": b.published_at,
            }
            for b in blogs
        ],
        "testimonials": TESTIMONIALS,
        "faqs": FAQS,
    }


@router.get("/programs")
def list_programs(db: Session = Depends(get_db)):
    programs = db.scalars(select(Program).order_by(Program.id)).all()
    return [_serialize_program(p) for p in programs]


@router.get("/programs/{slug}")
def get_program(slug: str, db: Session = Depends(get_db)):
    program = db.scalar(select(Program).where(Program.slug == slug))
    if not program:
        raise HTTPException(status_code=404, detail="Program not found.")
    return _serialize_program(program)


@router.get("/plans")
def list_plans(db: Session = Depends(get_db)):
    plans = db.scalars(select(MembershipPlan).order_by(MembershipPlan.price)).all()
    return [_serialize_plan(p) for p in plans]


@router.get("/trainers")
def list_trainers(db: Session = Depends(get_db)):
    trainers = db.scalars(select(Trainer).order_by(Trainer.id)).all()
    return [_serialize_trainer(t) for t in trainers]


@router.get("/classes")
def list_classes(
    day: Optional[str] = Query(default=None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    stmt = select(GymClass).options(joinedload(GymClass.trainer)).order_by(GymClass.id)
    if day and day != "All":
        stmt = stmt.where(GymClass.day_of_week == day)
    classes = db.scalars(stmt).all()

    booked_ids: set[int] = set()
    if current_user:
        rows = db.scalars(
            select(ClassBooking.class_id).where(
                ClassBooking.user_id == current_user.id,
                ClassBooking.status == "confirmed",
            )
        ).all()
        booked_ids = set(rows)

    day_rank = {d: i for i, d in enumerate(DAY_ORDER)}
    sorted_classes = sorted(classes, key=lambda c: (day_rank.get(c.day_of_week, 99), c.id))
    return [_serialize_class(c, booked_ids) for c in sorted_classes]


@router.post("/contact", status_code=status.HTTP_201_CREATED)
def submit_contact_enquiry(payload: ContactEnquiryRequest, db: Session = Depends(get_db)):
    enquiry = ContactEnquiry(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        phone=payload.phone.strip(),
        interest=payload.interest.strip(),
        message=payload.message.strip(),
        status="new",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return {
        "message": "Thank you! Our FITZONE concierge team will reach out within 2 hours.",
        "enquiry_id": enquiry.id,
        "status": enquiry.status,
    }


@router.post("/newsletter", status_code=status.HTTP_201_CREATED)
def subscribe_newsletter(payload: NewsletterRequest, db: Session = Depends(get_db)):
    normalized = payload.email.lower().strip()
    existing = db.scalar(select(NewsletterSubscriber).where(NewsletterSubscriber.email == normalized))
    if existing:
        return {
            "message": "You are already subscribed to the FITZONE Weekly Performance Digest!",
            "already_subscribed": True,
        }
    sub = NewsletterSubscriber(email=normalized)
    db.add(sub)
    db.commit()
    return {
        "message": "Subscribed! Watch your inbox for weekly training & macro protocols.",
        "already_subscribed": False,
    }
