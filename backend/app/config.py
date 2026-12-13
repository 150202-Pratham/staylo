import os
from pathlib import Path


def _default_data_dir() -> Path:
    """Use /data when running in container with mounted volume, else local ./data."""
    container_data = Path("/data")
    if container_data.exists() and os.access(container_data, os.W_OK):
        return container_data
    return Path(__file__).resolve().parent.parent / "data"


DATA_DIR = _default_data_dir()
DB_PATH = Path(os.getenv("DB_PATH", str(DATA_DIR / "app.db")))
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", str(DATA_DIR / "uploads")))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
