from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    avatar_url: str
    is_host: bool
    is_superhost: bool
    joined_at: datetime


class HostSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    avatar_url: str
    is_superhost: bool
    joined_at: datetime


class AmenityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    icon: str


class ListingPhotoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    position: int


class ListingSummaryOut(BaseModel):
    id: int
    host_id: int
    title: str
    property_type: str
    category: str
    city: str
    country: str
    lat: float
    lng: float
    price_per_night: int
    cleaning_fee: int
    max_guests: int
    bedrooms: int
    beds: int
    baths: float
    photos: list[ListingPhotoOut]
    rating: float | None = None
    review_count: int = 0
    is_wishlisted: bool = False
    host: HostSummaryOut


class ListingDetailOut(ListingSummaryOut):
    description: str
    amenities: list[AmenityOut]
    created_at: datetime


class PaginatedListingsOut(BaseModel):
    items: list[ListingSummaryOut]
    total: int
    page: int
    limit: int
    total_pages: int
    has_more: bool


class UnavailableDatesOut(BaseModel):
    listing_id: int
    unavailable_dates: list[date]


class ReviewAuthorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    avatar_url: str


class ReviewOut(BaseModel):
    id: int
    listing_id: int
    author_id: int
    booking_id: int | None
    rating: int
    comment: str
    created_at: datetime
    author: ReviewAuthorOut


class ReviewsListOut(BaseModel):
    listing_id: int
    average_rating: float | None
    total: int
    items: list[ReviewOut]


class ReviewCreateIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=2000)
    booking_id: int | None = None


class QuoteRequestIn(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int = Field(ge=1)


class QuoteOut(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int
    nights: int
    nightly_price: int
    accommodation_subtotal: int
    cleaning_fee: int
    service_fee: int
    total: int


class BookingCreateIn(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int = Field(ge=1)


class BookingListingSnippetOut(BaseModel):
    id: int
    title: str
    city: str
    country: str
    property_type: str
    cover_photo: str | None = None


class BookingOut(BaseModel):
    id: int
    listing_id: int
    guest_id: int
    check_in: date
    check_out: date
    guests: int
    nights: int
    nightly_price: int
    cleaning_fee: int
    service_fee: int
    total: int
    status: str
    created_at: datetime
    listing: BookingListingSnippetOut
    guest: ReviewAuthorOut | None = None


class ListingCreateIn(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=20, max_length=5000)
    property_type: str = Field(min_length=2, max_length=80)
    category: str = Field(min_length=2, max_length=80)
    city: str = Field(min_length=2, max_length=120)
    country: str = Field(min_length=2, max_length=120)
    lat: float = Field(default=0.0, ge=-90.0, le=90.0)
    lng: float = Field(default=0.0, ge=-180.0, le=180.0)
    price_per_night: int = Field(gt=0, le=50000)
    cleaning_fee: int = Field(default=0, ge=0, le=5000)
    max_guests: int = Field(ge=1, le=30)
    bedrooms: int = Field(ge=0, le=20)
    beds: int = Field(ge=1, le=30)
    baths: float = Field(ge=0.5, le=20.0)
    photos: list[str] = Field(min_length=1, max_length=20)
    amenity_ids: list[int] = Field(default_factory=list)


class ListingUpdateIn(BaseModel):
    title: str | None = Field(default=None, min_length=5, max_length=200)
    description: str | None = Field(default=None, min_length=20, max_length=5000)
    property_type: str | None = Field(default=None, min_length=2, max_length=80)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    city: str | None = Field(default=None, min_length=2, max_length=120)
    country: str | None = Field(default=None, min_length=2, max_length=120)
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    price_per_night: int | None = Field(default=None, gt=0, le=50000)
    cleaning_fee: int | None = Field(default=None, ge=0, le=5000)
    max_guests: int | None = Field(default=None, ge=1, le=30)
    bedrooms: int | None = Field(default=None, ge=0, le=20)
    beds: int | None = Field(default=None, ge=1, le=30)
    baths: float | None = Field(default=None, ge=0.5, le=20.0)
    photos: list[str] | None = Field(default=None, min_length=1, max_length=20)
    amenity_ids: list[int] | None = None
