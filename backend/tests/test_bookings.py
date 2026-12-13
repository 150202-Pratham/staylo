from datetime import date, timedelta
from sqlalchemy import func, select

from app.models import BookedNight, Listing


def test_quote_price_calculation(client, test_db):
    listing = test_db.get(Listing, 2)
    today = date.today()
    ci = (today + timedelta(days=20)).isoformat()
    co = (today + timedelta(days=24)).isoformat()

    res = client.post(
        "/api/quotes",
        json={"listing_id": 2, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert res.status_code == 200
    data = res.json()
    expected_subtotal = listing.price_per_night * 4
    expected_service = round(expected_subtotal * 0.14)
    assert data["nights"] == 4
    assert data["accommodation_subtotal"] == expected_subtotal
    assert data["cleaning_fee"] == listing.cleaning_fee
    assert data["service_fee"] == expected_service
    assert data["total"] == expected_subtotal + listing.cleaning_fee + expected_service


def test_booking_creates_booked_nights_and_blocks_overlap(client, test_db):
    today = date.today()
    ci = (today + timedelta(days=30)).isoformat()
    co = (today + timedelta(days=33)).isoformat()

    # Create booking as Guest 5 (Sofia)
    create_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "5"},
        json={"listing_id": 2, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert create_res.status_code == 201
    booking = create_res.json()
    assert booking["nights"] == 3
    assert booking["status"] == "confirmed"

    # Verify 3 booked_nights rows were persisted
    count_nights = test_db.scalar(
        select(func.count(BookedNight.night)).where(BookedNight.booking_id == booking["id"])
    )
    assert count_nights == 3

    # Exact overlap returns 409
    overlap1 = client.post(
        "/api/bookings",
        headers={"X-User-Id": "6"},
        json={"listing_id": 2, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert overlap1.status_code == 409
    assert overlap1.json()["error"]["code"] == "dates_unavailable"

    # Partial overlap (starts inside existing booking) returns 409
    overlap2 = client.post(
        "/api/bookings",
        headers={"X-User-Id": "6"},
        json={
            "listing_id": 2,
            "check_in": (today + timedelta(days=32)).isoformat(),
            "check_out": (today + timedelta(days=35)).isoformat(),
            "guests": 2,
        },
    )
    assert overlap2.status_code == 409

    # Adjacent booking (check_in == previous check_out) succeeds (half-open range)
    adj_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "6"},
        json={
            "listing_id": 2,
            "check_in": co,
            "check_out": (today + timedelta(days=36)).isoformat(),
            "guests": 2,
        },
    )
    assert adj_res.status_code == 201


def test_past_dates_and_guest_limit_rejected(client):
    today = date.today()
    past = (today - timedelta(days=2)).isoformat()
    future = (today + timedelta(days=2)).isoformat()

    past_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "5"},
        json={"listing_id": 2, "check_in": past, "check_out": future, "guests": 2},
    )
    assert past_res.status_code == 422
    assert past_res.json()["error"]["code"] == "past_date"

    # Listing 2 has max_guests=4
    guest_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "5"},
        json={
            "listing_id": 2,
            "check_in": (today + timedelta(days=40)).isoformat(),
            "check_out": (today + timedelta(days=42)).isoformat(),
            "guests": 9,
        },
    )
    assert guest_res.status_code == 422
    assert guest_res.json()["error"]["code"] == "guest_limit_exceeded"


def test_my_trips_permissions_and_cancel_frees_dates(client):
    today = date.today()
    ci = (today + timedelta(days=50)).isoformat()
    co = (today + timedelta(days=53)).isoformat()

    res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "5"},
        json={"listing_id": 3, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert res.status_code == 201
    booking_id = res.json()["id"]

    # User 5 sees it in /bookings/me; User 6 does not
    me5 = client.get("/api/bookings/me", headers={"X-User-Id": "5"}).json()
    me6 = client.get("/api/bookings/me", headers={"X-User-Id": "6"}).json()
    assert any(b["id"] == booking_id for b in me5)
    assert all(b["id"] != booking_id for b in me6)

    # User 6 cannot cancel User 5's booking
    forbidden = client.post(f"/api/bookings/{booking_id}/cancel", headers={"X-User-Id": "6"})
    assert forbidden.status_code == 403

    # User 5 cancels -> status becomes cancelled and dates are free for User 6
    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel", headers={"X-User-Id": "5"})
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    rebook_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "6"},
        json={"listing_id": 3, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert rebook_res.status_code == 201
