from datetime import date
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.schemas import (
    ListingCreateIn,
    ListingDetailOut,
    ListingUpdateIn,
    PaginatedListingsOut,
    ReviewCreateIn,
    ReviewOut,
    ReviewsListOut,
    UnavailableDatesOut,
)
from app.services.auth import get_current_user, get_optional_user, require_host
from app.services.host import (
    create_host_listing,
    soft_delete_host_listing,
    update_host_listing,
)
from app.services.listings import (
    create_listing_review,
    get_listing_detail,
    get_listing_reviews,
    get_unavailable_dates,
    parse_amenity_ids,
    query_listings,
)

router = APIRouter(prefix="/api/listings", tags=["Listings"])


@router.get("", response_model=PaginatedListingsOut)
def list_listings(
    location: str | None = Query(default=None),
    check_in: date | None = Query(default=None),
    check_out: date | None = Query(default=None),
    guests: int | None = Query(default=None, ge=1),
    category: str | None = Query(default=None),
    type: str | None = Query(default=None, description="Property type filter"),
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    bedrooms: int | None = Query(default=None, ge=0),
    amenities: list[str] | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=16, ge=1, le=50),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> PaginatedListingsOut:
    amenity_ids = parse_amenity_ids(amenities)
    return query_listings(
        db,
        location=location,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        category=category,
        property_type=type,
        min_price=min_price,
        max_price=max_price,
        min_bedrooms=bedrooms,
        amenity_ids=amenity_ids,
        page=page,
        limit=limit,
        current_user_id=current_user.id if current_user else None,
    )


@router.get("/{listing_id}", response_model=ListingDetailOut)
def get_listing(
    listing_id: int,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return get_listing_detail(db, listing_id, current_user.id if current_user else None)


@router.get("/{listing_id}/unavailable-dates", response_model=UnavailableDatesOut)
def unavailable_dates(
    listing_id: int,
    db: Session = Depends(get_db),
) -> UnavailableDatesOut:
    dates = get_unavailable_dates(db, listing_id)
    return UnavailableDatesOut(listing_id=listing_id, unavailable_dates=dates)


@router.get("/{listing_id}/reviews", response_model=ReviewsListOut)
def listing_reviews(
    listing_id: int,
    db: Session = Depends(get_db),
) -> ReviewsListOut:
    return get_listing_reviews(db, listing_id)


@router.post("/{listing_id}/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def add_listing_review(
    listing_id: int,
    payload: ReviewCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewOut:
    return create_listing_review(
        db, listing_id=listing_id, author=current_user, payload=payload
    )


@router.post("", response_model=ListingDetailOut, status_code=status.HTTP_201_CREATED)
def create_listing(
    payload: ListingCreateIn,
    current_host: User = Depends(require_host),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return create_host_listing(db, host=current_host, payload=payload)


@router.put("/{listing_id}", response_model=ListingDetailOut)
def update_listing(
    listing_id: int,
    payload: ListingUpdateIn,
    current_host: User = Depends(require_host),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return update_host_listing(db, host=current_host, listing_id=listing_id, payload=payload)


@router.delete("/{listing_id}")
def delete_listing(
    listing_id: int,
    current_host: User = Depends(require_host),
    db: Session = Depends(get_db),
) -> dict:
    return soft_delete_host_listing(db, host=current_host, listing_id=listing_id)
