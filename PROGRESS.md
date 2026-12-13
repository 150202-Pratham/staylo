# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 11:27 AM  
**Target Finish & Deploy:** 8:00 PM today (Hard Deadline: 9:00 PM)

## Done
- **Phase 1 (Local Skeleton & Verification):** FastAPI + Next.js skeletons, `/api/*` rewrite, Dockerfile, `railway.toml`, `vercel.json`
- **Phase 2 (Database, Seed, Read APIs):** SQLite schema (`db.py`, `models.py`), `seed.py` (32 listings, 8 cities, 4 hosts, 3 guests, 14 amenities, 5 verified photos/listing), read APIs
- **Phase 3 (Home Grid, Search, Filters, Pagination):** Sticky pill header, expanded search modal, category bar, filters modal, photo carousel cards, URL-synced search & pagination, skeletons/empty/error/404 states
- **Phase 4 (Listing Detail Page):**
  - Added server-authoritative `POST /api/quotes` endpoint (`services/bookings.py`, `routers/bookings.py`)
  - Built `/listings/[id]` with 5-photo mosaic + "Show all photos" modal, host block, highlights, description, amenities modal, 2-month half-open `AvailabilityCalendar`, sticky `BookingCard` with live quote breakdown, mobile reserve sheet, reviews section, and OpenStreetMap location embed

## In Progress
- **Phase 1 Cloud Deploy:** Awaiting public GitHub repo URL + Railway & Vercel setup
- **Phase 5:** Booking flow (`/book` checkout + confirmation), My Trips (`/trips`), transactional `booked_nights` 409 lock, cancel booking, and pytest suite

## Next
- Phase 6: Host CRUD and dashboard
- Phase 7: Wishlist, toasts, responsive polish, UI comparison with Airbnb
- Phase 8: `README.md`, `EXPLAIN.md`, live end-to-end verification

## Deploy URLs
- GitHub Repo: _pending user repo URL_
- Backend (Railway / Render): _pending deploy_
- Frontend (Vercel): _pending deploy_

## Known Bugs / Notes
- Heart button on home/detail pages triggers `/api/wishlist` (to be added in Phase 7).
