from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas import QuoteOut, QuoteRequestIn
from app.services.bookings import calculate_quote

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
