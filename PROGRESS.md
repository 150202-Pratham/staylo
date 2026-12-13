# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 11:20 AM  
**Target Finish & Deploy:** 8:00 PM today (Hard Deadline: 9:00 PM)

## Done
- **Phase 1 (Local Skeleton & Verification):**
  - Initialized git repository, `.gitignore`, `.env.example`
  - FastAPI skeleton (`app/main.py`, `app/config.py`, `Dockerfile`, `railway.toml`, `/api/health`)
  - Next.js 16 (App Router + TypeScript + Tailwind CSS + Figtree font + `lucide-react`) + `/api/*` rewrite to `BACKEND_URL`
- **Phase 2 (Database, Seed, Read APIs):**
  - Implemented SQLite schema in `backend/app/db.py` & `backend/app/models.py` (`users`, `listings`, `listing_photos`, `amenities`, `listing_amenities`, `bookings`, `booked_nights`, `reviews`, `wishlist`) with `PRAGMA foreign_keys=ON`, WAL mode, indexes, and check constraints
  - Unified API error envelope (`backend/app/errors.py`) and Pydantic schemas (`backend/app/schemas.py`)
  - Implemented idempotent `backend/app/seed.py`: 4 hosts (2 Superhosts), 3 guests, 14 amenities, 32 listings across 8 cities & 8 categories with 5 verified photos each (62/62 Unsplash URLs HTTP 200 verified), past/future bookings + `booked_nights`, reviews, and wishlists
  - Implemented read APIs: `GET /api/users`, `GET /api/amenities`, `GET /api/listings` (location, half-open check_in/check_out, guests, category, type, min_price, max_price, bedrooms, amenities, pagination), `GET /api/listings/{id}`, `GET /api/listings/{id}/unavailable-dates`, `GET /api/listings/{id}/reviews`
  - Verified with `pytest` (5 passed)

## In Progress
- **Phase 1 Cloud Deploy:** Awaiting public GitHub repo URL + Railway & Vercel setup
- **Phase 3:** Frontend foundation (`lib/`, shared UI shell, header search pill, category bar, filters modal, home listing grid, pagination, URL state)

## Next
- Phase 4: Listing detail page
- Phase 5: Booking flow, My Trips, pytest suite
- Phase 6: Host CRUD and dashboard
- Phase 7: Wishlist, toasts, responsive polish, UI comparison with Airbnb
- Phase 8: `README.md`, `EXPLAIN.md`, live end-to-end verification

## How to Run Locally
### Backend
```bash
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/api/health` | Swagger: `http://localhost:8000/docs`

### Frontend
```bash
cd frontend
npm run dev
```
App URL: `http://localhost:3000` (proxies `/api/*` to `BACKEND_URL` or `http://localhost:8000`)

## Deploy URLs
- GitHub Repo: _pending user repo URL_
- Backend (Railway / Render): _pending deploy_
- Frontend (Vercel): _pending deploy_

## Known Bugs / Notes
- None
