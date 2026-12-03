# FITZONE – Premium Gym & Fitness Club Platform

A commercial-grade, responsive gym and fitness web application featuring a luxury dark UI, interactive class scheduling, member portal, fitness calculators, and an executive Admin Command Center.

## Architecture & Tech Stack
- **Backend**: Python 3.12 + FastAPI + SQLAlchemy 2.x + Pydantic v2 (`backend/`)
- **Database**:
  - **Production Mode**: PostgreSQL via `DATABASE_URL` in `.env`
  - **Demo Mode Fallback**: Automatic local SQLite (`fitzone_demo.db`) with pre-seeded commercial gym data when PostgreSQL is unavailable or `DATABASE_URL` is unset
- **Frontend**: Modular ES6 component architecture (`static/js/components/`) + custom dark-theme design system (`static/css/styles.css`, `static/css/admin.css`), served directly by FastAPI with zero Node.js build required.
- **Photography**: Custom local high-resolution assets in `static/images/`.

## Running Locally
```bash
python run.py
```
Then open:
- Public Website: `http://127.0.0.1:8000`
- Admin Dashboard: `http://127.0.0.1:8000/admin`
- OpenAPI Docs: `http://127.0.0.1:8000/docs`

## Demo Credentials
- **Member Account**: `member@fitzone.club` / `Member@123`
- **Admin Account**: `admin@fitzone.club` / `Admin@123`

## Switching to Production PostgreSQL
Copy `.env.example` to `.env`, set `DATABASE_URL=postgresql+psycopg://user:password@host:5432/fitzone_db`, set `FITZONE_ENV=production`, and provide a strong `FITZONE_SECRET_KEY`.
