"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Edit3,
  ExternalLink,
  Home,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteListing,
  fetchAmenities,
  fetchHostBookings,
  fetchHostListings,
} from "@/lib/api";
import { formatCurrency, formatDateRange } from "@/lib/format";
import type { Amenity, Booking, ListingDetail } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { ListingFormModal } from "./ListingFormModal";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

type HostTab = "listings" | "bookings";

export function HostDashboardClient() {
  const { users, currentUser, setCurrentUserId, showToast } = useApp();
  const userId = currentUser?.id ?? null;
  const isHost = Boolean(currentUser?.is_host);

  const [tab, setTab] = useState<HostTab>("listings");
  const [reloadTick, setReloadTick] = useState(0);
  const [amenities, setAmenities] = useState<Amenity[]>([]);

  const requestKey = `${userId ?? "anon"}|h=${isHost}|r=${reloadTick}`;
  const [state, setState] = useState<{
    key: string;
    listings: ListingDetail[];
    bookings: Booking[];
    error: string | null;
  }>({ key: "", listings: [], bookings: [], error: null });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ListingDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListingDetail | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchAmenities().then(setAmenities).catch(() => {});
  }, []);

  useEffect(() => {
    if (!userId || !isHost) return;
    let active = true;
    Promise.all([fetchHostListings(userId), fetchHostBookings(userId)])
      .then(([listings, bookings]) => {
        if (!active) return;
        setState({ key: requestKey, listings, bookings, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: requestKey,
          listings: [],
          bookings: [],
          error: err instanceof Error ? err.message : "Failed to load host dashboard",
        });
      });
    return () => {
      active = false;
    };
  }, [userId, isHost, requestKey]);

  const loading = Boolean(userId && isHost) && state.key !== requestKey;
  const listings = state.key === requestKey ? state.listings : [];
  const bookings = state.key === requestKey ? state.bookings : [];
  const error = state.key === requestKey ? state.error : null;

  const hosts = useMemo(() => users.filter((u) => u.is_host), [users]);

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === "confirmed");
    const revenue = confirmed.reduce((sum, b) => sum + b.total - b.service_fee, 0);
    return {
      listingCount: listings.length,
      confirmedCount: confirmed.length,
      revenue,
    };
  }, [listings.length, bookings]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !currentUser) return;
    setDeleting(true);
    try {
      await deleteListing(deleteTarget.id, currentUser.id);
      showToast("Listing deleted", "success");
      setDeleteTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not delete listing",
        "error"
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 md:px-10 py-8 pb-24 md:pb-12 space-y-8">
        {!currentUser || !currentUser.is_host ? (
          <div className="my-12 max-w-xl mx-auto rounded-3xl border border-[#dddddd] p-8 text-center space-y-5 bg-[#fafafa]">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#fff0f3] text-[#ff385c] flex items-center justify-center">
              <Home className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-[#222222]">
                Switch to a Host account
              </h1>
              <p className="text-sm text-[#717171]">
                You&apos;re currently signed in as{" "}
                <strong>{currentUser?.name || "a guest"}</strong>. Pick any demo Host below to create, edit, or delete listings and inspect guest reservations.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {hosts.map((host) => (
                <button
                  key={host.id}
                  type="button"
                  onClick={() => {
                    setCurrentUserId(host.id);
                    showToast(`Switched to host ${host.name}`, "info");
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-[#dddddd] bg-white p-3.5 hover:border-[#222222] transition cursor-pointer"
                >
                  <img
                    src={host.avatar_url}
                    alt={host.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#222222] flex items-center gap-1 truncate">
                      {host.name}
                      {host.is_superhost && (
                        <Sparkles className="w-3.5 h-3.5 text-[#ff385c] shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-[#717171]">
                      {host.is_superhost ? "Superhost" : "Host"}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#222222]">
                    Welcome back, {currentUser.name.split(" ")[0]}
                  </h1>
                  {currentUser.is_superhost && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fff0f3] px-3 py-1 text-xs font-semibold text-[#ff385c]">
                      <Sparkles className="w-3.5 h-3.5" />
                      Superhost
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#717171] mt-1">
                  Manage your properties, pricing, photos, and guest bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#ff385c] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#e00b41] transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create listing
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[#dddddd] px-4 py-3 sm:p-5 bg-white flex items-center justify-between gap-3 sm:block">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
                  Active listings
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-[#222222] sm:mt-1 tabular-nums">
                  {stats.listingCount}
                </div>
              </div>
              <div className="rounded-2xl border border-[#dddddd] px-4 py-3 sm:p-5 bg-white flex items-center justify-between gap-3 sm:block">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
                  Confirmed reservations
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-[#222222] sm:mt-1 tabular-nums">
                  {stats.confirmedCount}
                </div>
              </div>
              <div className="rounded-2xl border border-[#dddddd] px-4 py-3 sm:p-5 bg-white flex items-center justify-between gap-3 sm:block">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
                  Host earnings (gross)
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-[#222222] sm:mt-1 tabular-nums">
                  {formatCurrency(stats.revenue)}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-[#ebebeb]">
              <button
                type="button"
                onClick={() => setTab("listings")}
                className={`px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                  tab === "listings"
                    ? "border-[#222222] text-[#222222]"
                    : "border-transparent text-[#717171]"
                }`}
              >
                Your listings ({listings.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("bookings")}
                className={`px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                  tab === "bookings"
                    ? "border-[#222222] text-[#222222]"
                    : "border-transparent text-[#717171]"
                }`}
              >
                Reservations ({bookings.length})
              </button>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-28 rounded-2xl bg-[#f7f7f7] animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                {error}
              </div>
            ) : tab === "listings" ? (
              listings.length === 0 ? (
                <div className="rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-12 text-center space-y-4">
                  <h2 className="text-lg font-semibold">No listings yet</h2>
                  <p className="text-sm text-[#717171]">
                    Publish your first home to start welcoming Staylo guests.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                    className="rounded-xl bg-[#ff385c] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Create listing
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {listings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#dddddd] p-4 flex flex-col sm:flex-row gap-4 bg-white hover:shadow-sm transition"
                    >
                      <Link
                        href={`/listings/${item.id}`}
                        className="w-full h-44 sm:w-40 sm:h-32 rounded-xl overflow-hidden bg-[#f7f7f7] shrink-0"
                      >
                        {item.photos[0] && (
                          <img
                            src={item.photos[0].url}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#717171]">
                              {item.city}, {item.country}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold">
                              <Star className="w-3 h-3 fill-[#222222]" />
                              {item.rating !== null ? item.rating.toFixed(2) : "New"}
                            </span>
                          </div>
                          <h3 className="font-semibold text-sm text-[#222222] truncate mt-0.5">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#717171] mt-0.5">
                            {formatCurrency(item.price_per_night)}/night · {item.max_guests} guests
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <Link
                            href={`/listings/${item.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dddddd] px-2.5 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#222222]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#dddddd] px-2.5 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#222222] cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-12 text-center">
                <p className="text-sm text-[#717171]">
                  No reservations have been made on your listings yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#dddddd] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {b.guest && (
                        <img
                          src={b.guest.avatar_url}
                          alt={b.guest.name}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#222222]">
                            {b.guest?.name || `Guest #${b.guest_id}`}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              b.status === "cancelled"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="text-xs text-[#717171] truncate">
                          {b.listing.title}
                        </div>
                        <div className="text-xs text-[#717171] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {formatDateRange(b.check_in, b.check_out)} · {b.guests} guests
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-sm text-[#222222] tabular-nums">
                        {formatCurrency(b.total - b.service_fee)} payout
                      </div>
                      <div className="text-xs text-[#717171]">
                        {b.nights} nights · #{b.id}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Create / Edit Modal */}
      {formOpen && (
        <ListingFormModal
          key={editing ? `edit-${editing.id}` : "create-new"}
          open={formOpen}
          onClose={() => setFormOpen(false)}
          amenities={amenities}
          editing={editing}
          onSaved={() => setReloadTick((t) => t + 1)}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#222222]">Delete listing?</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#717171]">
              Are you sure you want to remove <strong>{deleteTarget.title}</strong>? Listings with upcoming confirmed reservations cannot be deleted.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#dddddd] px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete listing"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
