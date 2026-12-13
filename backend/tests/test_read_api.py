from datetime import date, timedelta
from sqlalchemy import func, select

from app.models import Listing, User
from app.seed import seed_if_empty


def test_seed_is_idempotent(test_db):
    initial_listings = test_db.scalar(select(func.count(Listing.id)))
    initial_users = test_db.scalar(select(func.count(User.id)))
    assert initial_listings == 32
    assert initial_users == 7

    seed_if_empty(test_db)
    assert test_db.scalar(select(func.count(Listing.id))) == 32
    assert test_db.scalar(select(func.count(User.id))) == 7


def test_list_users_and_amenities(client):
    users_res = client.get("/api/users")
    assert users_res.status_code == 200
    users = users_res.json()
    assert len(users) == 7
    assert sum(1 for u in users if u["is_host"]) == 4

    amenities_res = client.get("/api/amenities")
    assert amenities_res.status_code == 200
    assert len(amenities_res.json()) == 14


def test_listings_filters_pagination_and_dates(client):
    page1 = client.get("/api/listings?limit=12&page=1")
    assert page1.status_code == 200
    body = page1.json()
    assert body["total"] == 32
    assert len(body["items"]) == 12
    assert body["has_more"] is True

    # Location filter
    kyoto = client.get("/api/listings?location=Kyoto")
    assert kyoto.status_code == 200
    assert kyoto.json()["total"] == 4

    # Category + guests + price filter
    beach = client.get("/api/listings?category=Beachfront&guests=6&min_price=300")
    assert beach.status_code == 200
    assert beach.json()["total"] >= 2

    # Amenities filter (comma-separated)
    pool_wifi = client.get("/api/listings?amenities=1,7")
    assert pool_wifi.status_code == 200
    assert pool_wifi.json()["total"] >= 1

    # Date filter excludes listing 1 when overlapping its seeded upcoming booking (today+5..today+9)
    today = date.today()
    ci = (today + timedelta(days=5)).isoformat()
    co = (today + timedelta(days=7)).isoformat()
    avail = client.get(f"/api/listings?location=Lisbon&check_in={ci}&check_out={co}")
    assert avail.status_code == 200
    ids = [item["id"] for item in avail.json()["items"]]
    assert 1 not in ids

    # Half-open boundary: check_out == today+5 is free on listing 1
    ci_adj = (today + timedelta(days=2)).isoformat()
    co_adj = (today + timedelta(days=5)).isoformat()
    avail_adj = client.get(f"/api/listings?location=Lisbon&check_in={ci_adj}&check_out={co_adj}")
    assert avail_adj.status_code == 200
    assert 1 in [item["id"] for item in avail_adj.json()["items"]]


def test_listing_detail_unavailable_dates_and_reviews(client):
    res = client.get("/api/listings/1", headers={"X-User-Id": "5"})
    assert res.status_code == 200
    detail = res.json()
    assert len(detail["photos"]) == 5
    assert detail["is_wishlisted"] is True
    assert len(detail["amenities"]) >= 5

    dates_res = client.get("/api/listings/1/unavailable-dates")
    assert dates_res.status_code == 200
    assert len(dates_res.json()["unavailable_dates"]) == 4

    rev_res = client.get("/api/listings/1/reviews")
    assert rev_res.status_code == 200
    assert rev_res.json()["total"] >= 2

    missing = client.get("/api/listings/99999")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "listing_not_found"
