# EXPLAIN.md — code walkthrough for the interview

This file explains how Staylo is built, why the schema looks like this, and gives 20 likely questions with short answers.

## 1. What each folder does

### `backend/app`

| File | Job |
| --- | --- |
| `main.py` | Creates the FastAPI app. On startup it creates folders, creates tables, seeds an empty database, then serves requests. Adds CORS, static uploads and all routers. `/api/health` pings the database. |
| `config.py` | Finds the data folder. Uses `/data` when it is writable (Docker volume), else `backend/data`. Reads `DB_PATH`, `UPLOAD_DIR`, `CORS_ORIGINS` from the environment. |
| `db.py` | SQLAlchemy engine and session. Turns on `foreign_keys`, WAL and a busy timeout for every SQLite connection. |
| `models.py` | Nine tables with check constraints and indexes. No business rules here. |
| `schemas.py` | Pydantic models for input and output. Input limits (for example `price_per_night > 0`) live here. |
| `errors.py` | `ApiError` plus handlers. Every error leaves as `{"error": {"code", "message", "details"}}`. |
| `seed.py` | Adds demo data only when `users` is empty. Safe to call on every start. |

### `backend/app/routers`

Thin HTTP layer. Each function reads input, calls one service function and returns the result.

- `users.py` — `/users`, `/amenities`
- `listings.py` — search, detail, unavailable dates, reviews, host create/update/delete
- `bookings.py` — quote, create, my bookings, one booking, cancel
- `host.py` — host listings, host bookings, photo upload
- `wishlist.py` — list, save, remove

### `backend/app/services`

The business rules. These functions can be tested without HTTP.

- `auth.py` — reads `X-User-Id`, loads the user, enforces "must be a host".
- `listings.py` — builds search filters, serializes summaries, handles reviews.
- `bookings.py` — validates dates and guests, calculates the price, writes the booking in one transaction, cancels it.
- `host.py` — create, update, soft delete, host lists, file upload checks.
- `wishlist.py` — list, add, remove saved stays.

### `frontend/app`

One folder per route. Server files stay small; the `*Client.tsx` components do the interactive work.

- `/` → `HomeClient` (search, filters, grid, pagination from the URL)
- `/listings/[id]` → `ListingDetailClient` (gallery, calendar, quote card, reviews, map)
- `/book` → `CheckoutClient` (fake card form)
- `/bookings/[id]` → `BookingConfirmationClient`
- `/trips` → `TripsClient` (tabs, cancel, review)
- `/host` → `HostDashboardClient` (listings and reservations, create/edit modal)
- `/wishlist` → `WishlistClient` (saved stays, remove)

### `frontend/components`

Reusable pieces: `AppProvider` (users, current user, toasts, Coming Soon modal), `Navbar` (search modal, account switcher), `ListingCard`, `FiltersModal`, `AvailabilityCalendar`, `BookingCard`, `ListingFormModal`, `MobileBottomNav`, `Footer`, skeletons and state views.

### `frontend/lib`

- `api.ts` — one `apiFetch` wrapper. Adds `X-User-Id`, parses the error envelope into `ApiClientError`, and exposes one function per endpoint.
- `types.ts` — shared TypeScript types that mirror the Pydantic outputs.
- `format.ts` — money, date and night-count helpers.

## 2. The booking flow, line by line

### Step 1 — quote

`BookingCard` sends `POST /api/quotes` with `listing_id`, `check_in`, `check_out`, `guests`.

`routers/bookings.py` calls `services/bookings.calculate_quote`.

`validate_booking_inputs`:
1. `get_active_listing_or_404` loads the listing and rejects a deleted or missing one (`404`).
2. It compares `check_in` with `date.today()` and rejects a past date (`422 past_date`).
3. It rejects `check_out <= check_in` (`422 invalid_date_range`).
4. It rejects `guests < 1` or `guests > listing.max_guests` (`422 guest_limit_exceeded`).
5. It runs one query on `booked_nights` for `listing_id` with `night >= check_in AND night < check_out`. Any row means a conflict (`409 dates_unavailable`).

`compute_quote_amounts` calculates `subtotal`, `cleaning_fee`, `service_fee = round(subtotal * 0.14)` and `total`. All are integers.

### Step 2 — create

The checkout page sends `POST /api/bookings`. The cipher card fields are ignored.

`create_booking_transaction`:
1. It runs `validate_booking_inputs` again. The quote can be old; the booking must be fresh.
2. It builds a `Booking` row with the server price and `status="confirmed"`.
3. `db.add(booking)` then `db.flush()` gives the booking an id without committing.
4. `iter_stay_nights` walks from check-in to check-out, excluding check-out. Each night becomes a `BookedNight(listing_id, night, booking_id)`.
5. `db.commit()` writes everything together.
6. If any `(listing_id, night)` already exists, SQLite raises `IntegrityError` on the primary key. The `except` block calls `db.rollback()` and raises `ApiError(409, "dates_unavailable")`. The guest sees "Selected dates were just booked by another guest".

Why this is safe: the two guests race on the same primary key. The database allows one winner. There is no read-then-write gap that can let both pass.

### Step 3 — confirmation

The response includes the booking plus a small listing snippet (title, city, cover photo). The browser goes to `/bookings/[id]`, which reads `GET /api/bookings/{id}`. That endpoint allows only the guest or the host of that listing (`403` for anyone else).

### Step 4 — cancel

`POST /api/bookings/{id}/cancel` checks that the caller is the guest (`403` else), that the booking is not already cancelled (`409`), then:
1. Sets `status = "cancelled"`.
2. Deletes every `booked_nights` row with `booking_id = id`.
3. Commits once.

