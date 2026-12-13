# Staylo (Airbnb-Style Marketplace) — Progress Tracker

**Started:** 2026-12-13 11:08 AM (PKT / UTC+5)  
**Last Updated:** 2026-12-13 11:16 AM  
**Target Finish & Deploy:** 8:00 PM today (Hard Deadline: 9:00 PM)

## Done
- **Phase 1 (Local Skeleton & Verification):**
  - Initialized git repository, `.gitignore`, `.env.example`
  - Created `backend/` FastAPI skeleton (`app/main.py`, `app/config.py`, `requirements.txt`, `Dockerfile`, `railway.toml`, `/api/health`, `tests/test_health.py`)
  - Created `frontend/` Next.js 16 (App Router + TypeScript + Tailwind CSS + Figtree font + `lucide-react`), configured `/api/*` rewrite to `BACKEND_URL` in `next.config.ts`, `vercel.json`, and verified `/` health check page
  - Verified locally: `pytest` (1 passed), `npm run lint` (0 errors), `npm run build` (passed), live `uvicorn` + `next start` `/api/health` proxy returned 200 OK

## In Progress
- **Phase 1 Deployment:** Waiting on public GitHub repo URL + Railway & Vercel setup, while starting Phase 2 backend schema/seed/read APIs so we stay ahead of schedule.

## Next
- Push Phase 1 commit to GitHub, deploy Backend on Railway (`/data` volume) & Frontend on Vercel (`BACKEND_URL`)
- Phase 2: SQLite schema (`db.py`, `models.py`), `seed.py` (30+ listings, 6+ cities, 4 hosts, 3 guests), read APIs
- Phase 3: Home grid, sticky search header, category bar, filters modal, URL state, pagination
- Phase 4: Listing detail page
- Phase 5: Booking flow, My Trips, pytest suite
- Phase 6: Host CRUD and dashboard
- Phase 7: Wishlist, toasts, responsive polish, UI comparison with Airbnb
- Phase 8: `README.md`, `EXPLAIN.md`, live end-to-end verification

## How to Run Locally
### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/api/health` | Swagger: `http://localhost:8000/docs`

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:3000` (proxies `/api/*` to `BACKEND_URL` or `http://localhost:8000`)

## Deploy URLs
- GitHub Repo: _pending user repo URL_
- Backend (Railway / Render): _pending deploy_
- Frontend (Vercel): _pending deploy_

## Known Bugs / Notes
- None yet
