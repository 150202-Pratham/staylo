from datetime import date, timedelta
from sqlalchemy import and_, delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.errors import ApiError
from app.models import BookedNight, Booking, Listing, User
from app.schemas import (
    BookingListingSnippetOut,
    BookingOut,
    QuoteOut,
    ReviewAuthorOut,
)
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


def serialize_booking(booking: Booking) -> BookingOut:
    cover_photo = booking.listing.photos[0].url if booking.listing.photos else None
    return BookingOut(
        id=booking.id,
        listing_id=booking.listing_id,
        guest_id=booking.guest_id,
        check_in=booking.check_in,
        check_out=booking.check_out,
        guests=booking.guests,
        nights=booking.nights,
        nightly_price=booking.nightly_price,
        cleaning_fee=booking.cleaning_fee,
        service_fee=booking.service_fee,
        total=booking.total,
        status=booking.status,
        created_at=booking.created_at,
        listing=BookingListingSnippetOut(
            id=booking.listing.id,
            title=booking.listing.title,
            city=booking.listing.city,
            country=booking.listing.country,
            property_type=booking.listing.property_type,
            cover_photo=cover_photo,
        ),
        guest=ReviewAuthorOut.model_validate(booking.guest) if booking.guest else None,
    )


def create_booking_transaction(
    db: Session,
    *,
    guest: User,
    listing_id: int,
    check_in: date,
    check_out: date,
    guests: int,
) -> BookingOut:
    listing, nights = validate_booking_inputs(
        db,
        listing_id=listing_id,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
    )
    _subtotal, cleaning_fee, service_fee, total = compute_quote_amounts(listing, nights)

    booking = Booking(
        listing_id=listing.id,
        guest_id=guest.id,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        nights=nights,
        nightly_price=listing.price_per_night,
        cleaning_fee=cleaning_fee,
        service_fee=service_fee,
        total=total,
        status="confirmed",
    )

    try:
        db.add(booking)
        db.flush()
        for stay_night in iter_stay_nights(check_in, check_out):
            db.add(
                BookedNight(
                    listing_id=listing.id,
                    night=stay_night,
                    booking_id=booking.id,
                )
            )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ApiError(
            409,
            "dates_unavailable",
            "Selected dates were just booked by another guest",
        ) from exc

    loaded = _load_booking_or_404(db, booking.id)
    return serialize_booking(loaded)


def _load_booking_or_404(db: Session, booking_id: int) -> Booking:
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.listing).joinedload(Listing.photos),
            joinedload(Booking.guest),
        )
        .where(Booking.id == booking_id)
    )
    booking = db.scalars(stmt).unique().first()
    if booking is None:
        raise ApiError(404, "booking_not_found", f"Booking {booking_id} not found")
    return booking


def get_booking_for_user(db: Session, booking_id: int, user: User) -> BookingOut:
    booking = _load_booking_or_404(db, booking_id)
    if booking.guest_id != user.id and booking.listing.host_id != user.id:
        raise ApiError(403, "forbidden", "You do not have access to this booking")
    return serialize_booking(booking)


def list_guest_bookings(db: Session, guest_id: int) -> list[BookingOut]:
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.listing).joinedload(Listing.photos),
            joinedload(Booking.guest),
        )
        .where(Booking.guest_id == guest_id)
        .order_by(Booking.check_in.desc(), Booking.id.desc())
    )
    rows = db.scalars(stmt).unique().all()
    return [serialize_booking(b) for b in rows]


def cancel_guest_booking(db: Session, booking_id: int, user: User) -> BookingOut:
    booking = _load_booking_or_404(db, booking_id)
    if booking.guest_id != user.id:
        raise ApiError(403, "forbidden", "Only the guest who booked this stay can cancel it")
    if booking.status == "cancelled":
        raise ApiError(409, "already_cancelled", "This booking is already cancelled")

    booking.status = "cancelled"
    db.execute(delete(BookedNight).where(BookedNight.booking_id == booking.id))
    db.commit()
    return serialize_booking(_load_booking_or_404(db, booking.id))
