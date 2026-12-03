from __future__ import annotations

import logging
from typing import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from backend.config import settings

logger = logging.getLogger("fitzone.db")


class Base(DeclarativeBase):
    pass


def _build_engine():
    """Create SQLAlchemy engine with PostgreSQL primary and SQLite demo fallback."""
    if settings.is_postgres_configured:
        try:
            pg_engine = create_engine(
                settings.database_url,
                pool_pre_ping=True,
                future=True,
            )
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to PostgreSQL database.")
            return pg_engine, "production", "postgresql"
        except Exception as exc:
            logger.warning(
                "PostgreSQL unavailable (%s). Falling back to SQLite demo mode.",
                exc,
            )

    sqlite_url = f"sqlite:///{settings.sqlite_path.as_posix()}"
    sqlite_engine = create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False},
        future=True,
    )
    return sqlite_engine, "demo", "sqlite"


engine, ACTIVE_MODE, ACTIVE_DIALECT = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
