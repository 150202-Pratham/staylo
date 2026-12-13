from datetime import date
from pathlib import Path
from uuid import uuid4
from fastapi import UploadFile
from sqlalchemy import and_, select
from sqlalchemy.orm import Session, joinedload

from app.config import UPLOAD_DIR
from app.errors import ApiError
from app.models import (
    Amenity,
    Booking,
    Listing,
    ListingAmenity,
    ListingPhoto,
    User,
    utc_now,
)
from app.schemas import BookingOut, ListingCreateIn, ListingDetailOut, ListingUpdateIn
from app.services.bookings import serialize_booking
from app.services.listings import get_active_listing_or_404, get_listing_detail

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_UPLOAD_BYTES = 8 * 1024 * 1024


def _validate_amenity_ids(db: Session, amenity_ids: list[int]) -> list[int]:
    unique_ids = sorted(set(amenity_ids))
    if not unique_ids:
        return []
    found = set(
        db.scalars(select(Amenity.id).where(Amenity.id.in_(unique_ids))).all()
    )
    missing = set(unique_ids) - found
    if missing:
        raise ApiError(422, "invalid_amenities", f"Unknown amenity IDs: {sorted(missing)}")
    return unique_ids


def create_host_listing(
    db: Session, *, host: User, payload: ListingCreateIn
) -> ListingDetailOut:
    amenity_ids = _validate_amenity_ids(db, payload.amenity_ids)
    photos = [p.strip() for p in payload.photos if p.strip()]
    if not photos:
        raise ApiError(422, "photos_required", "At least one photo URL is required")

    listing = Listing(
        host_id=host.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        property_type=payload.property_type.strip(),
        category=payload.category.strip(),
        city=payload.city.strip(),
        country=payload.country.strip(),
        lat=payload.lat,
        lng=payload.lng,
        price_per_night=payload.price_per_night,
        cleaning_fee=payload.cleaning_fee,
        max_guests=payload.max_guests,
        bedrooms=payload.bedrooms,
        beds=payload.beds,
        baths=payload.baths,
    )
    db.add(listing)
    db.flush()

    for pos, url in enumerate(photos):
        db.add(ListingPhoto(listing_id=listing.id, url=url, position=pos))
    for amenity_id in amenity_ids:
        db.add(ListingAmenity(listing_id=listing.id, amenity_id=amenity_id))

    db.commit()
    return get_listing_detail(db, listing.id, host.id)


def update_host_listing(
    db: Session, *, host: User, listing_id: int, payload: ListingUpdateIn
) -> ListingDetailOut:
    listing = get_active_listing_or_404(db, listing_id)
    if listing.host_id != host.id:
        raise ApiError(403, "forbidden", "You can only edit your own listings")

    updates = payload.model_dump(exclude_unset=True)
    photos_input = updates.pop("photos", None)
    amenities_input = updates.pop("amenity_ids", None)

    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(listing, field, value)

    if photos_input is not None:
        cleaned_photos = [p.strip() for p in photos_input if p.strip()]
        if not cleaned_photos:
            raise ApiError(422, "photos_required", "At least one photo URL is required")
        listing.photos.clear()
        db.flush()
        for pos, url in enumerate(cleaned_photos):
            listing.photos.append(ListingPhoto(listing_id=listing.id, url=url, position=pos))

    if amenities_input is not None:
        valid_ids = _validate_amenity_ids(db, amenities_input)
        listing.amenities.clear()
        db.flush()
        for aid in valid_ids:
            listing.amenities.append(ListingAmenity(listing_id=listing.id, amenity_id=aid))

    db.commit()
    return get_listing_detail(db, listing.id, host.id)


def soft_delete_host_listing(db: Session, *, host: User, listing_id: int) -> dict:
    listing = get_active_listing_or_404(db, listing_id)
    if listing.host_id != host.id:
        raise ApiError(403, "forbidden", "You can only delete your own listings")

    today = date.today()
    upcoming = db.scalar(
        select(Booking.id)
        .where(
            and_(
                Booking.listing_id == listing_id,
                Booking.status == "confirmed",
                Booking.check_out >= today,
            )
        )
        .limit(1)
    )
    if upcoming is not None:
        raise ApiError(
            409,
            "listing_has_upcoming_bookings",
            "Cannot delete a listing with upcoming confirmed bookings",
        )

    listing.deleted_at = utc_now()
    db.commit()
    return {"deleted": True, "id": listing_id}


def list_host_listings(db: Session, host: User) -> list[ListingDetailOut]:
    rows = db.scalars(
        select(Listing)
        .where(Listing.host_id == host.id, Listing.deleted_at.is_(None))
        .order_by(Listing.created_at.desc(), Listing.id.desc())
    ).all()
    return [get_listing_detail(db, row.id, host.id) for row in rows]


def list_host_bookings(db: Session, host: User) -> list[BookingOut]:
    stmt = (
        select(Booking)
        .join(Listing, Booking.listing_id == Listing.id)
        .options(
            joinedload(Booking.listing).joinedload(Listing.photos),
            joinedload(Booking.guest),
        )
        .where(Listing.host_id == host.id)
        .order_by(Booking.check_in.desc(), Booking.id.desc())
    )
    rows = db.scalars(stmt).unique().all()
    return [serialize_booking(b) for b in rows]


async def save_uploaded_photo(file: UploadFile) -> dict[str, str]:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ApiError(
            422,
            "invalid_file_type",
            "Only JPG, JPEG, PNG, and WebP images are supported",
        )
    content = await file.read()
    if len(content) == 0:
        raise ApiError(422, "empty_file", "Uploaded file is empty")
    if len(content) > MAX_UPLOAD_BYTES:
        raise ApiError(422, "file_too_large", "Image must be 8 MB or smaller")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    dest = UPLOAD_DIR / filename
    dest.write_bytes(content)
    return {"url": f"/api/uploads/{filename}"}
