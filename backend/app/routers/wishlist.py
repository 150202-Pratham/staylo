from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.schemas import ListingSummaryOut
from app.services.auth import get_current_user
from app.services.wishlist import (
    add_listing_to_wishlist,
    list_user_wishlist,
    remove_listing_from_wishlist,
)

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])


@router.get("", response_model=list[ListingSummaryOut])
def get_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ListingSummaryOut]:
    return list_user_wishlist(db, current_user)


@router.put("/{listing_id}")
def save_to_wishlist(
    listing_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    return {"wishlisted": add_listing_to_wishlist(db, current_user, listing_id)}


@router.delete("/{listing_id}")
def remove_from_wishlist(
    listing_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    return {"wishlisted": remove_listing_from_wishlist(db, current_user, listing_id)}
