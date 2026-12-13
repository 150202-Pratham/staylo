# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 11:31 AM  
**Target Finish & Deploy:** 8:00 PM today (Hard Deadline: 9:00 PM)

## Done
- **Phase 1 (Local Skeleton & Verification):** FastAPI + Next.js skeletons, `/api/*` rewrite, Dockerfile, `railway.toml`, `vercel.json`
- **Phase 2 (Database, Seed, Read APIs):** SQLite schema (`db.py`, `models.py`), `seed.py` (32 listings, 8 cities, 4 hosts, 3 guests, 14 amenities, 5 verified photos/listing), read APIs
- **Phase 3 (Home Grid, Search, Filters, Pagination):** Sticky pill header, expanded search modal, category bar, filters modal, photo carousel cards, URL-synced search & pagination, skeletons/empty/error/404 states
- **Phase 4 (Listing Detail Page):** `/listings/[id]` with 5-photo mosaic + modal, host block, amenities modal, 2-month half-open calendar, sticky server-backed quote card, reviews, OpenStreetMap embed
- **Phase 5 (Booking Flow, My Trips, Tests):**
  - Transactional `POST /api/bookings` (inserts booking + `booked_nights` atomically, rolls back with 409 on PK conflict), `GET /api/bookings/me`, `GET /api/bookings/{id}`, `POST /api/bookings/{id}/cancel` (releases `booked_nights`), `POST /api/listings/{id}/reviews`
  - Checkout (`/book`), Confirmation (`/bookings/[id]`), My Trips (`/trips`) with Upcoming/Past/Cancelled tabs, cancel modal, and post-stay review modal
  - `pytest` (9 passed covering overlap, adjacent half-open bookings, past dates, guest limits, server pricing, permissions, cancel/rebook)

## In Progress
- **Phase 1 Cloud Deploy:** Awaiting public GitHub repo URL + Railway & Vercel setup
- **Phase 6:** Host CRUD (`POST/PUT/DELETE /api/listings`, `/api/uploads`, `/api/host/listings`, `/api/host/bookings`) and Host Dashboard (`/host`)

## Next
- Phase 7: Wishlist, toasts, responsive polish, UI comparison with Airbnb
- Phase 8: `README.md`, `EXPLAIN.md`, live end-to-end verification

## Deploy URLs
- GitHub Repo: _pending user repo URL_
- Backend (Railway / Render): _pending deploy_
- Frontend (Vercel): _pending deploy_

## Known Bugs / Notes
- Heart button on home/detail pages triggers `/api/wishlist` (to be added in Phase 7).
