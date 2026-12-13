from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.config import CORS_ORIGINS, DB_PATH, UPLOAD_DIR
from app.db import Base, SessionLocal, engine
from app.errors import register_exception_handlers
from app.routers import bookings, host, listings, users, wishlist
from app.seed import seed_if_empty


@asynccontextmanager
async def lifespan(_: FastAPI):
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Staylo Marketplace API",
    version="0.2.0",
    description="Airbnb-style marketplace backend API",
    lifespan=lifespan,
)

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.include_router(users.router)
app.include_router(listings.router)
app.include_router(bookings.router)
app.include_router(host.router)
app.include_router(wishlist.router)


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, str]:
    with engine.connect() as conn:
        conn.execute(text("SELECT 1")).fetchone()
    return {"status": "ok", "database": "ok", "db_path": str(DB_PATH)}
