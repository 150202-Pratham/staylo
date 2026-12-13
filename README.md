# Staylo — an Airbnb-style stay marketplace

Staylo is a full-stack demo marketplace for booking short stays. Guests can search by place, dates, guests and filters, open a listing, get a price quote, book, cancel, review a past stay and save stays to a wishlist. Hosts can create, edit and delete their own listings and see their reservations.

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS, in `frontend/`
- **Backend:** FastAPI + SQLAlchemy + Pydantic, in `backend/`
- **Database:** SQLite with its own schema, seeded automatically on first start
- **Payments, photos and login are mocked** for this assignment

## Live links

| Part | URL |
| --- | --- |
| Frontend (custom domain) | https://staylo.prathamgarg.me |
| Frontend (Vercel alias) | https://staylo-one.vercel.app |
| Backend (Railway) | https://backend-production-7e00e9e4.up.railway.app |
| API docs (Swagger) | https://backend-production-7e00e9e4.up.railway.app/docs |

The backend runs on Railway with one replica and a volume mounted at `/data` for the SQLite file and uploaded photos. The Next.js app rewrites `/api/*` to `BACKEND_URL`, so the browser talks to one origin. Deployment files: `backend/Dockerfile`, `backend/railway.toml`, `frontend/vercel.json`, `.env.example`. See [Deploy](#deploy).

## Demo users (mock login)

Login is mocked. Use the user menu (top right) and pick an account under **Log in as**. The browser sends the user id in the `X-User-Id` header. This is **not secure authentication**.

| ID | Name | Role |
| --- | --- | --- |
| 1 | Elena Rostova | Host, Superhost |
| 2 | Kenji Takahashi | Host, Superhost |
| 3 | Maya Alvarez | Host |
| 4 | Lucas Lindqvist | Host |
| 5 | Sofia Chen | Guest (default) |
| 6 | Marcus Vance | Guest |
| 7 | Aria Patel | Guest |

Switch to a host account to open **Host dashboard** and manage listings.

## Run it locally

You need Python 3.12+ and Node.js 20+.

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- The database file is created at `backend/data/app.db` on first start.
- Seed data is added only when the database has no users. It covers 7 users, 32 listings in 8 cities, 14 amenities, reviews, wishlist items, past and future bookings.
- Health check: `GET http://localhost:8000/api/health`
- Swagger UI: `http://localhost:8000/docs`

### 2. Frontend

```bash
cd frontend
npm install
# optional: point to a different backend
# Windows PowerShell: $env:BACKEND_URL="http://localhost:8000"; npm run dev
BACKEND_URL=http://localhost:8000 npm run dev
```

Open `http://localhost:3000`. The Next.js rewrite sends `/api/*` to `BACKEND_URL`.

### 3. Tests

```bash
cd backend
.venv/Scripts/python -m pytest      # Windows
.venv/bin/python -m pytest          # macOS/Linux
```

13 tests cover overlap and double booking, adjacent half-open stays, past dates, guest limits, server pricing, booking permissions, cancel/rebook, host CRUD and permissions, soft delete with upcoming bookings, and the wishlist API.

## Features

**Search and browse**
- Sticky header with logo, pill search (Where / Check in / Check out / Who), host link and user menu
- Category bar and filter modal (price, property type, bedrooms, amenities)
- Card grid with photo carousel, dots, heart, rating and price
- Search state is kept in the URL. Pagination is server-backed (`page`, `limit`).
- Dates in the search exclude listings that are already booked.

**Listing detail** at `/listings/[id]`
- 5-photo mosaic with "Show all photos" modal
- Host block, description, amenities with modal
- Two-month availability calendar; booked nights are disabled
- Sticky quote card with price breakdown
- Reviews with rating summary
- OpenStreetMap embed and a location block

**Booking**
- Dates and guests validated on the server: no past dates, at least 1 night, no overlap, guest limit
- Checkout at `/book` with a fake card form
- Confirmation at `/bookings/[id]`
- My Trips at `/trips` with Upcoming / Past / Cancelled tabs, cancel modal and post-stay review modal
- A booking blocks its nights. Cancel frees them at once.

**Host** at `/host`
- List, create, edit and delete own listings
- Photos by URL or file upload
- See own listings and their reservations
- Delete is soft and is refused while a confirmed booking is in the future

**Wishlist** at `/wishlist`
- Heart on cards and on the detail page
- Saves to the database per user and persists across reloads
- Remove from the wishlist page

**UI**
- Loading skeletons, empty states, error states, 404 page
- Toasts and a "Coming Soon" modal (messages, identity verification)
- Mobile bottom navigation, full-screen search on mobile, responsive grid

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| F[Next.js on Vercel]
    F -->|/api/* rewrite| A[FastAPI on Railway]
    A --> D[(SQLite /data/app.db)]
    A --> U[/uploads on /data/]
```

The frontend never calls the backend directly. `frontend/next.config.ts` rewrites `/api/:path*` to `${BACKEND_URL}/api/:path*`. This keeps cookies, headers and CORS simple and lets the same code run locally and in production.

### Database schema

```mermaid
erDiagram
    users ||--o{ listings : hosts
    users ||--o{ bookings : books
    users ||--o{ reviews : writes
    users ||--o{ wishlist : saves
    listings ||--o{ listing_photos : has
    listings ||--o{ listing_amenities : has
    amenities ||--o{ listing_amenities : tagged
    listings ||--o{ bookings : receives
    bookings ||--o{ booked_nights : blocks
    listings ||--o{ reviews : gets
    listings ||--o{ wishlist : saved_in

    users {
        int id PK
        string name
        string email UK
        string avatar_url
        bool is_host
        bool is_superhost
        datetime joined_at
    }
    listings {
        int id PK
        int host_id FK
        string title
        string description
        string property_type
        string category
        string city
        string country
        float lat
        float lng
        int price_per_night
        int cleaning_fee
        int max_guests
        int bedrooms
        int beds
        float baths
        datetime created_at
        datetime deleted_at
    }
    bookings {
        int id PK
        int listing_id FK
        int guest_id FK
        date check_in
        date check_out
        int guests
        int nights
        int nightly_price
        int cleaning_fee
        int service_fee
        int total
        string status
        datetime created_at
    }
    booked_nights {
        int listing_id PK
        date night PK
        int booking_id FK
    }
    reviews {
        int id PK
        int listing_id FK
        int author_id FK
        int booking_id FK
        int rating
        string comment
        datetime created_at
    }
    wishlist {
        int user_id PK
        int listing_id PK
    }
```

Key rules:
- `booked_nights` has the primary key `(listing_id, night)`. One row per night, so the database itself blocks a double booking.
- Dates are half-open: `[check_in, check_out)`. The check-out day is free for the next guest.
- Money is stored as integer US dollars.
- `listings.deleted_at` is a soft delete.
- SQLite runs with `PRAGMA foreign_keys=ON`.

## API overview

All routes are under `/api`. Login (when needed) = `X-User-Id` header. Errors always use one shape: `{"error": {"code": "...", "message": "...", "details": ...}}`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check with database ping |
| GET | `/users` | Demo users |
| GET | `/amenities` | Amenity list |
| GET | `/listings` | Search: `location`, `check_in`, `check_out`, `guests`, `category`, `type`, `min_price`, `max_price`, `bedrooms`, `amenities`, `page`, `limit` |
| GET | `/listings/{id}` | Listing detail (includes `is_wishlisted` for the current user) |
| GET | `/listings/{id}/unavailable-dates` | Booked nights from today |
| GET | `/listings/{id}/reviews` | Reviews and average rating |
| POST | `/listings/{id}/reviews` | Add a review |
| POST | `/listings` | Create own listing (host only) |
| PUT | `/listings/{id}` | Update own listing (host only) |
| DELETE | `/listings/{id}` | Soft delete own listing (host only) |
| POST | `/quotes` | Server price quote, no side effects |
| POST | `/bookings` | Create booking (transactional) |
| GET | `/bookings/me` | My bookings |
| GET | `/bookings/{id}` | One booking (guest or host of the listing) |
| POST | `/bookings/{id}/cancel` | Cancel own booking and free the nights |
| GET | `/host/listings` | Own listings |
| GET | `/host/bookings` | Bookings on own listings |
| POST | `/uploads` | Upload a photo (JPG/PNG/WebP, max 8 MB) |
| GET | `/wishlist` | Own saved stays |
| PUT | `/wishlist/{listing_id}` | Save a stay (idempotent) |
| DELETE | `/wishlist/{listing_id}` | Remove a saved stay |

Status codes: `200` OK, `201` created, `401` missing/unknown user, `403` wrong role or not the owner, `404` missing listing or booking, `409` dates taken, already cancelled, or listing has upcoming bookings, `422` validation error.

## How the booking works

1. The guest picks dates and guests. The card calls `POST /api/quotes` for a price. The server calculates everything.
2. Checkout calls `POST /api/bookings`. The server validates the dates, the guest count and the availability again.
3. In one transaction it inserts the `bookings` row and one `booked_nights` row per night.
4. If another guest grabbed a night first, the primary key conflicts. The transaction rolls back and the API returns `409 dates_unavailable`.
5. Cancel sets `status = cancelled` and deletes the booking's `booked_nights` rows in one commit.

Price formula: `subtotal = price_per_night × nights`, `service_fee = round(subtotal × 0.14)`, `total = subtotal + cleaning_fee + service_fee`. The client never sends a price.

## Deploy

**Backend on Railway**
1. New project → Deploy from the repo, root directory `backend`.
2. Railway reads `railway.toml` and builds the Dockerfile.
3. Add a volume mounted at `/data`.
4. Set variables: `DB_PATH=/data/app.db`, `UPLOAD_DIR=/data/uploads`, `CORS_ORIGINS=https://<your-vercel-app>`.
5. Health check path is `/api/health`. Keep one replica: SQLite allows one writer.

**Frontend on Vercel**
1. Import the repo, root directory `frontend`.
2. Set `BACKEND_URL=https://<your-railway-app>` (no trailing slash).
3. Deploy. `vercel.json` uses `npm run build`.

If you use Render free instead of Railway: its disk is wiped on restart, redeploy or sleep. The app reseeds an empty database, but **bookings and uploads are lost**. Volume-backed Railway does not have this problem.

## Assumptions and mocked parts

- **Login is mocked.** `X-User-Id` is trusted as given. Do not use this for real data.
- **Payments are mocked.** The card form accepts any plausible input and charges nothing.
- **Photos are external Unsplash URLs.** Seeded URLs were checked to load. A host can also upload a file, stored under `UPLOAD_DIR`.
- **Maps are a static OpenStreetMap embed**, not a live map with price pins.
- **No email or SMS** is sent.
- Coming soon: messaging, identity verification, real payments and live map pins. These open a "Coming soon" modal.
- Money is treated as integer USD. No currency conversion or taxes.

## Known limitations

- SQLite and one backend replica: fine for a demo, not for large traffic.
- No rate limit, no real session, no password.
- A review can be posted without a completed booking through the API; the UI only offers reviews for past trips.
- Search uses `LIKE` matching and simple date overlap; there is no full-text index.
- Railway runs one backend replica with a volume at `/data`; the SQLite file and uploads live there.
- Auto-deploy from GitHub is not connected yet. A new push needs a manual deploy until the GitHub app is installed on Railway and Vercel.
- Vercel needs Root Directory `frontend` if Git auto-deploy is turned on later.

## Project layout

```
backend/
  app/
    main.py          FastAPI app, CORS, lifespan, router wiring, /api/health
    config.py        paths, DB location, CORS origins
    db.py            engine, SQLite pragmas, session factory
    models.py        SQLAlchemy tables and constraints
    schemas.py       Pydantic request/response models
    errors.py        ApiError and one JSON error format
    seed.py          idempotent demo data
    routers/         users, listings, bookings, host, wishlist
    services/        business rules (listings, bookings, host, wishlist, auth)
  tests/             pytest suites
  Dockerfile         backend image
  railway.toml       Railway build and health check
frontend/
  app/               routes: /, /listings/[id], /book, /bookings/[id], /trips, /host, /wishlist
  components/        reusable UI: Navbar, ListingCard, modals, calendars, provider
  lib/               API client, types, formatting helpers
  next.config.ts     /api/* rewrite to BACKEND_URL
  vercel.json        Vercel build
PROGRESS.md          build tracker and known issues
EXPLAIN.md           code walkthrough and interview questions
```

## AI tools used

This assignment was built with the help of an AI coding agent (Codebuff / Freebuff) working in the repository. A second AI model wrote the initial phase plan. All code was run, tested and reviewed in this repo before it was reported as working.
