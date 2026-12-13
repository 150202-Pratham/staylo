from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.schemas import BookingCreateIn, BookingOut, QuoteOut, QuoteRequestIn
from app.services.auth import get_current_user
from app.services.bookings import (
    calculate_quote,
    cancel_guest_booking,
    create_booking_transaction,
    get_booking_for_user,
    list_guest_bookings,
)

router = APIRouter(prefix="/api", tags=["Quotes & Bookings"])


@router.post("/quotes", response_model=QuoteOut)
def get_quote(payload: QuoteRequestIn, db: Session = Depends(get_db)) -> QuoteOut:
    return calculate_quote(
        db,
        listing_id=payload.listing_id,
        check_in=payload.check_in,
        check_out=payload.check_out,
        guests=payload.guests,
    )


@router.post("/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return create_booking_transaction(
        db,
        guest=current_user,
        listing_id=payload.listing_id,
        check_in=payload.check_in,
        check_out=payload.check_out,
        guests=payload.guests,
    )


@router.get("/bookings/me", response_model=list[BookingOut])
def my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingOut]:
    return list_guest_bookings(db, current_user.id)


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return get_booking_for_user(db, booking_id, current_user)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return cancel_guest_booking(db, booking_id, current_user)
