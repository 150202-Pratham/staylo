"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarCheck2, CheckCircle2, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDateRange } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

export function BookingConfirmationClient({ bookingId }: { bookingId: number }) {
  const { currentUser } = useApp();
  const userId = currentUser?.id ?? null;
  const requestKey = `${bookingId}|${userId ?? "anon"}`;

  const [state, setState] = useState<{
    key: string;
    booking: Booking | null;
    error: string | null;
  }>({ key: "", booking: null, error: null });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    apiFetch<Booking>(`/api/bookings/${bookingId}`, { userId })
      .then((booking) => {
        if (!active) return;
        setState({ key: requestKey, booking, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: requestKey,
          booking: null,
          error: err instanceof Error ? err.message : "Could not load confirmation",
        });
      });
    return () => {
      active = false;
    };
  }, [bookingId, userId, requestKey]);

  const loading = Boolean(userId) && state.key !== requestKey;
  const booking = state.key === requestKey ? state.booking : null;
  const error = state.key === requestKey ? state.error : null;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 pb-24">
        {loading ? (
          <div className="h-72 rounded-2xl bg-[#f7f7f7] animate-pulse" />
        ) : error || !booking ? (
          <div className="rounded-2xl border border-[#dddddd] p-8 text-center space-y-4">
            <h1 className="text-xl font-bold">Reservation details unavailable</h1>
            <p className="text-sm text-[#717171]">
              {error || "Switch to the guest who created this reservation to view it."}
            </p>
            <Link
              href="/trips"
              className="inline-block rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Go to My Trips
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#dddddd] bg-white shadow-sm overflow-hidden">
            <div className="bg-emerald-50 border-b border-emerald-100 px-5 sm:px-8 py-6 flex items-center gap-3 sm:gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Confirmation #{booking.id}
                </div>
                <h1 className="text-2xl font-bold text-[#222222]">
                  Your reservation is confirmed!
                </h1>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row gap-5 pb-6 border-b border-[#ebebeb]">
                {booking.listing.cover_photo && (
                  <img
                    src={booking.listing.cover_photo}
                    alt={booking.listing.title}
                    className="w-full sm:w-44 h-36 rounded-2xl object-cover shrink-0"
                  />
                )}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#717171]">
                    {booking.listing.property_type}
                  </div>
                  <h2 className="text-xl font-bold text-[#222222]">
                    {booking.listing.title}
                  </h2>
                  <p className="text-sm text-[#717171] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#ff385c]" />
                    {booking.listing.city}, {booking.listing.country}
                  </p>
                  <p className="text-sm font-semibold text-[#222222] flex items-center gap-1.5 pt-1">
                    <CalendarCheck2 className="w-4 h-4 text-[#222222]" />
                    {formatDateRange(booking.check_in, booking.check_out)} ·{" "}
                    {booking.nights} {booking.nights === 1 ? "night" : "nights"} ·{" "}
                    {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#717171]">
                    {formatCurrency(booking.nightly_price)} × {booking.nights} nights
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(booking.nightly_price * booking.nights)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#717171]">Cleaning fee</span>
                  <span className="tabular-nums">
                    {formatCurrency(booking.cleaning_fee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#717171]">Staylo service fee</span>
                  <span className="tabular-nums">
                    {formatCurrency(booking.service_fee)}
                  </span>
                </div>
                <hr className="border-[#ebebeb]" />
                <div className="flex justify-between text-base font-bold">
                  <span>Total paid (demo)</span>
                  <span className="tabular-nums">{formatCurrency(booking.total)}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <Link
                  href="/trips"
                  className="rounded-xl bg-[#ff385c] px-6 py-3 text-center text-sm font-semibold text-white hover:bg-[#e00b41] transition"
                >
                  View My Trips
                </Link>
                <Link
                  href={`/listings/${booking.listing_id}`}
                  className="rounded-xl border border-[#222222] px-6 py-3 text-center text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition"
                >
                  View stay details
                </Link>
                <Link
                  href="/"
                  className="rounded-xl border border-[#dddddd] px-6 py-3 text-center text-sm font-semibold text-[#717171] hover:text-[#222222] transition"
                >
                  Explore more stays
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
