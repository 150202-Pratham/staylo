from datetime import date, timedelta


def _sample_listing_payload():
    return {
        "title": "Modern Harbourside Penthouse",
        "description": "Bright architect-designed apartment overlooking the harbour with fast Wi-Fi and private balcony.",
        "property_type": "Apartment",
        "category": "Cityscape",
        "city": "Sydney",
        "country": "Australia",
        "lat": -33.8688,
        "lng": 151.2093,
        "price_per_night": 240,
        "cleaning_fee": 55,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "baths": 2.0,
        "photos": [
            "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenity_ids": [1, 2, 4],
    }


def test_host_permissions_create_update_and_soft_delete(client):
    payload = _sample_listing_payload()

    # Guest (user 5) cannot create a listing
    guest_create = client.post("/api/listings", headers={"X-User-Id": "5"}, json=payload)
    assert guest_create.status_code == 403
    assert guest_create.json()["error"]["code"] == "host_required"

    # Host 1 creates a listing
    create_res = client.post("/api/listings", headers={"X-User-Id": "1"}, json=payload)
    assert create_res.status_code == 201
    created = create_res.json()
    listing_id = created["id"]
    assert created["host_id"] == 1
    assert len(created["photos"]) == 2
    assert len(created["amenities"]) == 3

    # Host 2 cannot edit or delete Host 1's listing
    other_edit = client.put(
        f"/api/listings/{listing_id}",
        headers={"X-User-Id": "2"},
        json={"price_per_night": 999},
    )
    assert other_edit.status_code == 403

    other_del = client.delete(f"/api/listings/{listing_id}", headers={"X-User-Id": "2"})
    assert other_del.status_code == 403

    # Host 1 updates title and price
    edit_res = client.put(
        f"/api/listings/{listing_id}",
        headers={"X-User-Id": "1"},
        json={"title": "Updated Harbourside Penthouse", "price_per_night": 265},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["price_per_night"] == 265

    # Book upcoming stay on the new listing
    today = date.today()
    book_res = client.post(
        "/api/bookings",
        headers={"X-User-Id": "5"},
        json={
            "listing_id": listing_id,
            "check_in": (today + timedelta(days=15)).isoformat(),
            "check_out": (today + timedelta(days=18)).isoformat(),
            "guests": 2,
        },
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    # Host bookings endpoint shows the reservation
    hb = client.get("/api/host/bookings", headers={"X-User-Id": "1"})
    assert hb.status_code == 200
    assert any(b["id"] == booking_id for b in hb.json())

    # Deleting listing with upcoming confirmed booking is refused (409)
    del_blocked = client.delete(f"/api/listings/{listing_id}", headers={"X-User-Id": "1"})
    assert del_blocked.status_code == 409
    assert del_blocked.json()["error"]["code"] == "listing_has_upcoming_bookings"

    # Cancel booking -> now soft delete succeeds
    client.post(f"/api/bookings/{booking_id}/cancel", headers={"X-User-Id": "5"})
    del_ok = client.delete(f"/api/listings/{listing_id}", headers={"X-User-Id": "1"})
    assert del_ok.status_code == 200
    assert del_ok.json()["deleted"] is True

    # Deleted listing returns 404 on detail and is excluded from host listings
    assert client.get(f"/api/listings/{listing_id}").status_code == 404
    hl = client.get("/api/host/listings", headers={"X-User-Id": "1"}).json()
    assert all(item["id"] != listing_id for item in hl)
