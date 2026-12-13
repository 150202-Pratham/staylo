"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { fetchWishlist, removeFromWishlist } from "@/lib/api";
import type { ListingSummary } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { ListingCard } from "./ListingCard";
import { ListingGridSkeleton } from "./ListingGridSkeleton";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

export function WishlistClient() {
  const { currentUser, showToast } = useApp();
  const userId = currentUser?.id ?? null;

  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${userId ?? "anon"}|r=${reloadTick}`;
  const [state, setState] = useState<{
    key: string;
    items: ListingSummary[];
    error: string | null;
  }>({ key: "", items: [], error: null });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchWishlist(userId)
      .then((items) => {
        if (!active) return;
        setState({ key: requestKey, items, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: requestKey,
          items: [],
          error: err instanceof Error ? err.message : "Failed to load wishlist",
        });
      });
    return () => {
      active = false;
    };
  }, [userId, requestKey]);

  const loading = Boolean(userId) && state.key !== requestKey;
  const items = state.key === requestKey ? state.items : [];
  const error = state.key === requestKey ? state.error : null;

  const handleToggleWishlist = async (
    listingId: number,
    currentlyWishlisted: boolean
  ) => {
    if (!currentUser || !currentlyWishlisted) return;
    const previous = items;
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== listingId),
    }));
    try {
      await removeFromWishlist(listingId, currentUser.id);
      showToast("Removed from wishlist", "info");
    } catch (err) {
      setState((prev) => ({ ...prev, items: previous }));
      showToast(
        err instanceof Error ? err.message : "Could not update wishlist",
        "error"
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar compact />

      <main className="flex-1 max-w-[1760px] w-full mx-auto px-4 sm:px-6 md:px-10 lg:px-20 py-8 pb-24 md:pb-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#222222]">Wishlists</h1>
            <p className="text-sm text-[#717171] mt-1">
              {currentUser
                ? `Saved stays for ${currentUser.name}`
                : "Pick an account to see your saved stays"}
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl border border-[#222222] px-4 py-2 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition"
          >
            Explore stays
          </Link>
        </div>

        {loading ? (
          <ListingGridSkeleton count={8} />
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
        ) : !currentUser ? (
          <div className="rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-12 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-white border border-[#dddddd] flex items-center justify-center text-[#ff385c]">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#222222]">
              Log in to see your wishlist
            </h2>
            <p className="text-sm text-[#717171]">
              Use the user menu to switch to a demo account.
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-12 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-white border border-[#dddddd] flex items-center justify-center text-[#ff385c]">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#222222]">
              No saved stays yet
            </h2>
            <p className="text-sm text-[#717171] max-w-sm mx-auto">
              Tap the heart on any stay to save it here for later.
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#ff385c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e00b41] transition"
            >
              Start exploring
            </Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-[#717171]">
              {items.length} saved {items.length === 1 ? "stay" : "stays"}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-10">
              {items.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
