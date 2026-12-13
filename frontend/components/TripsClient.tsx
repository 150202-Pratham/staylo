"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Calendar,
  MapPin,
  MessageSquare,
  Star,
  X,
} from "lucide-react";
import { cancelBooking, fetchMyBookings, postListingReview } from "@/lib/api";
import { formatCurrency, formatDateRange, todayIso } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

type TripTab = "upcoming" | "past" | "cancelled";

export function TripsClient() {
  const { currentUser, showToast, openComingSoon } = useApp();
  const userId = currentUser?.id ?? null;

  const [tab, setTab] = useState<TripTab>("upcoming");
  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${userId ?? "anon"}|r=${reloadTick}`;

  const [state, setState] = useState<{
    key: string;
    bookings: Booking[];
    error: string | null;
  }>({ key: "", bookings: [], error: null });

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyBookings(userId)
      .then((bookings) => {
        if (!active) return;
        setState({ key: requestKey, bookings, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: requestKey,
          bookings: [],
          error: err instanceof Error ? err.message : "Failed to load trips",
        });
      });
    return () => {
      active = false;
    };
  }, [userId, requestKey]);

  const loading = Boolean(userId) && state.key !== requestKey;
  const bookings = state.key === requestKey ? state.bookings : [];
  const error = state.key === requestKey ? state.error : null;

  const today = todayIso();

  const grouped = useMemo(() => {
    const upcoming = bookings.filter(
      (b) => b.status === "confirmed" && b.check_out >= today
    );
    const past = bookings.filter(
      (b) => b.status === "confirmed" && b.check_out < today
    );
    const cancelled = bookings.filter((b) => b.status === "cancelled");
    return { upcoming, past, cancelled };
  }, [bookings, today]);

  const activeList = grouped[tab];

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !currentUser) return;
    setCancelling(true);
    try {
      await cancelBooking(cancelTarget.id, currentUser.id);
      showToast("Reservation cancelled and dates released", "success");
      setCancelTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to cancel booking",
        "error"
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !currentUser) return;
    setSubmittingReview(true);
    try {
      await postListingReview(
        reviewTarget.listing_id,
        {
          rating: reviewRating,
          comment: reviewComment.trim(),
          booking_id: reviewTarget.id,
        },
        currentUser.id
      );
      showToast("Thank you for your review!", "success");
      setReviewTarget(null);
      setReviewComment("");
      setReviewRating(5);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not submit review",
        "error"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 md:px-10 py-8 pb-24 md:pb-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#222222]">Trips</h1>
            {currentUser && (
              <p className="text-sm text-[#717171] mt-1">
                Reservations for <strong className="text-[#222222]">{currentUser.name}</strong>
              </p>
            )}
          </div>
          <Link
            href="/"
            className="rounded-xl border border-[#222222] px-4 py-2 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition"
          >
            Explore stays
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-[#ebebeb]">
          {(
            [
              { id: "upcoming", label: `Upcoming (${grouped.upcoming.length})` },
              { id: "past", label: `Past (${grouped.past.length})` },
              { id: "cancelled", label: `Cancelled (${grouped.cancelled.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                tab === item.id
                  ? "border-[#222222] text-[#222222]"
                  : "border-transparent text-[#717171] hover:text-[#222222]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-40 rounded-2xl bg-[#f7f7f7] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#dddddd] p-8 text-center space-y-3">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="rounded-xl bg-[#222222] px-5 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : activeList.length === 0 ? (
          <div className="rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-12 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-white border border-[#dddddd] flex items-center justify-center text-[#717171]">
              <Briefcase className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#222222]">
              No {tab} trips yet
            </h2>
            <p className="text-sm text-[#717171] max-w-sm mx-auto">
              Time to dust off your bags and start planning your next adventure.
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#ff385c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e00b41] transition"
            >
              Start searching
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {activeList.map((trip) => (
              <div
                key={trip.id}
                className="rounded-2xl border border-[#dddddd] bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-5 shadow-xs hover:shadow-sm transition"
              >
                <Link
                  href={`/listings/${trip.listing_id}`}
                  className="w-full sm:w-52 h-40 rounded-xl overflow-hidden bg-[#f7f7f7] shrink-0"
                >
                  {trip.listing.cover_photo ? (
                    <img
                      src={trip.listing.cover_photo}
                      alt={trip.listing.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#717171]">
                      No photo
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          trip.status === "cancelled"
                            ? "bg-rose-50 text-rose-700"
                            : trip.check_out < today
                            ? "bg-[#f7f7f7] text-[#717171]"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {trip.status === "cancelled"
                          ? "Cancelled"
                          : trip.check_out < today
                          ? "Completed"
                          : "Confirmed"}
                      </span>
                      <span className="text-xs text-[#717171]">
                        Booking #{trip.id}
                      </span>
                    </div>

                    <Link
                      href={`/listings/${trip.listing_id}`}
                      className="block text-lg font-bold text-[#222222] hover:underline truncate"
                    >
                      {trip.listing.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#717171]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {trip.listing.city}, {trip.listing.country}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateRange(trip.check_in, trip.check_out)} ({trip.nights}{" "}
                        {trip.nights === 1 ? "night" : "nights"})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#ebebeb]">
                    <div className="text-sm">
                      <span className="text-[#717171]">Total: </span>
                      <strong className="text-[#222222] tabular-nums">
                        {formatCurrency(trip.total)}
                      </strong>
                      <span className="text-[#717171]"> · {trip.guests} guests</span>
                    </div>

                    <div className="grid grid-cols-2 w-full sm:w-auto sm:flex sm:items-center sm:gap-2.5 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          openComingSoon(
                            "Message Host",
                            "In-app host messaging is coming soon."
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#dddddd] px-3.5 py-2 text-xs font-semibold text-[#222222] hover:border-[#222222] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Message host
                      </button>

                      {tab === "upcoming" && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(trip)}
                          className="rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                        >
                          Cancel reservation
                        </button>
                      )}

                      {tab === "past" && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(trip)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#222222] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black transition cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          Write a review
                        </button>
                      )}

                      <Link
                        href={`/bookings/${trip.id}`}
                        className="col-span-2 sm:col-auto text-center rounded-xl bg-[#f7f7f7] px-3.5 py-2 text-xs font-semibold text-[#222222] hover:bg-[#ebebeb]"
                      >
                        Receipt
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#222222]">
                Cancel this reservation?
              </h3>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#717171]">
              Cancelling <strong>{cancelTarget.listing.title}</strong> (
              {formatDateRange(cancelTarget.check_in, cancelTarget.check_out)}) will release these dates immediately.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-[#dddddd] px-4 py-2.5 text-sm font-semibold text-[#222222]"
              >
                Keep trip
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {cancelling ? "Cancelling..." : "Yes, cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Write Review Modal for Past Trips */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setReviewTarget(null)}
        >
          <form
            onSubmit={handleReviewSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#222222]">
                Review your stay
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#717171]">{reviewTarget.listing.title}</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= reviewRating
                        ? "fill-[#ff385c] text-[#ff385c]"
                        : "text-[#dddddd]"
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              minLength={5}
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share what stood out about the home and host..."
              className="w-full rounded-xl border border-[#dddddd] p-3 text-sm focus:border-[#222222] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full rounded-xl bg-[#222222] py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-50 cursor-pointer"
            >
              {submittingReview ? "Posting..." : "Submit review"}
            </button>
          </form>
        </div>
      )}

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
