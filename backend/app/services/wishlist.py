from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.errors import ApiError
from app.models import Listing, User, Wishlist
from app.schemas import ListingSummaryOut
from app.services.listings import serialize_listing_summaries


def list_user_wishlist(db: Session, user: User) -> list[ListingSummaryOut]:
    """Saved, still-active listings, newest saved first."""
    rows = db.scalars(
        select(Listing)
        .join(Wishlist, Wishlist.listing_id == Listing.id)
        .options(joinedload(Listing.photos), joinedload(Listing.host))
        .where(Wishlist.user_id == user.id, Listing.deleted_at.is_(None))
        .order_by(Wishlist.listing_id.desc())
    ).unique().all()
    return serialize_listing_summaries(db, list(rows), user.id)


def add_listing_to_wishlist(db: Session, user: User, listing_id: int) -> bool:
    listing = db.get(Listing, listing_id)
    if listing is None or listing.deleted_at is not None:
        raise ApiError(404, "listing_not_found", f"Listing {listing_id} not found")
    existing = db.get(Wishlist, (user.id, listing_id))
    if existing is None:
        db.add(Wishlist(user_id=user.id, listing_id=listing_id))
        db.commit()
    return True


def remove_listing_from_wishlist(db: Session, user: User, listing_id: int) -> bool:
    existing = db.get(Wishlist, (user.id, listing_id))
    if existing is not None:
        db.delete(existing)
        db.commit()
    return False
