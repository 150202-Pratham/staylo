from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Amenity, User
from app.schemas import AmenityOut, UserOut

router = APIRouter(prefix="/api", tags=["Users & Reference"])


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)) -> list[UserOut]:
    users = db.scalars(select(User).order_by(User.id.asc())).all()
    return [UserOut.model_validate(u) for u in users]


@router.get("/amenities", response_model=list[AmenityOut])
def list_amenities(db: Session = Depends(get_db)) -> list[AmenityOut]:
    amenities = db.scalars(select(Amenity).order_by(Amenity.id.asc())).all()
    return [AmenityOut.model_validate(a) for a in amenities]
