# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 11:24 AM  
**Target Finish & Deploy:** 8:00 PM today (Hard Deadline: 9:00 PM)

## Done
- **Phase 1 (Local Skeleton & Verification):**
  - Initialized git repository, `.gitignore`, `.env.example`, FastAPI + Next.js skeletons, `/api/*` rewrite, Dockerfile, `railway.toml`, `vercel.json`
- **Phase 2 (Database, Seed, Read APIs):**
  - SQLite schema (`db.py`, `models.py`), `seed.py` (32 listings, 8 cities, 4 hosts, 3 guests, 14 amenities, 5 verified photos/listing, bookings & reviews), read APIs (`pytest`: 5 passed)
- **Phase 3 (Home Grid, Search, Filters, Pagination):**
  - Typed API client & helpers (`frontend/lib/api.ts`, `types.ts`, `format.ts`)
  - Shared context (`AppProvider.tsx` with mocked "Log in as" user switcher, toast stack, Coming Soon modal)
  - Airbnb-style sticky header (`Navbar.tsx`) with desktop search pill, expanded search modal, mobile full-screen search, and user menu
  - Horizontal category icon bar (`CategoryBar.tsx`) + `FiltersModal.tsx` (price range, property type, bedrooms, amenities)
  - Responsive card grid (`ListingCard.tsx` with photo carousel, dots, heart icon, Guest favorite badge), skeletons, empty/error/404 states, URL-synced search & pagination (`HomeClient.tsx`), `Footer.tsx`, `MobileBottomNav.tsx`
  - Verified: `npm run lint` (0 errors) & `npm run build` (passed)

## In Progress
- **Phase 1 Cloud Deploy:** Awaiting public GitHub repo URL + Railway & Vercel setup
- **Phase 4:** Listing detail page (5-photo mosaic + modal, host block, amenities modal, 2-month calendar, sticky booking card with quote breakdown, reviews, map)

## Next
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
### Frontend
```bash
cd frontend
npm run dev
```

## Deploy URLs
- GitHub Repo: _pending user repo URL_
- Backend (Railway / Render): _pending deploy_
- Frontend (Vercel): _pending deploy_

## Known Bugs / Notes
- Heart button on home cards triggers `/api/wishlist` (to be added in Phase 7).
