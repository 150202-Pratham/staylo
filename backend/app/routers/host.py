from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.schemas import BookingOut, ListingDetailOut
from app.services.auth import require_host
from app.services.host import (
    list_host_bookings,
    list_host_listings,
    save_uploaded_photo,
)

router = APIRouter(prefix="/api", tags=["Host"])


@router.get("/host/listings", response_model=list[ListingDetailOut])
def host_listings(
    current_host: User = Depends(require_host),
    db: Session = Depends(get_db),
) -> list[ListingDetailOut]:
    return list_host_listings(db, current_host)


@router.get("/host/bookings", response_model=list[BookingOut])
def host_bookings(
    current_host: User = Depends(require_host),
    db: Session = Depends(get_db),
) -> list[BookingOut]:
    return list_host_bookings(db, current_host)


@router.post("/uploads")
async def upload_photo(
    file: UploadFile = File(...),
    _current_host: User = Depends(require_host),
) -> dict[str, str]:
    return await save_uploaded_photo(file)
