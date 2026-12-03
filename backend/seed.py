from __future__ import annotations

from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.auth import hash_password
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


def seed_database(db: Session) -> None:
    """Populate realistic commercial FITZONE demo data if the database is empty."""
    existing_plans = db.scalar(select(MembershipPlan.id).limit(1))
    if existing_plans is not None:
        return

    now = datetime.now(timezone.utc)

    # 1. Membership Plans (3 tiers: Basic Monthly, Premium Quarterly, Elite Yearly)
    plans = [
        MembershipPlan(
            slug="basic-monthly",
            name="Basic",
            billing_cycle="Monthly",
            duration_months=1,
            price=49.0,
            original_price=59.0,
            badge="Starter Access",
            workout_access="Full gym floor & cardio theater (6 AM – 9 PM)",
            pt_availability="1 Fitness Assessment (on onboarding)",
            features=[
                "Unlimited weight room & cardio zone access",
                "Locker room, digital lockers & rain showers",
                "1 onboarding body composition & BMI scan",
                "Access to 2 group classes per month",
                "FITZONE mobile workout tracker",
            ],
            is_popular=False,
        ),
        MembershipPlan(
            slug="premium-quarterly",
            name="Premium",
            billing_cycle="Quarterly",
            duration_months=3,
            price=129.0,
            original_price=147.0,
            badge="Most Popular",
            workout_access="24/7 All-Access Gym Floor + Unlimited Group Classes",
            pt_availability="2 Personal Training Sessions / Month",
            features=[
                "24/7 biometric gym floor & turf arena access",
                "Unlimited CrossFit, HIIT, Yoga & Strength classes",
                "2 dedicated 1-on-1 Personal Training sessions/month",
                "Custom macro & calorie blueprint every 4 weeks",
                "Sauna, cold plunge & recovery lounge access",
                "2 complimentary guest passes every month",
            ],
            is_popular=True,
        ),
        MembershipPlan(
            slug="elite-yearly",
            name="Elite",
            billing_cycle="Yearly",
            duration_months=12,
            price=449.0,
            original_price=588.0,
            badge="Best Value · Save 24%",
            workout_access="24/7 VIP All-Access + Priority Class Booking",
            pt_availability="Weekly 1-on-1 Personal Training (4 Sessions / Month)",
            features=[
                "Everything in Premium + 48-hour priority class booking",
                "4 Personal Training coaching sessions every month",
                "Monthly InBody 3D scan & performance bloodwork review",
                "Dedicated private locker & complimentary towel service",
                "Unlimited recovery suite (infrared sauna, cryotherapy, massage guns)",
                "Unlimited guest passes on weekends + free FITZONE gear kit",
            ],
            is_popular=False,
        ),
    ]
    db.add_all(plans)
    db.flush()

    # 2. Workout Programs (All 8 required programs)
    programs = [
        Program(
            slug="weight-training",
            title="Weight Training",
            category="Hypertrophy & Free Weights",
            tagline="Structured progressive resistance on calibrated dumbbells, racks, and Hammer Strength stations.",
            description=(
                "Master compound and isolation biomechanics with periodized split routines engineered for lean muscle density, "
                "joint stability, and measurable weekly progression. Suitable for novices building form and experienced lifters breaking plateaus."
            ),
            duration="55 mins / session",
            difficulty="All Levels",
            calories_burn="380 – 520 kcal",
            schedule_note="Daily coached blocks · 6:00 AM – 9:00 PM",
            image_url="/static/images/prog-weight.jpg",
            highlights=[
                "Olympic dumbbells up to 65 kg & calibrated plates",
                "Push / Pull / Legs & Upper-Lower periodized templates",
                "Form cues and tempo tracking via FITZONE coaches",
            ],
            featured=True,
        ),
        Program(
            slug="strength-training",
            title="Strength Training",
            category="Powerlifting & Performance",
            tagline="Build raw maximal force on squat, bench, deadlift, and overhead press.",
            description=(
                "Barbell-focused strength cycles built around percentage-based linear and undulating periodization. "
                "Train on competition-grade Eleiko & calibrated platforms with velocity tracking and bracing mechanics."
            ),
            duration="65 mins / session",
            difficulty="Intermediate – Advanced",
            calories_burn="420 – 600 kcal",
            schedule_note="Mon / Wed / Fri / Sat coached sessions",
            image_url="/static/images/prog-strength.jpg",
            highlights=[
                "12 competition power racks & deadlift platforms",
                "RPE & 1RM progression tracking every 6 weeks",
                "Belt, bracing, and lockout technique clinics",
            ],
            featured=True,
        ),
        Program(
            slug="cardio-training",
            title="Cardio Training",
            category="Aerobic & VO2 Max",
            tagline="Heart-rate zoned endurance intervals on curved treadmills, Concept2 ergs, and assault bikes.",
            description=(
                "Supercharge stamina, mitochondrial density, and metabolic health without mindless treadmill monotony. "
                "Live heart-rate zone telemetry keeps every sprint interval dialed into fat-burning or VO2-max peaks."
            ),
            duration="45 mins / session",
            difficulty="All Levels",
            calories_burn="500 – 750 kcal",
            schedule_note="Daily morning & evening waves",
            image_url="/static/images/prog-cardio.jpg",
            highlights=[
                "Zone 2 aerobic base & Zone 5 sprint intervals",
                "Woodway curve runners, SkiErgs & Assault AirBikes",
                "Real-time heart rate leaderboard integration",
            ],
            featured=True,
        ),
        Program(
            slug="crossfit",
            title="CrossFit",
            category="Functional Conditioning",
            tagline="High-intensity functional WODs blending Olympic lifting, gymnastics, and metabolic grit.",
            description=(
                "Every Workout of the Day (WOD) is scalable to your fitness level while pushing work capacity across ten physical domains. "
                "Train alongside an electric community inside our dedicated 4,000 sq ft CrossFit rig bay."
            ),
            duration="60 mins / session",
            difficulty="Scalable (Beginner to Rx)",
            calories_burn="600 – 850 kcal",
            schedule_note="6 daily WOD heats · Mon – Sat",
            image_url="/static/images/prog-crossfit.jpg",
            highlights=[
                "Snatch, clean & jerk, kipping, and kettlebell complexes",
                "Scaled, Intermediate & Rx tracks every session",
                "Team Saturday partner throwdowns",
            ],
            featured=True,
        ),
        Program(
            slug="yoga-meditation",
            title="Yoga & Meditation",
            category="Mobility & Breathwork",
            tagline="Restore joint range of motion, nervous system balance, and deep core stability.",
            description=(
                "Designed specifically for active bodies and high-stress professionals. Combines vinyasa mobility flows, "
                "myofascial decompression, and guided breathwork in an acoustically isolated warm-amber studio."
            ),
            duration="50 mins / session",
            difficulty="All Levels",
            calories_burn="180 – 280 kcal",
            schedule_note="Morning flow & evening wind-down daily",
            image_url="/static/images/prog-yoga.jpg",
            highlights=[
                "Hip, thoracic & shoulder mobility for lifters",
                "Guided box-breathing & nervous system reset",
                "Complimentary cork mats, blocks & aromatherapy",
            ],
            featured=True,
        ),
        Program(
            slug="personal-training",
            title="Personal Training",
            category="1-on-1 Bespoke Coaching",
            tagline="Dedicated master coach, custom programming, accountability, and biomechanics optimization.",
            description=(
                "Skip the guesswork with a dedicated certified coach who designs every rep, adjusts nutrition macros weekly, "
                "and spots you through every milestone—whether prepping for a marathon, rehabbing posture, or chasing a physique peak."
            ),
            duration="60 mins / session",
            difficulty="Customized 1-on-1",
            calories_burn="450 – 700 kcal",
            schedule_note="Flexible scheduling · 5:30 AM – 10:00 PM",
            image_url="/static/images/prog-personal.jpg",
            highlights=[
                "Bi-weekly body composition & posture assessments",
                "Custom training split + tailored macro nutrition guide",
                "Direct WhatsApp & app check-ins with your coach",
            ],
            featured=True,
        ),
        Program(
            slug="weight-loss",
            title="Weight Loss",
            category="Metabolic Fat Burn",
            tagline="Sustainable fat-loss accelerator pairing HIIT circuits, resistance retention, and calorie coaching.",
            description=(
                "Burn stubborn visceral fat while preserving hard-earned lean muscle. Combines 45-minute metabolic resistance circuits "
                "with realistic calorie deficit guidance—zero crash diets, pure science-backed transformation."
            ),
            duration="50 mins / session",
            difficulty="Beginner – Intermediate",
            calories_burn="550 – 800 kcal",
            schedule_note="12-Week Transformation Cohorts & Daily HIIT",
            image_url="/static/images/prog-weightloss.jpg",
            highlights=[
                "Afterburn EPOC circuit conditioning",
                "Weekly weigh-in, waist & body-fat tracking",
                "High-protein sustainable meal templates",
            ],
            featured=True,
        ),
        Program(
            slug="muscle-building",
            title="Muscle Building",
            category="Lean Mass Hypertrophy",
            tagline="Scientific hypertrophy blocks targeting mechanical tension, volume landmarks, and recovery.",
            description=(
                "Engineered for serious lean mass gains. Uses progressive volume accumulation, controlled eccentric tempos, "
                "specialized machine angles, and protein-timing coaching to sculpt balanced symmetry."
            ),
            duration="65 mins / session",
            difficulty="Intermediate",
            calories_burn="400 – 560 kcal",
            schedule_note="4-day & 5-day coached hypertrophy splits",
            image_url="/static/images/prog-muscle.jpg",
            highlights=[
                "Plate-loaded Prime & Nautilus hypertrophy machines",
                "Drop-sets, rest-pause & mechanical-tension tracking",
                "Bulking & lean-gaining calorie targets",
            ],
            featured=True,
        ),
    ]
    db.add_all(programs)
    db.flush()

    # 3. Trainers (6 featured certified coaches)
    trainers = [
        Trainer(
            name="Marcus Vance",
            role="Head Strength & Conditioning Coach",
            specialization="Powerlifting, Barbell Biomechanics & Athletic Strength",
            experience_years=11,
            certifications=["NSCA-CSCS", "USA Weightlifting L2", "Precision Nutrition L1"],
            bio=(
                "Former collegiate strength coach with 11+ years building raw strength and injury-proof joints. "
                "Marcus has coached over 350 members to their first 2x bodyweight deadlifts and pain-free squats."
            ),
            image_url="/static/images/trainer-1.jpg",
            rating=4.95,
            clients_transformed=360,
            availability="Mon – Sat · 6:00 AM – 2:00 PM",
            instagram="@marcusvance.fit",
        ),
        Trainer(
            name="Elena Rostova",
            role="Lead CrossFit & HIIT Coach",
            specialization="CrossFit WODs, Metabolic Conditioning & Fat Loss",
            experience_years=8,
            certifications=["CrossFit Level 2", "NASM-CPT", "Kettlebell StrongFirst SFG1"],
            bio=(
                "Regional CrossFit competitor turned elite metabolic coach. Elena brings unmatched energy to every heat "
                "while scaling movements safely so beginners and Rx athletes thrive side by side."
            ),
            image_url="/static/images/trainer-2.jpg",
            rating=4.92,
            clients_transformed=290,
            availability="Mon – Sat · 7:00 AM – 7:00 PM",
            instagram="@elena.wod",
        ),
        Trainer(
            name="Devon Brooks",
            role="Hypertrophy & Physique Specialist",
            specialization="Muscle Building, Contest Prep & Body Recomposition",
            experience_years=9,
            certifications=["ACE-CPT", "ISSN Sports Nutritionist", "Biomechanics Specialist"],
            bio=(
                "Natural physique champion specializing in symmetrical hypertrophy, lagging-muscle specialization, "
                "and data-driven nutrition periodization without extreme restriction."
            ),
            image_url="/static/images/trainer-3.jpg",
            rating=4.90,
            clients_transformed=245,
            availability="Tue – Sun · 10:00 AM – 8:00 PM",
            instagram="@devonbrooks.physique",
        ),
        Trainer(
            name="Maya Lin",
            role="Yoga, Mobility & Recovery Director",
            specialization="Athletic Mobility, Vinyasa Yoga & Breathwork",
            experience_years=10,
            certifications=["E-RYT 500", "FRC Mobility Specialist", "Oxygen Advantage Instructor"],
            bio=(
                "Bridges ancient breathwork and modern joint-articulation science. Maya helps heavy lifters unlock overhead "
                "mobility, eliminate lower-back tightness, and master stress recovery."
            ),
            image_url="/static/images/trainer-4.jpg",
            rating=4.98,
            clients_transformed=410,
            availability="Daily · 7:00 AM – 7:30 PM",
            instagram="@mayalin.flow",
        ),
        Trainer(
            name="Julian Mercer",
            role="Cardio & Boxing Conditioning Coach",
            specialization="VO2 Max Intervals, Sprint Mechanics & Fat Burn",
            experience_years=7,
            certifications=["NASM-PES", "USA Boxing Level 1", "TRX Master Trainer"],
            bio=(
                "Endurance and combat conditioning specialist focused on explosive engine building, footwork agility, "
                "and high-output fat-loss circuits that keep workouts exciting."
            ),
            image_url="/static/images/trainer-5.jpg",
            rating=4.88,
            clients_transformed=195,
            availability="Mon – Fri · 6:00 AM – 8:00 PM",
            instagram="@julianmercer.sweat",
        ),
        Trainer(
            name="Priya Nair",
            role="Transformation & Nutrition Coach",
            specialization="Sustainable Weight Loss, Women's Strength & Habits",
            experience_years=8,
            certifications=["NASM-CPT", "Precision Nutrition L2", "Pre/Postnatal Specialist"],
            bio=(
                "Specializes in busy professionals seeking lasting 10–25 kg fat loss transformations through sustainable "
                "strength programming, step targets, and practical family-friendly macros."
            ),
            image_url="/static/images/trainer-6.jpg",
            rating=4.96,
            clients_transformed=315,
            availability="Mon – Sat · 8:00 AM – 6:00 PM",
            instagram="@priyanair.coach",
        ),
    ]
    db.add_all(trainers)
    db.flush()

    # 4. Weekly Class Schedule (Monday -> Sunday, including 2 FULL classes to demonstrate seat-limit validation)
    classes_seed = [
        # Monday
        GymClass(title="Barbell Power Foundations", program_slug="strength-training", trainer_id=trainers[0].id, day_of_week="Monday", start_time="06:30 AM", end_time="07:30 AM", duration_mins=60, room="Strength Platform", capacity=14, booked_count=10, intensity="Intermediate"),
        GymClass(title="CrossFit Engine WOD", program_slug="crossfit", trainer_id=trainers[1].id, day_of_week="Monday", start_time="08:00 AM", end_time="09:00 AM", duration_mins=60, room="Rig Arena", capacity=16, booked_count=16, intensity="High"),  # FULL!
        GymClass(title="Metabolic Fat-Burn HIIT", program_slug="weight-loss", trainer_id=trainers[5].id, day_of_week="Monday", start_time="06:00 PM", end_time="06:50 PM", duration_mins=50, room="Turf Zone", capacity=18, booked_count=13, intensity="High"),
        GymClass(title="Evening Decompression Yoga", program_slug="yoga-meditation", trainer_id=trainers[3].id, day_of_week="Monday", start_time="07:30 PM", end_time="08:20 PM", duration_mins=50, room="Zen Studio", capacity=20, booked_count=11, intensity="All Levels"),

        # Tuesday
        GymClass(title="VO2 Max Sprint & Erg", program_slug="cardio-training", trainer_id=trainers[4].id, day_of_week="Tuesday", start_time="06:30 AM", end_time="07:15 AM", duration_mins=45, room="Cardio Theater", capacity=16, booked_count=9, intensity="High"),
        GymClass(title="Upper Body Hypertrophy Lab", program_slug="muscle-building", trainer_id=trainers[2].id, day_of_week="Tuesday", start_time="05:30 PM", end_time="06:35 PM", duration_mins=65, room="Free Weight Floor", capacity=12, booked_count=10, intensity="Intermediate"),
        GymClass(title="CrossFit Gymnastics & Kettlebells", program_slug="crossfit", trainer_id=trainers[1].id, day_of_week="Tuesday", start_time="07:00 PM", end_time="08:00 PM", duration_mins=60, room="Rig Arena", capacity=16, booked_count=12, intensity="Scalable"),

        # Wednesday
        GymClass(title="Sunrise Athletic Mobility", program_slug="yoga-meditation", trainer_id=trainers[3].id, day_of_week="Wednesday", start_time="07:00 AM", end_time="07:50 AM", duration_mins=50, room="Zen Studio", capacity=20, booked_count=8, intensity="All Levels"),
        GymClass(title="Deadlift & Posterior Chain", program_slug="strength-training", trainer_id=trainers[0].id, day_of_week="Wednesday", start_time="06:00 PM", end_time="07:05 PM", duration_mins=65, room="Strength Platform", capacity=12, booked_count=12, intensity="Advanced"),  # FULL!
        GymClass(title="Afterburn Torch Circuit", program_slug="weight-loss", trainer_id=trainers[4].id, day_of_week="Wednesday", start_time="07:30 PM", end_time="08:20 PM", duration_mins=50, room="Turf Zone", capacity=18, booked_count=14, intensity="High"),

        # Thursday
        GymClass(title="Lean Mass Lower Split", program_slug="muscle-building", trainer_id=trainers[2].id, day_of_week="Thursday", start_time="06:30 AM", end_time="07:35 AM", duration_mins=65, room="Free Weight Floor", capacity=12, booked_count=7, intensity="Intermediate"),
        GymClass(title="CrossFit Metcon 45", program_slug="crossfit", trainer_id=trainers[1].id, day_of_week="Thursday", start_time="05:45 PM", end_time="06:45 PM", duration_mins=60, room="Rig Arena", capacity=16, booked_count=11, intensity="High"),
        GymClass(title="Deep Core & Breathwork", program_slug="yoga-meditation", trainer_id=trainers[3].id, day_of_week="Thursday", start_time="07:15 PM", end_time="08:05 PM", duration_mins=50, room="Zen Studio", capacity=20, booked_count=15, intensity="All Levels"),

        # Friday
        GymClass(title="Olympic Lift & Squat Clinic", program_slug="strength-training", trainer_id=trainers[0].id, day_of_week="Friday", start_time="06:30 AM", end_time="07:30 AM", duration_mins=60, room="Strength Platform", capacity=14, booked_count=9, intensity="Intermediate"),
        GymClass(title="Friday Fight Night Conditioning", program_slug="cardio-training", trainer_id=trainers[4].id, day_of_week="Friday", start_time="06:00 PM", end_time="06:50 PM", duration_mins=50, room="Turf Zone", capacity=18, booked_count=15, intensity="High"),
        GymClass(title="Total Body Sculpt & Shred", program_slug="weight-loss", trainer_id=trainers[5].id, day_of_week="Friday", start_time="07:15 PM", end_time="08:05 PM", duration_mins=50, room="Main Floor", capacity=16, booked_count=10, intensity="All Levels"),

        # Saturday
        GymClass(title="Saturday Partner Throwdown", program_slug="crossfit", trainer_id=trainers[1].id, day_of_week="Saturday", start_time="08:30 AM", end_time="09:45 AM", duration_mins=75, room="Rig Arena", capacity=24, booked_count=20, intensity="Scalable"),
        GymClass(title="Hypertrophy Pump & Technique", program_slug="weight-training", trainer_id=trainers[2].id, day_of_week="Saturday", start_time="10:30 AM", end_time="11:30 AM", duration_mins=60, room="Free Weight Floor", capacity=14, booked_count=8, intensity="All Levels"),
        GymClass(title="Weekend Mobility Reset", program_slug="yoga-meditation", trainer_id=trainers[3].id, day_of_week="Saturday", start_time="04:00 PM", end_time="04:50 PM", duration_mins=50, room="Zen Studio", capacity=20, booked_count=12, intensity="All Levels"),

        # Sunday
        GymClass(title="Zone 2 Sunday Endurance Club", program_slug="cardio-training", trainer_id=trainers[4].id, day_of_week="Sunday", start_time="08:00 AM", end_time="08:50 AM", duration_mins=50, room="Cardio Theater", capacity=18, booked_count=11, intensity="All Levels"),
        GymClass(title="Restorative Stretch & Sauna Prep", program_slug="yoga-meditation", trainer_id=trainers[3].id, day_of_week="Sunday", start_time="10:00 AM", end_time="10:50 AM", duration_mins=50, room="Zen Studio", capacity=20, booked_count=13, intensity="Recovery"),
    ]
    db.add_all(classes_seed)
    db.flush()

    # 5. Users (Demo Admin, Demo Member + realistic club members for Admin Dashboard)
    admin_user = User(
        full_name="Alex Morgan (Director)",
        email="admin@fitzone.club",
        phone="+1 (555) 201-9900",
        password_hash=hash_password("Admin@123"),
        role="admin",
        goal="Club Operations & Performance",
        age=34,
        height_cm=180,
        weight_kg=82,
        membership_plan_id=plans[2].id,
        membership_status="active",
        membership_start=now - timedelta(days=90),
        membership_end=now + timedelta(days=275),
        created_at=now - timedelta(days=90),
    )

    demo_member = User(
        full_name="Jordan Carter",
        email="member@fitzone.club",
        phone="+1 (555) 482-1190",
        password_hash=hash_password("Member@123"),
        role="member",
        goal="Lean Muscle & 10% Body Fat",
        age=28,
        height_cm=178,
        weight_kg=79,
        membership_plan_id=plans[1].id,
        membership_status="active",
        membership_start=now - timedelta(days=22),
        membership_end=now + timedelta(days=68),
        created_at=now - timedelta(days=22),
    )

    sample_members = [
        User(full_name="Sophia Alvarez", email="sophia.a@example.com", phone="+1 (555) 310-4421", password_hash=hash_password("DemoPass1!"), role="member", goal="Weight Loss & Toning", age=31, height_cm=166, weight_kg=65, membership_plan_id=plans[1].id, membership_status="active", membership_start=now - timedelta(days=45), membership_end=now + timedelta(days=45), created_at=now - timedelta(days=45)),
        User(full_name="Liam O'Connor", email="liam.o@example.com", phone="+1 (555) 774-2091", password_hash=hash_password("DemoPass1!"), role="member", goal="Powerlifting 500lb Deadlift", age=26, height_cm=184, weight_kg=91, membership_plan_id=plans[2].id, membership_status="active", membership_start=now - timedelta(days=120), membership_end=now + timedelta(days=245), created_at=now - timedelta(days=120)),
        User(full_name="Nadia Chen", email="nadia.c@example.com", phone="+1 (555) 609-8812", password_hash=hash_password("DemoPass1!"), role="member", goal="CrossFit & Mobility", age=29, height_cm=163, weight_kg=58, membership_plan_id=plans[0].id, membership_status="active", membership_start=now - timedelta(days=12), membership_end=now + timedelta(days=18), created_at=now - timedelta(days=12)),
        User(full_name="Ethan Patel", email="ethan.p@example.com", phone="+1 (555) 991-3340", password_hash=hash_password("DemoPass1!"), role="member", goal="Hypertrophy & Core", age=24, height_cm=175, weight_kg=74, membership_plan_id=plans[1].id, membership_status="pending", membership_start=None, membership_end=None, created_at=now - timedelta(days=3)),
        User(full_name="Chloe Bennett", email="chloe.b@example.com", phone="+1 (555) 812-5590", password_hash=hash_password("DemoPass1!"), role="member", goal="Marathon Conditioning", age=35, height_cm=170, weight_kg=62, membership_plan_id=plans[2].id, membership_status="active", membership_start=now - timedelta(days=6), created_at=now - timedelta(days=6), membership_end=now + timedelta(days=359)),
        User(full_name="Noah Takahashi", email="noah.t@example.com", phone="+1 (555) 402-7761", password_hash=hash_password("DemoPass1!"), role="member", goal="Strength & Posture", age=38, height_cm=177, weight_kg=80, membership_plan_id=plans[0].id, membership_status="active", membership_start=now - timedelta(days=1), membership_end=now + timedelta(days=29), created_at=now - timedelta(days=1)),
    ]

    db.add_all([admin_user, demo_member, *sample_members])
    db.flush()

    # 6. Initial Bookings
    initial_bookings = [
        ClassBooking(user_id=demo_member.id, class_id=classes_seed[0].id, booking_reference="FZ-849201", status="confirmed", notes="Focus on squat depth", created_at=now - timedelta(days=2)),
        ClassBooking(user_id=demo_member.id, class_id=classes_seed[5].id, booking_reference="FZ-849245", status="confirmed", notes="Upper push/pull", created_at=now - timedelta(days=1)),
        ClassBooking(user_id=sample_members[0].id, class_id=classes_seed[2].id, booking_reference="FZ-849302", status="confirmed", notes="HIIT session", created_at=now - timedelta(days=1)),
        ClassBooking(user_id=sample_members[1].id, class_id=classes_seed[8].id, booking_reference="FZ-849318", status="confirmed", notes="Heavy deadlift day", created_at=now - timedelta(hours=18)),
        ClassBooking(user_id=sample_members[2].id, class_id=classes_seed[16].id, booking_reference="FZ-849399", status="confirmed", notes="Saturday throwdown", created_at=now - timedelta(hours=6)),
    ]
    db.add_all(initial_bookings)

    # 7. Contact Enquiries
    enquiries = [
        ContactEnquiry(name="Daniel Kim", email="daniel.kim@mail.com", phone="+1 (555) 339-1044", interest="Personal Training", message="Looking for a 3x/week morning personal trainer focused on shoulder rehab and lean muscle.", status="new", created_at=now - timedelta(hours=5)),
        ContactEnquiry(name="Rachel Green", email="rachel.g@mail.com", phone="+1 (555) 488-9021", interest="Corporate Membership", message="Our architecture studio (14 people) down the block would love a group rate for Premium Quarterly plans.", status="contacted", created_at=now - timedelta(days=1)),
        ContactEnquiry(name="Omar Hassan", email="omar.h@mail.com", phone="+1 (555) 712-6632", interest="CrossFit", message="I have 1 year of CrossFit experience and want to drop in for a trial Saturday WOD before joining Elite.", status="resolved", created_at=now - timedelta(days=3)),
    ]
    db.add_all(enquiries)

    # 8. Newsletter Subscribers
    db.add_all([
        NewsletterSubscriber(email="jordan.carter@example.com"),
        NewsletterSubscriber(email="fitness.weekly@example.com"),
    ])

    # 9. Transformations
    transformations = [
        Transformation(
            member_name="Ryan Mitchell",
            age=32,
            duration_weeks=16,
            program_used="Weight Loss + Strength Training",
            before_stats="98 kg · 28% BF",
            after_stats="81 kg · 13% BF",
            weight_change="-17 kg Fat · +3.5 kg Lean Mass",
            quote="FITZONE's coaches didn't give me a generic PDF—they adjusted my squat mechanics and macros every single week until 5:30 AM workouts became my favorite hour.",
            image_url="/static/images/transform-1.jpg",
        ),
        Transformation(
            member_name="Aisha Kapoor",
            age=27,
            duration_weeks=12,
            program_used="CrossFit + Personal Training",
            before_stats="74 kg · 31% BF",
            after_stats="62 kg · 19% BF",
            weight_change="-12 kg · First Unassisted Pull-Ups",
            quote="I walked in intimidated by barbells. Twelve weeks later I hit a 105 kg deadlift, dropped 3 dress sizes, and found an incredible training crew.",
            image_url="/static/images/transform-2.jpg",
        ),
        Transformation(
            member_name="Carlos Vega",
            age=36,
            duration_weeks=20,
            program_used="Muscle Building + Mobility",
            before_stats="68 kg · Desk Posture",
            after_stats="77 kg · 11% BF",
            weight_change="+9 kg Lean Muscle",
            quote="Combining Devon's hypertrophy blocks with Maya's thoracic mobility cured my chronic lower-back stiffness and transformed my physique.",
            image_url="/static/images/transform-3.jpg",
        ),
    ]
    db.add_all(transformations)

    # 10. Fitness Blog Posts
    blogs = [
        BlogPost(
            slug="progressive-overload-blueprint",
            title="The Progressive Overload Blueprint: 5 Ways to Break Any Strength Plateau",
            category="Strength Science",
            read_time="5 min read",
            author="Marcus Vance, CSCS",
            excerpt="Adding weight to the bar isn't the only way to grow. Learn how tempo, range of motion, and RIR unlock continuous hypertrophy.",
            content=(
                "Most lifters stall because they chase heavier weights at the expense of execution. True progressive overload can be achieved across five levers: "
                "1) Load progression (adding 1.25–2.5 kg once top reps are crisp), 2) Rep density (moving from 8 to 12 clean reps at the same weight), "
                "3) Eccentric control (slowing the lowering phase to 3 seconds), 4) Paused reps at peak stretch to eliminate momentum, and 5) Reducing rest times while preserving bar speed. "
                "Track every working set inside your training log and aim to beat just one variable per week."
            ),
            image_url="/static/images/blog-2.jpg",
            published_at="Nov 2026",
        ),
        BlogPost(
            slug="high-protein-fat-loss-macros",
            title="Fat Loss Without Muscle Loss: Dialing Protein Timing & Realistic Deficits",
            category="Nutrition & Macros",
            read_time="6 min read",
            author="Priya Nair, PN-L2",
            excerpt="Why aggressive 1,000-calorie crashes backfire—and the exact 1.8g/kg protein framework our transformation clients use to stay full and lean.",
            content=(
                "Sustainable body recomposition starts with a modest 350–500 kcal daily deficit paired with 1.8 to 2.2 grams of protein per kilogram of target body weight. "
                "Anchoring each of your 3–4 daily meals with 35–45 grams of high-leucine protein preserves muscle protein synthesis and blunts evening cravings. "
                "Use our interactive Calorie & Macro Calculator below to find your exact TDEE and cutting target, then focus on 8,500+ daily steps alongside 3 weekly resistance sessions."
            ),
            image_url="/static/images/blog-1.jpg",
            published_at="Nov 2026",
        ),
        BlogPost(
            slug="recovery-sleep-sauna-protocol",
            title="Train Hard, Recover Harder: Contrast Therapy, Sleep & CNS Reset",
            category="Recovery & Longevity",
            read_time="4 min read",
            author="Maya Lin, E-RYT 500",
            excerpt="You don't grow in the gym—you grow during deep recovery. Here is how to pair sauna, cold plunge, and nasal breathwork for peak output.",
            content=(
                "High-output training taxes both muscular tissue and the central nervous system. Spending 15 minutes in an 85°C sauna post-workout increases growth hormone pulsatility and cardiovascular adaptation, "
                "while separating cold plunges from immediate hypertrophy sessions preserves anabolic signaling. Finish evening sessions with 5 minutes of physiological sighs (double inhale, long exhale) to drop cortisol before sleep."
            ),
            image_url="/static/images/blog-3.jpg",
            published_at="Oct 2026",
        ),
    ]
    db.add_all(blogs)
    db.commit()
