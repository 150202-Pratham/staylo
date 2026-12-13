"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ExternalLink,
  Heart,
  KeyRound,
  Laptop,
  MapPin,
  MessageSquare,
  Share,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import {
  addToWishlist,
  fetchListingDetail,
  fetchListingReviews,
  fetchUnavailableDates,
  removeFromWishlist,
} from "@/lib/api";
import { formatCurrency, formatDateRange, formatMonthYear } from "@/lib/format";
import type { ListingDetail, ReviewsResponse } from "@/lib/types";
import { AmenityIcon } from "./AmenityIcon";
import { useApp } from "./AppProvider";
import { AvailabilityCalendar } from "./AvailabilityCalendar";
import { BookingCard } from "./BookingCard";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

export function ListingDetailClient({ listingId }: { listingId: number }) {
  const searchParams = useSearchParams();
  const { currentUser, showToast, openComingSoon } = useApp();
  const userId = currentUser?.id ?? null;

  const initialIn = searchParams.get("check_in") || "";
  const initialOut = searchParams.get("check_out") || "";
  const initialGuests = Number(searchParams.get("guests")) || 1;

  const [checkIn, setCheckIn] = useState(initialIn);
  const [checkOut, setCheckOut] = useState(initialOut);
  const [guests, setGuests] = useState(Math.max(1, initialGuests));

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [reviews, setReviews] = useState<ReviewsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState("");

  const [photosOpen, setPhotosOpen] = useState(false);
  const [amenitiesOpen, setAmenitiesOpen] = useState(false);
  const [mobileBookingOpen, setMobileBookingOpen] = useState(false);

  const requestKey = `${listingId}|u=${userId ?? "anon"}`;

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchListingDetail(listingId, userId),
      fetchUnavailableDates(listingId),
      fetchListingReviews(listingId),
    ])
      .then(([detail, unavail, revs]) => {
        if (!active) return;
        setListing(detail);
        setUnavailableDates(unavail.unavailable_dates);
        setReviews(revs);
        setGuests((g) => Math.min(Math.max(1, g), detail.max_guests));
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (!active) return;
        setListing(null);
        setError(err instanceof Error ? err.message : "Failed to load stay");
        setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [listingId, userId, requestKey]);

  const loading = loadedKey !== requestKey;

  const handleToggleWishlist = async () => {
    if (!listing) return;
    if (!currentUser) {
      showToast("Select a user from the top-right menu to save stays", "info");
      return;
    }
    const nextWish = !listing.is_wishlisted;
    setListing({ ...listing, is_wishlisted: nextWish });
    try {
      if (nextWish) {
        await addToWishlist(listing.id, currentUser.id);
        showToast("Saved to wishlist", "success");
      } else {
        await removeFromWishlist(listing.id, currentUser.id);
        showToast("Removed from wishlist", "info");
      }
    } catch (err) {
      setListing({ ...listing, is_wishlisted: !nextWish });
      showToast(
        err instanceof Error ? err.message : "Could not update wishlist",
        "error"
      );
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Listing link copied to clipboard", "success");
    } catch {
      showToast("Share URL ready in your address bar", "info");
    }
  };

  const mapEmbedUrl = useMemo(() => {
    if (!listing) return "";
    const delta = 0.025;
    const bbox = [
      listing.lng - delta,
      listing.lat - delta,
      listing.lng + delta,
      listing.lat + delta,
    ].join("%2C");
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${listing.lat}%2C${listing.lng}`;
  }, [listing]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 md:px-10 pt-6 pb-24 md:pb-12">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-8 w-2/3 rounded bg-[#ebebeb]" />
            <div className="h-[380px] w-full rounded-2xl bg-[#ebebeb]" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 space-y-4">
                <div className="h-6 w-1/2 rounded bg-[#ebebeb]" />
                <div className="h-24 w-full rounded bg-[#f2f2f2]" />
              </div>
              <div className="lg:col-span-5 h-80 rounded-2xl bg-[#ebebeb]" />
            </div>
          </div>
        ) : error || !listing ? (
          <div className="my-20 max-w-md mx-auto text-center rounded-2xl border border-[#dddddd] p-8 space-y-4">
            <h1 className="text-xl font-bold text-[#222222]">Stay not found</h1>
            <p className="text-sm text-[#717171]">
              {error || "This listing may have been removed."}
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Back to Explore
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Back link on mobile */}
            <div className="flex items-center justify-between md:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#222222]"
              >
                <ChevronLeft className="w-4 h-4" />
                Explore
              </Link>
            </div>

            {/* Title Header */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-[28px] font-bold text-[#222222] tracking-tight">
                {listing.title}
              </h1>
              <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#222222] font-medium">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Star className="w-4 h-4 fill-[#222222]" />
                    {listing.rating !== null ? listing.rating.toFixed(2) : "New"}
                  </span>
                  {listing.review_count > 0 && (
                    <>
                      <span className="hidden sm:inline">·</span>
                      <a href="#reviews" className="underline font-semibold">
                        {listing.review_count}{" "}
                        {listing.review_count === 1 ? "review" : "reviews"}
                      </a>
                    </>
                  )}
                  {listing.host.is_superhost && (
                    <>
                      <span className="hidden sm:inline">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#ff385c]" />
                        Superhost
                      </span>
                    </>
                  )}
                  <span className="hidden sm:inline">·</span>
                  <a href="#location" className="w-full sm:w-auto underline font-semibold">
                    {listing.city}, {listing.country}
                  </a>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold underline hover:bg-[#f7f7f7] cursor-pointer"
                  >
                    <Share className="w-4 h-4" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold underline hover:bg-[#f7f7f7] cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        listing.is_wishlisted
                          ? "fill-[#ff385c] text-[#ff385c]"
                          : "text-[#222222]"
                      }`}
                    />
                    {listing.is_wishlisted ? "Saved" : "Save"}
                  </button>
                </div>
              </div>
            </div>

            {/* 5-Photo Mosaic */}
            <div className="relative">
              <div className="hidden md:grid grid-cols-4 grid-rows-2 gap-2 h-[420px] rounded-2xl overflow-hidden bg-[#f7f7f7]">
                {listing.photos.slice(0, 5).map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setPhotosOpen(true)}
                    className={`relative overflow-hidden group cursor-pointer ${
                      idx === 0 ? "col-span-2 row-span-2" : ""
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={`${listing.title} photo ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition" />
                  </button>
                ))}
              </div>

              {/* Mobile Hero Photo */}
              <div className="md:hidden relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#f7f7f7]">
                {listing.photos[0] && (
                  <img
                    src={listing.photos[0].url}
                    alt={listing.title}
                    onClick={() => setPhotosOpen(true)}
                    className="w-full h-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setPhotosOpen(true)}
                  className="absolute bottom-3 right-3 rounded-lg bg-black/75 px-3 py-1 text-xs font-semibold text-white"
                >
                  1 / {listing.photos.length} photos
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPhotosOpen(true)}
                className="hidden md:inline-flex items-center gap-2 absolute bottom-4 right-4 rounded-lg bg-white border border-[#222222] px-4 py-1.5 text-xs font-semibold text-[#222222] shadow-sm hover:bg-[#f7f7f7] cursor-pointer"
              >
                Show all {listing.photos.length} photos
              </button>
            </div>

            {/* Main 2-Column Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-8">
                {/* Summary + Host */}
                <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#ebebeb]">
                  <div>
                    <h2 className="text-xl font-semibold text-[#222222]">
                      {listing.property_type} in {listing.city}, {listing.country}
                    </h2>
                    <p className="text-sm text-[#717171] mt-1">
                      {listing.max_guests} guests · {listing.bedrooms}{" "}
                      {listing.bedrooms === 1 ? "bedroom" : "bedrooms"} · {listing.beds}{" "}
                      {listing.beds === 1 ? "bed" : "beds"} · {listing.baths}{" "}
                      {listing.baths === 1 ? "bath" : "baths"}
                    </p>
                  </div>
                  <img
                    src={listing.host.avatar_url}
                    alt={listing.host.name}
                    className="w-12 h-12 rounded-full object-cover border border-[#ebebeb] shrink-0"
                  />
                </div>

                {/* Host & Highlights */}
                <div className="space-y-5 pb-6 border-b border-[#ebebeb]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={listing.host.avatar_url}
                        alt={listing.host.name}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <div>
                        <div className="font-semibold text-[#222222]">
                          Hosted by {listing.host.name}
                        </div>
                        <div className="text-xs text-[#717171]">
                          {listing.host.is_superhost ? "Superhost · " : ""}
                          Joined {formatMonthYear(listing.host.joined_at)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openComingSoon(
                          `Message ${listing.host.name}`,
                          "Direct host-guest messaging is coming soon. You can proceed straight to booking your dates."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#dddddd] px-3.5 py-2 text-xs font-semibold text-[#222222] hover:border-[#222222] cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message host
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="flex items-start gap-3">
                      <KeyRound className="w-5 h-5 text-[#222222] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">Self check-in</div>
                        <div className="text-xs text-[#717171]">
                          Seamless arrival with smart keypad instructions.
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Laptop className="w-5 h-5 text-[#222222] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">Remote-work ready</div>
                        <div className="text-xs text-[#717171]">
                          High-speed fiber internet verified for video calls.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="pb-6 border-b border-[#ebebeb] space-y-3">
                  <h2 className="text-lg font-semibold text-[#222222]">About this space</h2>
                  <p className="text-[15px] leading-relaxed text-[#222222] whitespace-pre-line">
                    {listing.description}
                  </p>
                </div>

                {/* Amenities */}
                <div className="pb-6 border-b border-[#ebebeb] space-y-4">
                  <h2 className="text-lg font-semibold text-[#222222]">
                    What this place offers
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {listing.amenities.slice(0, 8).map((amenity) => (
                      <div key={amenity.id} className="flex items-center gap-3.5 text-sm">
                        <AmenityIcon name={amenity.icon} className="w-5 h-5 text-[#222222]" />
                        <span>{amenity.name}</span>
                      </div>
                    ))}
                  </div>
                  {listing.amenities.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setAmenitiesOpen(true)}
                      className="rounded-xl border border-[#222222] px-5 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition cursor-pointer"
                    >
                      Show all {listing.amenities.length} amenities
                    </button>
                  )}
                </div>

                {/* 2-Month Availability Calendar */}
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#222222]">
                      Availability calendar
                    </h2>
                    <p className="text-sm text-[#717171]">
                      {checkIn && checkOut
                        ? `${formatDateRange(checkIn, checkOut)} selected`
                        : "Add your travel dates for exact pricing"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#ebebeb] p-5">
                    <AvailabilityCalendar
                      unavailableDates={unavailableDates}
                      checkIn={checkIn}
                      checkOut={checkOut}
                      onChangeDates={(nextIn, nextOut) => {
                        setCheckIn(nextIn);
                        setCheckOut(nextOut);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Right Column Sticky Booking Card */}
              <div className="hidden lg:block lg:col-span-5">
                <div className="sticky top-28">
                  <BookingCard
                    listing={listing}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    guests={guests}
                    onChangeDates={(nextIn, nextOut) => {
                      setCheckIn(nextIn);
                      setCheckOut(nextOut);
                    }}
                    onChangeGuests={setGuests}
                  />
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <section id="reviews" className="pt-8 border-t border-[#ebebeb] space-y-6">
              <div className="flex items-center gap-2 text-xl font-bold text-[#222222]">
                <Star className="w-5 h-5 fill-[#222222]" />
                <span>
                  {reviews?.average_rating !== null && reviews?.average_rating !== undefined
                    ? `${reviews.average_rating.toFixed(2)} · `
                    : "New · "}
                  {reviews?.total ?? 0} {reviews?.total === 1 ? "review" : "reviews"}
                </span>
              </div>

              {!reviews || reviews.items.length === 0 ? (
                <p className="text-sm text-[#717171]">
                  No reviews yet. Be the first guest to experience this stay!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {reviews.items.map((rev) => (
                    <div key={rev.id} className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={rev.author.avatar_url}
                          alt={rev.author.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div>
                          <div className="font-semibold text-sm text-[#222222]">
                            {rev.author.name}
                          </div>
                          <div className="text-xs text-[#717171]">
                            {formatMonthYear(rev.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < rev.rating
                                ? "fill-[#222222] text-[#222222]"
                                : "text-[#dddddd]"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-[#222222] leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Map Location Section */}
            <section id="location" className="pt-8 border-t border-[#ebebeb] space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#222222]">
                    Where you&apos;ll be
                  </h2>
                  <p className="text-sm text-[#717171] flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-4 h-4 text-[#ff385c]" />
                    {listing.city}, {listing.country} ({listing.lat.toFixed(3)},{" "}
                    {listing.lng.toFixed(3)})
                  </p>
                </div>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=14/${listing.lat}/${listing.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold underline text-[#222222]"
                >
                  Open map
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="h-[340px] w-full rounded-2xl overflow-hidden border border-[#dddddd] bg-[#f7f7f7]">
                <iframe
                  title={`Map of ${listing.city}`}
                  src={mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Reserve Bar */}
      {listing && (
        <div className="lg:hidden fixed bottom-14 inset-x-0 z-30 bg-white border-t border-[#ebebeb] px-4 py-3 flex items-center justify-between gap-4">
          <div>
            <div className="text-base font-bold text-[#222222]">
              {formatCurrency(listing.price_per_night)}{" "}
              <span className="text-xs font-normal text-[#717171]">night</span>
            </div>
            <div className="text-xs text-[#717171] underline">
              {checkIn && checkOut ? formatDateRange(checkIn, checkOut) : "Pick dates"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileBookingOpen(true)}
            className="rounded-xl bg-gradient-to-r from-[#e61e4d] via-[#e31c5f] to-[#d70466] px-6 py-3 text-sm font-semibold text-white shadow-sm"
          >
            Reserve
          </button>
        </div>
      )}

      {/* Mobile Booking Sheet */}
      {listing && mobileBookingOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 flex items-end"
          onClick={() => setMobileBookingOpen(false)}
        >
          <div
            className="w-full max-h-[90vh] overflow-y-auto rounded-t-3xl bg-white p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-base">Book your stay</span>
              <button
                type="button"
                onClick={() => setMobileBookingOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <BookingCard
              listing={listing}
              checkIn={checkIn}
              checkOut={checkOut}
              guests={guests}
              onChangeDates={(nextIn, nextOut) => {
                setCheckIn(nextIn);
                setCheckOut(nextOut);
              }}
              onChangeGuests={setGuests}
            />
          </div>
        </div>
      )}

      {/* Show All Photos Modal */}
      {listing && photosOpen && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#ebebeb] px-6 py-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPhotosOpen(false)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] px-3 py-1.5 rounded-lg cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to listing
            </button>
            <span className="text-sm font-semibold text-[#222222]">
              All {listing.photos.length} photos
            </span>
            <span className="w-20" />
          </div>
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            {listing.photos.map((photo, idx) => (
              <div key={photo.id} className="overflow-hidden rounded-2xl bg-[#f7f7f7]">
                <img
                  src={photo.url}
                  alt={`${listing.title} ${idx + 1}`}
                  className="w-full max-h-[620px] object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Amenities Modal */}
      {listing && amenitiesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setAmenitiesOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebebeb]">
              <h3 className="font-bold text-base">What this place offers</h3>
              <button
                type="button"
                onClick={() => setAmenitiesOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-4 divide-y divide-[#ebebeb]">
              {listing.amenities.map((amenity) => (
                <div key={amenity.id} className="py-3.5 flex items-center gap-4 text-sm">
                  <AmenityIcon name={amenity.icon} className="w-5 h-5 text-[#222222]" />
                  <span>{amenity.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
