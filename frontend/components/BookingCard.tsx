"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, Star } from "lucide-react";
import { requestQuote } from "@/lib/api";
import { addDaysIso, formatCurrency, todayIso } from "@/lib/format";
import type { ListingDetail, QuoteResponse } from "@/lib/types";

interface BookingCardProps {
  listing: ListingDetail;
  checkIn: string;
  checkOut: string;
  guests: number;
  onChangeDates: (nextCheckIn: string, nextCheckOut: string) => void;
  onChangeGuests: (nextGuests: number) => void;
}

export function BookingCard({
  listing,
  checkIn,
  checkOut,
  guests,
  onChangeDates,
  onChangeGuests,
}: BookingCardProps) {
  const router = useRouter();
  const today = todayIso();

  const validRange = Boolean(checkIn && checkOut && checkOut > checkIn && checkIn >= today);
  const quoteKey = validRange
    ? `${listing.id}|${checkIn}|${checkOut}|${guests}`
    : "";

  const [quoteState, setQuoteState] = useState<{
    key: string;
    quote: QuoteResponse | null;
    error: string | null;
  }>({ key: "", quote: null, error: null });

  useEffect(() => {
    if (!quoteKey) return;
    let active = true;
    requestQuote({
      listing_id: listing.id,
      check_in: checkIn,
      check_out: checkOut,
      guests,
    })
      .then((q) => {
        if (!active) return;
        setQuoteState({ key: quoteKey, quote: q, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setQuoteState({
          key: quoteKey,
          quote: null,
          error: err instanceof Error ? err.message : "Dates unavailable",
        });
      });
    return () => {
      active = false;
    };
  }, [quoteKey, listing.id, checkIn, checkOut, guests]);

  const quoteLoading = Boolean(quoteKey) && quoteState.key !== quoteKey;
  const quote = quoteKey && quoteState.key === quoteKey ? quoteState.quote : null;
  const quoteError = quoteKey && quoteState.key === quoteKey ? quoteState.error : null;

  const handleReserve = () => {
    if (!validRange || quoteError || !quote) return;
    const qs = new URLSearchParams({
      listing_id: String(listing.id),
      check_in: checkIn,
      check_out: checkOut,
      guests: String(guests),
    });
    router.push(`/book?${qs.toString()}`);
  };

  return (
    <div className="rounded-2xl border border-[#dddddd] bg-white p-6 shadow-[0_6px_16px_rgba(0,0,0,0.12)] space-y-5">
      {/* Header */}
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <span className="text-2xl font-bold text-[#222222] tabular-nums">
            {formatCurrency(listing.price_per_night)}
          </span>{" "}
          <span className="text-sm text-[#717171]">night</span>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
          <span className="font-semibold">
            {listing.rating !== null ? listing.rating.toFixed(2) : "New"}
          </span>
          {listing.review_count > 0 && (
            <>
              <span className="text-[#717171]">·</span>
              <a href="#reviews" className="text-[#717171] underline">
                {listing.review_count}{" "}
                {listing.review_count === 1 ? "review" : "reviews"}
              </a>
            </>
          )}
        </div>
      </div>

      {/* Inputs Box */}
      <div className="rounded-xl border border-[#b0b0b0] overflow-hidden divide-y divide-[#b0b0b0]">
        <div className="grid grid-cols-2 divide-x divide-[#b0b0b0]">
          <label className="block px-3 py-2.5 cursor-pointer hover:bg-[#fafafa]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222]">
              Check-in
            </span>
            <input
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                const nextOut =
                  nextIn && (!checkOut || checkOut <= nextIn)
                    ? addDaysIso(nextIn, 3)
                    : checkOut;
                onChangeDates(nextIn, nextOut);
              }}
              className="mt-0.5 w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none"
            />
          </label>
          <label className="block px-3 py-2.5 cursor-pointer hover:bg-[#fafafa]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222]">
              Checkout
            </span>
            <input
              type="date"
              min={checkIn ? addDaysIso(checkIn, 1) : addDaysIso(today, 1)}
              value={checkOut}
              onChange={(e) => onChangeDates(checkIn, e.target.value)}
              className="mt-0.5 w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none"
            />
          </label>
        </div>
        <label className="block px-3 py-2.5 cursor-pointer hover:bg-[#fafafa]">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222]">
            Guests
          </span>
          <select
            value={guests}
            onChange={(e) => onChangeGuests(Number(e.target.value))}
            className="mt-0.5 w-full text-sm font-medium text-[#222222] bg-transparent focus:outline-none"
          >
            {Array.from({ length: listing.max_guests }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "guest" : "guests"}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Inline error */}
      {quoteError && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{quoteError}</span>
        </div>
      )}

      {/* Reserve CTA */}
      <button
        type="button"
        disabled={!validRange || quoteLoading || Boolean(quoteError) || !quote}
        onClick={handleReserve}
        className="w-full rounded-xl bg-gradient-to-r from-[#e61e4d] via-[#e31c5f] to-[#d70466] py-3.5 text-base font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
      >
        {quoteLoading ? "Checking availability..." : validRange ? "Reserve" : "Select dates"}
      </button>

      <p className="text-center text-xs text-[#717171]">
        You won&apos;t be charged yet
      </p>

      {/* Price breakdown */}
      {quote && (
        <div className="space-y-3 pt-2 text-sm text-[#222222]">
          <div className="flex justify-between">
            <span className="underline">
              {formatCurrency(quote.nightly_price)} × {quote.nights}{" "}
              {quote.nights === 1 ? "night" : "nights"}
            </span>
            <span className="tabular-nums">
              {formatCurrency(quote.accommodation_subtotal)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="underline">Cleaning fee</span>
            <span className="tabular-nums">{formatCurrency(quote.cleaning_fee)}</span>
          </div>
          <div className="flex justify-between">
            <span className="underline">Staylo service fee</span>
            <span className="tabular-nums">{formatCurrency(quote.service_fee)}</span>
          </div>
          <hr className="border-[#ebebeb]" />
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(quote.total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
