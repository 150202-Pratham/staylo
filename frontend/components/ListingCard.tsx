"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Star } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { ListingSummary } from "@/lib/types";

interface ListingCardProps {
  listing: ListingSummary;
  onToggleWishlist?: (listingId: number, currentlyWishlisted: boolean) => void;
  queryString?: string;
}

export function ListingCard({
  listing,
  onToggleWishlist,
  queryString = "",
}: ListingCardProps) {
  const photos = listing.photos.length > 0 ? listing.photos : [];
  const [photoIdx, setPhotoIdx] = useState(0);

  const detailHref = queryString
    ? `/listings/${listing.id}?${queryString}`
    : `/listings/${listing.id}`;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIdx((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIdx((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const handleHeart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist?.(listing.id, listing.is_wishlisted);
  };

  const showGuestFavorite =
    listing.host.is_superhost && listing.rating !== null && listing.rating >= 4.8;

  return (
    <Link href={detailHref} className="group block">
      <div className="relative aspect-[20/19] w-full overflow-hidden rounded-xl bg-[#f7f7f7]">
        {photos[photoIdx] ? (
          <img
            src={photos[photoIdx].url}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-xs text-[#717171]">
            No photo
          </div>
        )}

        {/* Guest favorite / Superhost pill */}
        {showGuestFavorite && (
          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#222222] shadow-sm">
            Guest favorite
          </span>
        )}

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleHeart}
          aria-label={listing.is_wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className="absolute top-3 right-3 p-1.5 rounded-full hover:scale-110 transition cursor-pointer"
        >
          <Heart
            className={`w-6 h-6 drop-shadow ${
              listing.is_wishlisted
                ? "fill-[#ff385c] text-[#ff385c]"
                : "fill-black/45 text-white"
            }`}
            strokeWidth={1.85}
          />
        </button>

        {/* Carousel arrows */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="opacity-0 group-hover:opacity-100 absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-[#222222] transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="opacity-0 group-hover:opacity-100 absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-[#222222] transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Dots */}
            <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
              {photos.slice(0, 5).map((p, idx) => (
                <span
                  key={p.id}
                  className={`rounded-full transition-all ${
                    idx === photoIdx
                      ? "w-2 h-2 bg-white shadow"
                      : "w-1.5 h-1.5 bg-white/65"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Metadata */}
      <div className="mt-3 space-y-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#222222] truncate">
            {listing.city}, {listing.country}
          </h3>
          <span className="inline-flex items-center gap-1 text-sm text-[#222222] shrink-0">
            {listing.rating !== null && (
              <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
            )}
            <span>
              {listing.rating !== null ? listing.rating.toFixed(2) : "New"}
            </span>
          </span>
        </div>

        <p className="text-sm text-[#717171] truncate">{listing.title}</p>
        <p className="text-sm text-[#717171] truncate">
          {listing.property_type} · {listing.bedrooms}{" "}
          {listing.bedrooms === 1 ? "bed" : "beds"} · {listing.max_guests} guests
        </p>
        <p className="pt-1 text-[15px] text-[#222222]">
          <span className="font-semibold tabular-nums">
            {formatCurrency(listing.price_per_night)}
          </span>{" "}
          <span className="text-[#717171]">night</span>
        </p>
      </div>
    </Link>
  );
}
