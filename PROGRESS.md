# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 1:15 PM  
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
- **Phase 6 (Host CRUD & Dashboard):** `POST/PUT/DELETE /api/listings`, `POST /api/uploads`, `GET /api/host/listings`, `GET /api/host/bookings`, host dashboard at `/host` with listing form modal; host permission + soft-delete tests pass
- **Phase 7 (Wishlist, toasts, responsive):**
  - `GET /api/wishlist`, `PUT /api/wishlist/{id}`, `DELETE /api/wishlist/{id}` (login required), saved state returned as `is_wishlisted`
  - `/wishlist` page with saved grid, heart removal, loading skeleton, empty and error states
  - Global toast stack, Coming Soon modal, mobile bottom navigation, responsive header/search already in place
  - `pytest` now 13 passed (wishlist list/add/remove, auth, missing listing)

## In Progress
- **Phase 1 Cloud Deploy:** GitHub repo pushed; Railway & Vercel setup pending
- **Phase 7 (UI comparison):** compared with airbnb.com and fixed: card grid density (up to 6 cols, 3 at tablet), card meta truncation and "New" without star, mobile detail meta wrapping and dangling separator, mobile nav icon, "Become a host" wording
- **Phase 7 (host, trips, checkout UI):** fixed host dashboard mobile overflow and KPI height, tablet card width, trips mobile action row, checkout payment header and note wrapping, checkout mobile card-field overflow, checkout summary sticky only on desktop
- **Phase 7 (confirmation and modals):** stacked and full-width confirmation buttons on phones, photo remove button visible on touch, amenity labels wrap instead of truncating; cancel and review modals checked at 390 and 1440 with no overflow

## Phase 8 (docs done, live check pending)
- Root `README.md`: overview, demo users, local setup, features, architecture and ER Mermaid diagrams, API table, booking rules, deploy steps, mocked parts, limitations, layout
- `EXPLAIN.md`: folder/file walkthrough, booking flow line by line, schema rationale, 20 interview questions
- Still to do: live end-to-end verification after deploy

## Next
- Live end-to-end checks that write data: booking, double-booking 409, cancel, host create/edit, upload
- Auto-deploy on push (needs the Railway and Vercel GitHub apps installed)

## Deploy URLs
- GitHub Repo: https://github.com/150202-Pratham/staylo
- Backend (Railway): https://backend-production-7e00e9e4.up.railway.app (one replica, volume at `/data`)
- Frontend (Vercel): https://staylo.prathamgarg.me (alias https://staylo-one.vercel.app)
- API docs: https://backend-production-7e00e9e4.up.railway.app/docs

## Known Bugs / Notes
- Auth is mocked with the `X-User-Id` header, not real authentication.
- Vercel deploys on every push to `master` (Root Directory `frontend`). Railway still deploys by hand.
- `staylo.prathamgarg.me` points to Vercel by CNAME (`cname.vercel-dns.com`). Vercel serves the site over HTTP now and issues the HTTPS certificate itself.
