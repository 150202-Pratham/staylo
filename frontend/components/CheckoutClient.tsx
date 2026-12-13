"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { createBooking, fetchListingDetail, requestQuote } from "@/lib/api";
import { formatCurrency, formatDateRange } from "@/lib/format";
import type { ListingDetail, QuoteResponse } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

export function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, showToast, openComingSoon } = useApp();

  const listingId = Number(searchParams.get("listing_id") || "0");
  const checkIn = searchParams.get("check_in") || "";
  const checkOut = searchParams.get("check_out") || "";
  const guests = Math.max(1, Number(searchParams.get("guests") || "1"));

  const requestKey = `${listingId}|${checkIn}|${checkOut}|${guests}`;

  const [state, setState] = useState<{
    key: string;
    listing: ListingDetail | null;
    quote: QuoteResponse | null;
    error: string | null;
  }>({ key: "", listing: null, quote: null, error: null });

  const [cardName, setCardName] = useState("Sofia Chen");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("08 / 29");
  const [cardCvc, setCardCvc] = useState("424");
  const [zipCode, setZipCode] = useState("94107");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId || !checkIn || !checkOut) return;
    let active = true;
    Promise.all([
      fetchListingDetail(listingId, currentUser?.id),
      requestQuote({
        listing_id: listingId,
        check_in: checkIn,
        check_out: checkOut,
        guests,
      }),
    ])
      .then(([listing, quote]) => {
        if (!active) return;
        setState({ key: requestKey, listing, quote, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: requestKey,
          listing: null,
          quote: null,
          error: err instanceof Error ? err.message : "Could not load booking details",
        });
      });
    return () => {
      active = false;
    };
  }, [listingId, checkIn, checkOut, guests, requestKey, currentUser?.id]);

  const missingParams = !listingId || !checkIn || !checkOut;
  const loading = !missingParams && state.key !== requestKey;
  const listing = state.key === requestKey ? state.listing : null;
  const quote = state.key === requestKey ? state.quote : null;
  const loadError = state.key === requestKey ? state.error : null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast("Please select a user account in the top menu first", "error");
      return;
    }
    if (!cardName.trim() || cardNumber.replace(/\s+/g, "").length < 12) {
      setSubmitError("Please enter valid demo card details");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const booking = await createBooking(
        {
          listing_id: listingId,
          check_in: checkIn,
          check_out: checkOut,
          guests,
        },
        currentUser.id
      );
      showToast("Reservation confirmed!", "success");
      router.push(`/bookings/${booking.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Booking failed";
      setSubmitError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 md:px-10 py-8 pb-24 md:pb-12">
        <div className="mb-8 flex items-center gap-3">
          <Link
            href={listingId ? `/listings/${listingId}` : "/"}
            className="p-2 -ml-2 rounded-full hover:bg-[#f7f7f7]"
            aria-label="Back to listing"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#222222]">
            Confirm and pay
          </h1>
        </div>

        {missingParams ? (
          <div className="rounded-2xl border border-[#dddddd] p-8 text-center space-y-4">
            <h2 className="text-lg font-semibold">Missing booking dates</h2>
            <p className="text-sm text-[#717171]">
              Please choose a stay and dates first before checking out.
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse stays
            </Link>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
            <div className="lg:col-span-7 space-y-4">
              <div className="h-32 rounded-2xl bg-[#ebebeb]" />
              <div className="h-64 rounded-2xl bg-[#ebebeb]" />
            </div>
            <div className="lg:col-span-5 h-80 rounded-2xl bg-[#ebebeb]" />
          </div>
        ) : loadError || !listing || !quote ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-4">
            <h2 className="text-lg font-semibold text-rose-800">
              Selected dates are unavailable
            </h2>
            <p className="text-sm text-rose-700">{loadError}</p>
            <Link
              href={`/listings/${listingId}`}
              className="inline-block rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Pick different dates
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Form */}
            <form onSubmit={handleConfirm} className="lg:col-span-7 space-y-8">
              {/* Your trip */}
              <section className="pb-6 border-b border-[#ebebeb] space-y-4">
                <h2 className="text-xl font-semibold text-[#222222]">Your trip</h2>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm">Dates</div>
                    <div className="text-sm text-[#717171]">
                      {formatDateRange(checkIn, checkOut)} ({quote.nights}{" "}
                      {quote.nights === 1 ? "night" : "nights"})
                    </div>
                  </div>
                  <Link
                    href={`/listings/${listing.id}?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`}
                    className="text-sm font-semibold underline"
                  >
                    Edit
                  </Link>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm">Guests</div>
                    <div className="text-sm text-[#717171]">
                      {guests} {guests === 1 ? "guest" : "guests"}
                    </div>
                  </div>
                  <Link
                    href={`/listings/${listing.id}?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}`}
                    className="text-sm font-semibold underline"
                  >
                    Edit
                  </Link>
                </div>
              </section>

              {/* Mocked Payment Section */}
              <section className="pb-6 border-b border-[#ebebeb] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <h2 className="text-xl font-semibold text-[#222222]">
                    Pay with (Mocked Card)
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      openComingSoon(
                        "Real Payment Processing",
                        "This demo uses a simulated card form. No real charge occurs. Real Stripe payments are coming soon."
                      )
                    }
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#fff0f3] px-3 py-1 text-xs font-semibold text-[#ff385c] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Demo mode
                  </button>
                </div>

                <div className="rounded-xl border border-[#b0b0b0] overflow-hidden divide-y divide-[#b0b0b0]">
                  <label className="block px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold text-[#717171]">
                      Cardholder name
                    </span>
                    <input
                      type="text"
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full text-sm font-medium text-[#222222] focus:outline-none"
                    />
                  </label>
                  <label className="block px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold text-[#717171]">
                      Card number
                    </span>
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#717171]" />
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full min-w-0 text-sm font-medium text-[#222222] focus:outline-none"
                      />
                    </div>
                  </label>
                  <div className="grid grid-cols-3 divide-x divide-[#b0b0b0]">
                    <label className="block min-w-0 px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-[#717171]">
                        Expiration
                      </span>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full min-w-0 text-sm font-medium text-[#222222] focus:outline-none"
                      />
                    </label>
                    <label className="block min-w-0 px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-[#717171]">
                        CVC
                      </span>
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-full min-w-0 text-sm font-medium text-[#222222] focus:outline-none"
                      />
                    </label>
                    <label className="block min-w-0 px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-[#717171]">
                        ZIP code
                      </span>
                      <input
                        type="text"
                        required
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                        className="w-full min-w-0 text-sm font-medium text-[#222222] focus:outline-none"
                      />
                    </label>
                  </div>
                </div>

                <p className="flex items-start gap-2 text-xs text-[#717171]">
                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Simulated payment — booking as{" "}
                    <strong className="text-[#222222]">
                      {currentUser ? currentUser.name : "No user selected"}
                    </strong>
                    . Server recalculates and locks all dates atomically.
                  </span>
                </p>
              </section>

              {/* Cancellation policy */}
              <section className="space-y-2 text-sm">
                <h2 className="text-lg font-semibold text-[#222222]">
                  Cancellation policy
                </h2>
                <p className="text-[#717171]">
                  Free cancellation anytime before check-in from your Trips page. Cancelling immediately releases those nights for other guests.
                </p>
              </section>

              {submitError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">{submitError}</div>
                    <Link
                      href={`/listings/${listing.id}`}
                      className="text-xs font-semibold underline"
                    >
                      Return to listing calendar
                    </Link>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-[#e61e4d] via-[#e31c5f] to-[#d70466] px-8 py-4 text-base font-semibold text-white shadow-md hover:brightness-105 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting
                  ? "Confirming reservation..."
                  : `Confirm and pay · ${formatCurrency(quote.total)}`}
              </button>
            </form>

            {/* Right Summary Card */}
            <aside className="lg:col-span-5">
              <div className="lg:sticky lg:top-28 rounded-2xl border border-[#dddddd] p-5 sm:p-6 space-y-5 bg-white shadow-sm">
                <div className="flex gap-4 pb-5 border-b border-[#ebebeb]">
                  {listing.photos[0] && (
                    <img
                      src={listing.photos[0].url}
                      alt={listing.title}
                      className="w-24 h-24 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[#717171]">{listing.property_type}</div>
                    <div className="font-semibold text-sm text-[#222222] line-clamp-2">
                      {listing.title}
                    </div>
                    <div className="text-xs text-[#717171]">
                      {listing.city}, {listing.country}
                    </div>
                    <div className="flex items-center gap-1 text-xs font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#222222]" />
                      <span>
                        {listing.rating !== null ? listing.rating.toFixed(2) : "New"}
                      </span>
                      <span className="text-[#717171] font-normal">
                        ({listing.review_count} reviews)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <h3 className="text-lg font-semibold text-[#222222]">Price details</h3>
                  <div className="flex justify-between">
                    <span>
                      {formatCurrency(quote.nightly_price)} × {quote.nights}{" "}
                      {quote.nights === 1 ? "night" : "nights"}
                    </span>
                    <span className="tabular-nums">
                      {formatCurrency(quote.accommodation_subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cleaning fee</span>
                    <span className="tabular-nums">
                      {formatCurrency(quote.cleaning_fee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Staylo service fee</span>
                    <span className="tabular-nums">
                      {formatCurrency(quote.service_fee)}
                    </span>
                  </div>
                  <hr className="border-[#ebebeb]" />
                  <div className="flex justify-between font-bold text-base">
                    <span>Total (USD)</span>
                    <span className="tabular-nums">{formatCurrency(quote.total)}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#f7f7f7] p-3.5 flex items-start gap-2.5 text-xs text-[#717171]">
                  <ShieldCheck className="w-4 h-4 text-[#ff385c] shrink-0 mt-0.5" />
                  <span>
                    Double-booking protection enabled: nights are locked atomically in SQLite on confirmation.
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
