from datetime import date
import math
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.errors import ApiError
from app.models import (
    Amenity,
    BookedNight,
    Listing,
    ListingAmenity,
    Review,
    User,
    Wishlist,
)
from app.schemas import (
    AmenityOut,
    HostSummaryOut,
    ListingDetailOut,
    ListingPhotoOut,
    ListingSummaryOut,
    PaginatedListingsOut,
    ReviewAuthorOut,
    ReviewCreateIn,
    ReviewOut,
    ReviewsListOut,
)


def parse_amenity_ids(raw_amenities: list[str] | None) -> list[int]:
    if not raw_amenities:
        return []
    ids: list[int] = []
    for chunk in raw_amenities:
        for part in chunk.split(","):
            stripped = part.strip()
            if not stripped:
                continue
            try:
                ids.append(int(stripped))
            except ValueError as exc:
                raise ApiError(422, "invalid_amenities", f"Invalid amenity id: {stripped}") from exc
    return sorted(set(ids))


def _listing_ratings_map(db: Session, listing_ids: list[int]) -> dict[int, tuple[float | None, int]]:
    if not listing_ids:
        return {}
    rows = db.execute(
        select(
            Review.listing_id,
            func.avg(Review.rating),
            func.count(Review.id),
        )
        .where(Review.listing_id.in_(listing_ids))
        .group_by(Review.listing_id)
    ).all()
    result: dict[int, tuple[float | None, int]] = {}
    for listing_id, avg_rating, count in rows:
        rounded = round(float(avg_rating), 2) if avg_rating is not None else None
        result[listing_id] = (rounded, int(count))
    return result


def _wishlist_set(db: Session, user_id: int | None, listing_ids: list[int]) -> set[int]:
    if user_id is None or not listing_ids:
        return set()
    rows = db.scalars(
        select(Wishlist.listing_id).where(
            Wishlist.user_id == user_id,
            Wishlist.listing_id.in_(listing_ids),
        )
    ).all()
    return set(rows)


def serialize_listing_summaries(
    db: Session, listings: list[Listing], current_user_id: int | None
) -> list[ListingSummaryOut]:
    listing_ids = [item.id for item in listings]
    ratings_map = _listing_ratings_map(db, listing_ids)
    wished = _wishlist_set(db, current_user_id, listing_ids)

    items: list[ListingSummaryOut] = []
    for item in listings:
        rating, review_count = ratings_map.get(item.id, (None, 0))
        items.append(
            ListingSummaryOut(
                id=item.id,
                host_id=item.host_id,
                title=item.title,
                property_type=item.property_type,
                category=item.category,
                city=item.city,
                country=item.country,
                lat=item.lat,
                lng=item.lng,
                price_per_night=item.price_per_night,
                cleaning_fee=item.cleaning_fee,
                max_guests=item.max_guests,
                bedrooms=item.bedrooms,
                beds=item.beds,
                baths=item.baths,
                photos=[ListingPhotoOut.model_validate(p) for p in item.photos],
                rating=rating,
                review_count=review_count,
                is_wishlisted=item.id in wished,
                host=HostSummaryOut.model_validate(item.host),
            )
        )
    return items


