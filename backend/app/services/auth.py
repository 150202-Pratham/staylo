from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import ApiError
from app.models import User


def get_optional_user(
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
) -> User | None:
    if x_user_id is None:
        return None
    user = db.get(User, x_user_id)
    if user is None:
        raise ApiError(401, "invalid_user", f"User {x_user_id} was not found")
    return user


def get_current_user(
    x_user_id: int | None = Header(default=None, alias="X-User-Id"),
    db: Session = Depends(get_db),
) -> User:
    if x_user_id is None:
        raise ApiError(401, "auth_required", "Missing X-User-Id header")
    user = db.get(User, x_user_id)
    if user is None:
        raise ApiError(401, "invalid_user", f"User {x_user_id} was not found")
    return user


def require_host(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_host:
        raise ApiError(403, "host_required", "Only host accounts can perform this action")
    return current_user
