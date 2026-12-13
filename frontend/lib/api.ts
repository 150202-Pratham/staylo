import type {
  Amenity,
  Booking,
  ListingDetail,
  ListingSearchParams,
  ListingSummary,
  ListingWritePayload,
  PaginatedListings,
  QuoteResponse,
  Review,
  ReviewsResponse,
  UnavailableDatesResponse,
  User,
} from "./types";

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
  detail?: string;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { userId?: number | null } = {}
): Promise<T> {
  const { userId, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (!reqHeaders.has("Content-Type") && !(rest.body instanceof FormData)) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (userId !== undefined && userId !== null) {
    reqHeaders.set("X-User-Id", String(userId));
  }

  const res = await fetch(path, { ...rest, headers: reqHeaders });
  if (!res.ok) {
    let code = `http_${res.status}`;
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as ApiErrorBody;
      if (body.error?.message) {
        message = body.error.message;
        code = body.error.code || code;
      } else if (body.detail) {
        message = body.detail;
      }
    } catch {
      // keep fallback error message
    }
    throw new ApiClientError(res.status, code, message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export function fetchUsers(): Promise<User[]> {
  return apiFetch<User[]>("/api/users");
}

export function fetchAmenities(): Promise<Amenity[]> {
  return apiFetch<Amenity[]>("/api/amenities");
}

export function fetchListings(
  params: ListingSearchParams,
  userId?: number | null
): Promise<PaginatedListings> {
  const qs = new URLSearchParams();
  if (params.location) qs.set("location", params.location);
  if (params.check_in) qs.set("check_in", params.check_in);
  if (params.check_out) qs.set("check_out", params.check_out);
  if (params.guests && params.guests > 0) qs.set("guests", String(params.guests));
  if (params.category && params.category !== "All") qs.set("category", params.category);
  if (params.type && params.type !== "Any") qs.set("type", params.type);
  if (params.min_price !== undefined) qs.set("min_price", String(params.min_price));
  if (params.max_price !== undefined) qs.set("max_price", String(params.max_price));
  if (params.bedrooms && params.bedrooms > 0) qs.set("bedrooms", String(params.bedrooms));
  if (params.amenities && params.amenities.length > 0) {
    qs.set("amenities", params.amenities.join(","));
  }
  qs.set("page", String(params.page ?? 1));
  qs.set("limit", String(params.limit ?? 16));

  return apiFetch<PaginatedListings>(`/api/listings?${qs.toString()}`, { userId });
}

export function fetchListingDetail(id: number, userId?: number | null): Promise<ListingDetail> {
  return apiFetch<ListingDetail>(`/api/listings/${id}`, { userId });
}

export function fetchUnavailableDates(id: number): Promise<UnavailableDatesResponse> {
  return apiFetch<UnavailableDatesResponse>(`/api/listings/${id}/unavailable-dates`);
}

export function fetchListingReviews(id: number): Promise<ReviewsResponse> {
  return apiFetch<ReviewsResponse>(`/api/listings/${id}/reviews`);
}

export function postListingReview(
  listingId: number,
  payload: { rating: number; comment: string; booking_id?: number },
  userId: number
): Promise<Review> {
  return apiFetch<Review>(`/api/listings/${listingId}/reviews`, {
    method: "POST",
    body: JSON.stringify(payload),
    userId,
  });
}

export function requestQuote(payload: {
  listing_id: number;
  check_in: string;
  check_out: string;
  guests: number;
}): Promise<QuoteResponse> {
  return apiFetch<QuoteResponse>("/api/quotes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createBooking(
  payload: { listing_id: number; check_in: string; check_out: string; guests: number },
  userId: number
): Promise<Booking> {
  return apiFetch<Booking>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
    userId,
  });
}

export function fetchMyBookings(userId: number): Promise<Booking[]> {
  return apiFetch<Booking[]>("/api/bookings/me", { userId });
}

export function cancelBooking(bookingId: number, userId: number): Promise<Booking> {
  return apiFetch<Booking>(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    userId,
  });
}

export function fetchWishlist(userId: number): Promise<ListingSummary[]> {
  return apiFetch<ListingSummary[]>("/api/wishlist", { userId });
}

export function addToWishlist(listingId: number, userId: number): Promise<{ wishlisted: boolean }> {
  return apiFetch<{ wishlisted: boolean }>(`/api/wishlist/${listingId}`, {
    method: "PUT",
    userId,
  });
}

export function removeFromWishlist(
  listingId: number,
  userId: number
): Promise<{ wishlisted: boolean }> {
  return apiFetch<{ wishlisted: boolean }>(`/api/wishlist/${listingId}`, {
    method: "DELETE",
    userId,
  });
}

export function fetchHostListings(userId: number): Promise<ListingDetail[]> {
  return apiFetch<ListingDetail[]>("/api/host/listings", { userId });
}

export function fetchHostBookings(userId: number): Promise<Booking[]> {
  return apiFetch<Booking[]>("/api/host/bookings", { userId });
}

export function createListing(
  payload: ListingWritePayload,
  userId: number
): Promise<ListingDetail> {
  return apiFetch<ListingDetail>("/api/listings", {
    method: "POST",
    body: JSON.stringify(payload),
    userId,
  });
}

export function updateListing(
  id: number,
  payload: Partial<ListingWritePayload>,
  userId: number
): Promise<ListingDetail> {
  return apiFetch<ListingDetail>(`/api/listings/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    userId,
  });
}

export function deleteListing(id: number, userId: number): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/api/listings/${id}`, {
    method: "DELETE",
    userId,
  });
}

export async function uploadListingPhoto(
  file: File,
  userId: number
): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  return apiFetch<{ url: string }>("/api/uploads", {
    method: "POST",
    body: form,
    userId,
  });
}
