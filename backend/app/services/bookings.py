from datetime import date, timedelta
from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from app.errors import ApiError
from app.models import BookedNight, Listing
from app.schemas import QuoteOut
from app.services.listings import get_active_listing_or_404


def validate_booking_inputs(
    db: Session,
    *,
    listing_id: int,
    check_in: date,
    check_out: date,
    guests: int,
) -> tuple[Listing, int]:
    listing = get_active_listing_or_404(db, listing_id)
    today = date.today()

    if check_in < today:
        raise ApiError(422, "past_date", "Check-in date cannot be in the past")
    if check_out <= check_in:
        raise ApiError(422, "invalid_date_range", "Check-out must be at least 1 night after check-in")

    nights = (check_out - check_in).days
    if nights < 1:
        raise ApiError(422, "minimum_stay", "Minimum stay is 1 night")

    if guests < 1 or guests > listing.max_guests:
        raise ApiError(
            422,
            "guest_limit_exceeded",
            f"This listing accommodates between 1 and {listing.max_guests} guests",
        )

    conflict = db.scalar(
        select(BookedNight.night)
        .where(
            and_(
                BookedNight.listing_id == listing_id,
                BookedNight.night >= check_in,
                BookedNight.night < check_out,
            )
        )
        .limit(1)
    )
    if conflict is not None:
        raise ApiError(
            409,
            "dates_unavailable",
            f"Selected dates include unavailable night ({conflict.isoformat()})",
        )

    return listing, nights


def compute_quote_amounts(listing: Listing, nights: int) -> tuple[int, int, int, int]:
    """Server-authoritative integer USD pricing calculation."""
    subtotal = listing.price_per_night * nights
    cleaning_fee = listing.cleaning_fee
    service_fee = round(subtotal * 0.14)
    total = subtotal + cleaning_fee + service_fee
    return subtotal, cleaning_fee, service_fee, total


def calculate_quote(
    db: Session,
    *,
    listing_id: int,
    check_in: date,
    check_out: date,
    guests: int,
) -> QuoteOut:
    listing, nights = validate_booking_inputs(
        db,
        listing_id=listing_id,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
    )
    subtotal, cleaning_fee, service_fee, total = compute_quote_amounts(listing, nights)
    return QuoteOut(
        listing_id=listing.id,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        nights=nights,
        nightly_price=listing.price_per_night,
        accommodation_subtotal=subtotal,
        cleaning_fee=cleaning_fee,
        service_fee=service_fee,
        total=total,
    )


def iter_stay_nights(check_in: date, check_out: date) -> list[date]:
    nights = (check_out - check_in).days
    return [check_in + timedelta(days=offset) for offset in range(nights)]
