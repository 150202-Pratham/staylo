export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
  is_host: boolean;
  is_superhost: boolean;
  joined_at: string;
}

export interface HostSummary {
  id: number;
  name: string;
  avatar_url: string;
  is_superhost: boolean;
  joined_at: string;
}

export interface Amenity {
  id: number;
  name: string;
  icon: string;
}

export interface ListingPhoto {
  id: number;
  url: string;
  position: number;
}

export interface ListingSummary {
  id: number;
  host_id: number;
  title: string;
  property_type: string;
  category: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  price_per_night: number;
  cleaning_fee: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  photos: ListingPhoto[];
  rating: number | null;
  review_count: number;
  is_wishlisted: boolean;
  host: HostSummary;
}

export interface ListingDetail extends ListingSummary {
  description: string;
  amenities: Amenity[];
  created_at: string;
}

export interface PaginatedListings {
  items: ListingSummary[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  has_more: boolean;
}

export interface UnavailableDatesResponse {
  listing_id: number;
  unavailable_dates: string[];
}

export interface ReviewAuthor {
  id: number;
  name: string;
  avatar_url: string;
}

export interface Review {
  id: number;
  listing_id: number;
  author_id: number;
  booking_id: number | null;
  rating: number;
  comment: string;
  created_at: string;
  author: ReviewAuthor;
}

export interface ReviewsResponse {
  listing_id: number;
  average_rating: number | null;
  total: number;
  items: Review[];
}

export interface QuoteResponse {
  listing_id: number;
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  nightly_price: number;
  accommodation_subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  total: number;
}

export interface BookingListingSnippet {
  id: number;
  title: string;
  city: string;
  country: string;
  property_type: string;
  cover_photo: string | null;
}

export interface Booking {
  id: number;
  listing_id: number;
  guest_id: number;
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  nightly_price: number;
  cleaning_fee: number;
  service_fee: number;
  total: number;
  status: "confirmed" | "cancelled";
  created_at: string;
  listing: BookingListingSnippet;
  guest: ReviewAuthor | null;
}

export interface ListingSearchParams {
  location?: string;
  check_in?: string;
  check_out?: string;
  guests?: number;
  category?: string;
  type?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  amenities?: number[];
  page?: number;
  limit?: number;
}

export interface ListingWritePayload {
  title: string;
  description: string;
  property_type: string;
  category: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  price_per_night: number;
  cleaning_fee: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  photos: string[];
  amenity_ids: number[];
}