def query_listings(
    db: Session,
    *,
    location: str | None = None,
    check_in: date | None = None,
    check_out: date | None = None,
    guests: int | None = None,
    category: str | None = None,
    property_type: str | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    min_bedrooms: int | None = None,
    amenity_ids: list[int] | None = None,
    page: int = 1,
    limit: int = 16,
    current_user_id: int | None = None,
) -> PaginatedListingsOut:
    if (check_in is None) != (check_out is None):
        raise ApiError(422, "invalid_date_range", "Both check_in and check_out are required together")
    if check_in is not None and check_out is not None and check_out <= check_in:
        raise ApiError(422, "invalid_date_range", "check_out must be after check_in")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise ApiError(422, "invalid_price_range", "min_price cannot exceed max_price")

    filters = [Listing.deleted_at.is_(None)]

    if location and location.strip():
        pattern = f"%{location.strip()}%"
        filters.append(
            or_(
                Listing.city.ilike(pattern),
                Listing.country.ilike(pattern),
                Listing.title.ilike(pattern),
            )
        )

    if guests is not None:
        filters.append(Listing.max_guests >= guests)

    if category and category.strip() and category.strip().lower() != "all":
        filters.append(func.lower(Listing.category) == category.strip().lower())

    if property_type and property_type.strip() and property_type.strip().lower() != "all":
        types = [t.strip().lower() for t in property_type.split(",") if t.strip()]
        if types:
            filters.append(func.lower(Listing.property_type).in_(types))

    if min_price is not None:
        filters.append(Listing.price_per_night >= min_price)
    if max_price is not None:
        filters.append(Listing.price_per_night <= max_price)
    if min_bedrooms is not None and min_bedrooms > 0:
        filters.append(Listing.bedrooms >= min_bedrooms)

    if check_in is not None and check_out is not None:
        # Half-open [check_in, check_out): check-out day is available for the next guest
        overlapping_subq = (
            select(BookedNight.listing_id)
            .where(
                and_(
                    BookedNight.night >= check_in,
                    BookedNight.night < check_out,
                )
            )
            .distinct()
        )
        filters.append(~Listing.id.in_(overlapping_subq))

    if amenity_ids:
        matching_amenities_subq = (
            select(ListingAmenity.listing_id)
            .where(ListingAmenity.amenity_id.in_(amenity_ids))
            .group_by(ListingAmenity.listing_id)
            .having(func.count(func.distinct(ListingAmenity.amenity_id)) == len(amenity_ids))
        )
        filters.append(Listing.id.in_(matching_amenities_subq))

    total = db.scalar(select(func.count(Listing.id)).where(*filters)) or 0
    total_pages = max(1, math.ceil(total / limit)) if total > 0 else 1

    stmt = (
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.host))
        .where(*filters)
        .order_by(Listing.created_at.desc(), Listing.id.asc())
        .offset((page - 1) * limit)
        .limit(limit)
    )
    rows = db.scalars(stmt).unique().all()
    items = serialize_listing_summaries(db, list(rows), current_user_id)

    return PaginatedListingsOut(
        items=items,
        total=int(total),
        page=page,
        limit=limit,
        total_pages=total_pages,
        has_more=(page * limit) < total,
    )


def get_active_listing_or_404(db: Session, listing_id: int) -> Listing:
    stmt = (
        select(Listing)
        .options(
            joinedload(Listing.photos),
            joinedload(Listing.host),
            joinedload(Listing.amenities).joinedload(ListingAmenity.amenity),
        )
        .where(Listing.id == listing_id, Listing.deleted_at.is_(None))
    )
    listing = db.scalars(stmt).unique().first()
    if listing is None:
        raise ApiError(404, "listing_not_found", f"Listing {listing_id} not found")
    return listing


def get_listing_detail(
    db: Session, listing_id: int, current_user_id: int | None
) -> ListingDetailOut:
    listing = get_active_listing_or_404(db, listing_id)
    summary = serialize_listing_summaries(db, [listing], current_user_id)[0]
    amenities = [
        AmenityOut.model_validate(link.amenity)
        for link in sorted(listing.amenities, key=lambda l: l.amenity.id)
    ]
    return ListingDetailOut(
        **summary.model_dump(),
        description=listing.description,
        amenities=amenities,
        created_at=listing.created_at,
    )


def get_unavailable_dates(db: Session, listing_id: int) -> list[date]:
    get_active_listing_or_404(db, listing_id)
    today = date.today()
    nights = db.scalars(
        select(BookedNight.night)
        .where(BookedNight.listing_id == listing_id, BookedNight.night >= today)
        .order_by(BookedNight.night.asc())
    ).all()
    return list(nights)


def get_listing_reviews(db: Session, listing_id: int) -> ReviewsListOut:
    get_active_listing_or_404(db, listing_id)
    rows = db.scalars(
        select(Review)
        .options(joinedload(Review.author))
        .where(Review.listing_id == listing_id)
        .order_by(Review.created_at.desc(), Review.id.desc())
    ).unique().all()
    total = len(rows)
    avg = round(sum(r.rating for r in rows) / total, 2) if total > 0 else None
    items = [
        ReviewOut(
            id=r.id,
            listing_id=r.listing_id,
            author_id=r.author_id,
            booking_id=r.booking_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
            author=ReviewAuthorOut.model_validate(r.author),
        )
        for r in rows
    ]
    return ReviewsListOut(
        listing_id=listing_id,
        average_rating=avg,
        total=total,
        items=items,
    )


def create_listing_review(
    db: Session,
    *,
    listing_id: int,
    author: User,
    payload: ReviewCreateIn,
) -> ReviewOut:
    get_active_listing_or_404(db, listing_id)
    review = Review(
        listing_id=listing_id,
        author_id=author.id,
        booking_id=payload.booking_id,
        rating=payload.rating,
        comment=payload.comment.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return ReviewOut(
        id=review.id,
        listing_id=review.listing_id,
        author_id=review.author_id,
        booking_id=review.booking_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
        author=ReviewAuthorOut.model_validate(author),
    )
