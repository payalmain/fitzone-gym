from __future__ import annotations

import re
from typing import Annotated, List, Optional

from pydantic import AfterValidator, BaseModel, Field, field_validator

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_email(v: str) -> str:
    cleaned = v.strip().lower()
    if not EMAIL_RE.match(cleaned) or len(cleaned) > 160:
        raise ValueError("Please enter a valid email address.")
    return cleaned


ValidatedEmail = Annotated[str, AfterValidator(_validate_email)]


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: ValidatedEmail
    phone: str = Field(default="", max_length=30)
    password: str = Field(..., min_length=6, max_length=100)
    goal: str = Field(default="Strength & Conditioning", max_length=120)
    age: Optional[int] = Field(default=None, ge=14, le=100)
    height_cm: Optional[float] = Field(default=None, ge=100, le=250)
    weight_kg: Optional[float] = Field(default=None, ge=30, le=300)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned


class UserLoginRequest(BaseModel):
    email: ValidatedEmail
    password: str = Field(..., min_length=1)


class UserProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    goal: Optional[str] = Field(default=None, max_length=120)
    age: Optional[int] = Field(default=None, ge=14, le=100)
    height_cm: Optional[float] = Field(default=None, ge=100, le=250)
    weight_kg: Optional[float] = Field(default=None, ge=30, le=300)


class MembershipSelectRequest(BaseModel):
    plan_id: int
    payment_method: str = Field(default="card", max_length=40)


class ClassBookRequest(BaseModel):
    class_id: Optional[int] = None
    notes: str = Field(default="", max_length=240)


class ContactEnquiryRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: ValidatedEmail
    phone: str = Field(default="", max_length=30)
    interest: str = Field(default="Membership", max_length=80)
    message: str = Field(..., min_length=10, max_length=2000)


class NewsletterRequest(BaseModel):
    email: ValidatedEmail


# --- Admin Schemas ---

class AdminTrainerCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    role: str = Field(..., min_length=2, max_length=120)
    specialization: str = Field(..., min_length=2, max_length=160)
    experience_years: int = Field(..., ge=1, le=45)
    certifications: List[str] = Field(default_factory=list)
    bio: str = Field(..., min_length=10, max_length=1500)
    image_url: str = Field(default="/static/images/trainer-1.jpg", max_length=255)
    availability: str = Field(default="Mon - Sat", max_length=120)


class AdminTrainerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    role: Optional[str] = Field(default=None, min_length=2, max_length=120)
    specialization: Optional[str] = Field(default=None, min_length=2, max_length=160)
    experience_years: Optional[int] = Field(default=None, ge=1, le=45)
    certifications: Optional[List[str]] = None
    bio: Optional[str] = Field(default=None, min_length=10, max_length=1500)
    availability: Optional[str] = Field(default=None, max_length=120)


class AdminClassCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    program_slug: str = Field(default="strength-training", max_length=60)
    trainer_id: int
    day_of_week: str = Field(..., pattern="^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$")
    start_time: str = Field(..., min_length=3, max_length=20)
    end_time: str = Field(..., min_length=3, max_length=20)
    duration_mins: int = Field(default=60, ge=15, le=180)
    room: str = Field(default="Main Turf Arena", max_length=80)
    capacity: int = Field(default=16, ge=1, le=100)
    intensity: str = Field(default="Intermediate", max_length=30)


class AdminClassUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    trainer_id: Optional[int] = None
    day_of_week: Optional[str] = Field(default=None, pattern="^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$")
    start_time: Optional[str] = Field(default=None, min_length=3, max_length=20)
    end_time: Optional[str] = Field(default=None, min_length=3, max_length=20)
    room: Optional[str] = Field(default=None, max_length=80)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)
    intensity: Optional[str] = Field(default=None, max_length=30)


class AdminMembershipUpdate(BaseModel):
    membership_plan_id: Optional[int] = None
    membership_status: str = Field(..., pattern="^(active|pending|inactive|cancelled)$")


class AdminEnquiryUpdate(BaseModel):
    status: str = Field(..., pattern="^(new|contacted|resolved)$")


class AdminBookingStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(confirmed|cancelled)$")
