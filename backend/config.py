import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    app_name: str = "FITZONE – Premium Gym & Fitness Club"
    environment: str = os.getenv("FITZONE_ENV", "demo")
    database_url: str = os.getenv("DATABASE_URL", "").strip()
    secret_key: str = os.getenv("FITZONE_SECRET_KEY", "fitzone-demo-secret-key-change-in-production")
    token_ttl_hours: int = int(os.getenv("FITZONE_TOKEN_TTL_HOURS", "72"))
    sqlite_path: Path = (
        Path("/tmp/fitzone_demo.db")
        if os.getenv("VERCEL")
        else BASE_DIR / "fitzone_demo.db"
    )

    @property
    def is_postgres_configured(self) -> bool:
        return self.database_url.startswith("postgres")


settings = Settings()