The dates appear in search again immediately. A past trip is not blocked from cancellation by the backend; the UI only shows the cancel button for upcoming trips.

### Step 5 — review

`POST /api/listings/{id}/reviews` stores rating and comment. The Trips page offers it for past trips and sends the `booking_id`. The API does not force a completed booking, which is a documented limitation.

## 3. Why the schema is designed this way

**One row per booked night (`booked_nights`).**
Overlap checks with two date ranges are easy to get wrong at the edges. With one row per night, "is this night taken?" is a primary key lookup. Availability is `night >= check_in AND night < check_out` on an index. The same table gives a booking its lock, because two bookings cannot insert the same `(listing_id, night)`.

**Half-open dates `[check_in, check_out)`.**
The guest sleeps on check-in night but not on check-out night. Half-open ranges make "one guest leaves the day the next arrives" work with no special case. Night count is just `(check_out - check_in).days`.

**Money stored twice (listing price and booking price).**
The booking copies the nightly price, cleaning fee and total at the time of booking. If a host changes the price later, old receipts stay correct. This is how real booking systems keep history.

**Server-side pricing.**
The client sends dates and guests only. Every amount is computed on the server in `compute_quote_amounts`. A changed price in the browser cannot change the charge.

**Soft delete (`deleted_at`).**
Bookings and reviews point at the listing. A hard delete would break history. Soft delete hides the listing from search and detail (`404`) but keeps rows for receipts. It is refused while a confirmed booking is still in the future, so a guest never arrives at a deleted home.

**Separate `listing_photos` table with `position`.**
The carousel order must be stable. A position column gives an explicit order. The same for `listing_amenities`, a join table with a composite primary key, so an amenity cannot be added twice.

**`users.is_host` instead of a role table.**
There are only two roles in this demo and one host flag. A full role table would add joins for no benefit here.

**Check constraints.**
Rating between 1 and 5, positive price, valid date order, status in a small set. The database refuses bad data even if a future code path forgets a validation.

**Indexes.**
`(deleted_at, city)`, `(deleted_at, category)`, `(deleted_at, price_per_night)` match the search filters. `(listing_id, night)` is the booked-nights primary key. `(guest_id, status)` and `(listing_id, check_in, check_out)` cover trip lists and host booking lists.

**One writer.**
SQLite allows one writer. The app sets WAL and a busy timeout, and the deployment uses one replica. That is enough for a demo and is stated in the README.

## 4. Twenty likely questions and short answers

1. **How do you stop double bookings?**
   One `booked_nights` row per night with primary key `(listing_id, night)`. The booking and its nights go in one transaction. A conflict raises `IntegrityError`, we roll back and return `409`.

2. **Why not check availability and then insert?**
   That has a race window. The primary key makes the database the referee. The availability check is only for a friendly early error.

3. **What are half-open dates?**
   `[check_in, check_out)`. The guest does not stay on the check-out day, so the next guest can arrive that day.

4. **Where is the price calculated?**
   Only on the server, in `services/bookings.compute_quote_amounts`. The client sends no money values.

5. **What is the service fee?**
   14 percent of the accommodation subtotal, rounded to a whole dollar, plus the host's cleaning fee.

6. **How does cancel free dates?**
   It sets the booking status to cancelled and deletes the booking's `booked_nights` rows in one commit.

7. **Can a host delete a listing with future bookings?**
   No. The API returns `409 listing_has_upcoming_bookings` while a confirmed booking has `check_out >= today`.

8. **What does soft delete change?**
   It sets `deleted_at`. Detail returns `404`, search and host lists exclude it, bookings and reviews stay for receipts.

9. **How is login done?**
   Mocked. The browser sends `X-User-Id`, the backend loads that user and enforces roles. It is not secure and the README says so.

10. **How do you stop a host editing another host's listing?**
    `update_host_listing` compares `listing.host_id` with the current host and returns `403`.

11. **How do dates reach the calendar?**
    `GET /api/listings/{id}/unavailable-dates` returns booked nights from today. The calendar disables them.

12. **How does search exclude booked homes?**
    The query adds `NOT IN` on a subquery of `booked_nights` that touch the requested range. The range is again half-open.

13. **How is search state kept?**
    In the URL. `HomeClient` parses `useSearchParams`, writes changes with `router.push`, and the API call follows the URL. Reload and sharing keep the search.

14. **Why a Next.js rewrite instead of direct calls?**
    The browser calls the same origin, so CORS and cookies stay simple. Only `BACKEND_URL` changes between local and production.

15. **What happens when a photo upload is bad?**
    `save_uploaded_photo` checks the extension (JPG/JPEG/PNG/WebP), rejects empty files, and rejects files over 8 MB with `422`.

16. **How do reviews get an average?**
    `_listing_ratings_map` groups reviews by listing with `AVG` and `COUNT` in one query, then the summary is built once per page. This avoids N+1 queries.

17. **Why are there tests for adjacent bookings?**
    The half-open rule is the easiest thing to break. A test books days 1–3 and then 3–5 and expects success.

18. **What is the biggest weakness?**
    Mocked auth and single-writer SQLite. Both are stated in the README and are fine for the assignment, not for production.

19. **How does the database survive a restart?**
    On Railway the file lives on a mounted volume at `/data/app.db`. The app reseeds only when the database is empty, so restart does not duplicate data.

20. **What would you do next with more time?**
    Real auth with sessions, Postgres with row locks or exclusion constraints, image storage in object storage, and a live map with price pins.
