def test_wishlist_requires_login(client):
    res = client.get("/api/wishlist")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "auth_required"


def test_wishlist_list_add_and_remove(client):
    # Guest 5 is seeded with three saved listings
    seeded = client.get("/api/wishlist", headers={"X-User-Id": "5"})
    assert seeded.status_code == 200
    items = seeded.json()
    assert len(items) == 3
    assert all(item["is_wishlisted"] is True for item in items)

    # Save listing 2 for guest 5 (idempotent on repeat)
    add = client.put("/api/wishlist/2", headers={"X-User-Id": "5"})
    assert add.status_code == 200
    assert add.json()["wishlisted"] is True
    assert client.put("/api/wishlist/2", headers={"X-User-Id": "5"}).status_code == 200

    after_add = client.get("/api/wishlist", headers={"X-User-Id": "5"}).json()
    assert len(after_add) == 4
    assert any(item["id"] == 2 for item in after_add)

    # Listing detail now reports the saved state
    detail = client.get("/api/listings/2", headers={"X-User-Id": "5"}).json()
    assert detail["is_wishlisted"] is True

    # Other guests do not see guest 5's saved listing
    other = client.get("/api/wishlist", headers={"X-User-Id": "6"}).json()
    assert all(item["id"] != 2 for item in other)

    # Remove it again
    removed = client.delete("/api/wishlist/2", headers={"X-User-Id": "5"})
    assert removed.status_code == 200
    assert removed.json()["wishlisted"] is False
    after_remove = client.get("/api/wishlist", headers={"X-User-Id": "5"}).json()
    assert all(item["id"] != 2 for item in after_remove)


def test_wishlist_rejects_missing_listing(client):
    res = client.put("/api/wishlist/99999", headers={"X-User-Id": "5"})
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "listing_not_found"
