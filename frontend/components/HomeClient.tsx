"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import {
  addToWishlist,
  fetchAmenities,
  fetchListings,
  removeFromWishlist,
} from "@/lib/api";
import { formatDateRange } from "@/lib/format";
import type { Amenity, ListingSearchParams, PaginatedListings } from "@/lib/types";
import { useApp } from "./AppProvider";
import { CategoryBar } from "./CategoryBar";
import { FiltersModal, type FilterValues } from "./FiltersModal";
import { Footer } from "./Footer";
import { ListingCard } from "./ListingCard";
import { ListingGridSkeleton } from "./ListingGridSkeleton";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

const PAGE_LIMIT = 16;

function parseParams(searchParams: URLSearchParams): ListingSearchParams {
  const location = searchParams.get("location") || undefined;
  const check_in = searchParams.get("check_in") || undefined;
  const check_out = searchParams.get("check_out") || undefined;
  const guestsRaw = searchParams.get("guests");
  const category = searchParams.get("category") || undefined;
  const type = searchParams.get("type") || undefined;
  const minPriceRaw = searchParams.get("min_price");
  const maxPriceRaw = searchParams.get("max_price");
  const bedroomsRaw = searchParams.get("bedrooms");
  const amenitiesRaw = searchParams.get("amenities");
  const pageRaw = searchParams.get("page");

  const amenities = amenitiesRaw
    ? amenitiesRaw
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => !Number.isNaN(n) && n > 0)
    : undefined;

  return {
    location,
    check_in,
    check_out,
    guests: guestsRaw ? Number(guestsRaw) : undefined,
    category,
    type,
    min_price: minPriceRaw ? Number(minPriceRaw) : undefined,
    max_price: maxPriceRaw ? Number(maxPriceRaw) : undefined,
    bedrooms: bedroomsRaw ? Number(bedroomsRaw) : undefined,
    amenities,
    page: pageRaw ? Math.max(1, Number(pageRaw)) : 1,
    limit: PAGE_LIMIT,
  };
}

export function HomeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, showToast } = useApp();
  const userId = currentUser?.id ?? null;

  const queryObj = useMemo(() => parseParams(searchParams), [searchParams]);
  const [reloadCounter, setReloadCounter] = useState(0);
  const requestKey = `${searchParams.toString()}|u=${userId ?? "anon"}|r=${reloadCounter}`;

  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [fetchState, setFetchState] = useState<{
    key: string;
    data: PaginatedListings | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    fetchAmenities()
      .then(setAmenities)
      .catch(() => {
        // Amenities optional if initial fetch fails
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchListings(queryObj, userId)
      .then((res) => {
        if (!active) return;
        setFetchState({ key: requestKey, data: res, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setFetchState({
          key: requestKey,
          data: null,
          error: err instanceof Error ? err.message : "Failed to load stays",
        });
      });
    return () => {
      active = false;
    };
  }, [queryObj, userId, requestKey]);

  const loading = fetchState.key !== requestKey;
  const data = fetchState.data;
  const error = fetchState.key === requestKey ? fetchState.error : null;

  const pushQuery = useCallback(
    (updates: Partial<ListingSearchParams>, resetPage = true) => {
      const merged: ListingSearchParams = {
        ...queryObj,
        ...updates,
        page: resetPage ? 1 : (updates.page ?? queryObj.page ?? 1),
      };
      const qs = new URLSearchParams();
      if (merged.location) qs.set("location", merged.location);
      if (merged.check_in) qs.set("check_in", merged.check_in);
      if (merged.check_out) qs.set("check_out", merged.check_out);
      if (merged.guests && merged.guests > 0) qs.set("guests", String(merged.guests));
      if (merged.category && merged.category !== "All") qs.set("category", merged.category);
      if (merged.type && merged.type !== "Any") qs.set("type", merged.type);
      if (merged.min_price !== undefined) qs.set("min_price", String(merged.min_price));
      if (merged.max_price !== undefined) qs.set("max_price", String(merged.max_price));
      if (merged.bedrooms && merged.bedrooms > 0) qs.set("bedrooms", String(merged.bedrooms));
      if (merged.amenities && merged.amenities.length > 0) {
        qs.set("amenities", merged.amenities.join(","));
      }
      if (merged.page && merged.page > 1) qs.set("page", String(merged.page));

      const str = qs.toString();
      router.push(str ? `/?${str}` : "/", { scroll: true });
    },
    [queryObj, router]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (queryObj.min_price !== undefined || queryObj.max_price !== undefined) count += 1;
    if (queryObj.type) count += 1;
    if (queryObj.bedrooms && queryObj.bedrooms > 0) count += 1;
    if (queryObj.amenities && queryObj.amenities.length > 0) {
      count += queryObj.amenities.length;
    }
    return count;
  }, [queryObj]);

  const handleToggleWishlist = async (listingId: number, currentlyWishlisted: boolean) => {
    if (!currentUser) {
      showToast("Select a user from the top-right menu to save stays", "info");
      return;
    }

    const updateList = (wishlisted: boolean) =>
      setFetchState((prev) =>
        prev.data
          ? {
              ...prev,
              data: {
                ...prev.data,
                items: prev.data.items.map((item) =>
                  item.id === listingId ? { ...item, is_wishlisted: wishlisted } : item
                ),
              },
            }
          : prev
      );

    updateList(!currentlyWishlisted);

    try {
      if (currentlyWishlisted) {
        await removeFromWishlist(listingId, currentUser.id);
        showToast("Removed from wishlist", "info");
      } else {
        await addToWishlist(listingId, currentUser.id);
        showToast("Saved to wishlist", "success");
      }
    } catch (err) {
      updateList(currentlyWishlisted);
      showToast(
        err instanceof Error ? err.message : "Could not update wishlist",
        "error"
      );
    }
  };

  const detailPassThroughQuery = useMemo(() => {
    const qs = new URLSearchParams();
    if (queryObj.check_in) qs.set("check_in", queryObj.check_in);
    if (queryObj.check_out) qs.set("check_out", queryObj.check_out);
    if (queryObj.guests) qs.set("guests", String(queryObj.guests));
    return qs.toString();
  }, [queryObj.check_in, queryObj.check_out, queryObj.guests]);

  const hasAnySearchOrFilter =
    Boolean(queryObj.location) ||
    Boolean(queryObj.check_in) ||
    Boolean(queryObj.guests) ||
    Boolean(queryObj.category) ||
    activeFilterCount > 0;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar
        initialLocation={queryObj.location || ""}
        initialCheckIn={queryObj.check_in || ""}
        initialCheckOut={queryObj.check_out || ""}
        initialGuests={queryObj.guests || 0}
        onSearchSubmit={(next) =>
          pushQuery({
            location: next.location || undefined,
            check_in: next.check_in || undefined,
            check_out: next.check_out || undefined,
            guests: next.guests > 0 ? next.guests : undefined,
          })
        }
      />

      <CategoryBar
        activeCategory={queryObj.category || "All"}
        onSelectCategory={(cat) =>
          pushQuery({ category: cat === "All" ? undefined : cat })
        }
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setFiltersOpen(true)}
      />

      <main className="flex-1 max-w-[1760px] w-full mx-auto px-4 sm:px-6 md:px-10 lg:px-20 pt-6">
        {hasAnySearchOrFilter && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f7f7f7] px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-[#222222]">
              <span className="font-semibold">
                {data ? `${data.total} ${data.total === 1 ? "stay" : "stays"}` : "Searching"}
              </span>
              {queryObj.location && (
                <span className="rounded-full bg-white border border-[#dddddd] px-3 py-1 text-xs font-medium">
                  Where: {queryObj.location}
                </span>
              )}
              {queryObj.check_in && queryObj.check_out && (
                <span className="rounded-full bg-white border border-[#dddddd] px-3 py-1 text-xs font-medium">
                  Dates: {formatDateRange(queryObj.check_in, queryObj.check_out)}
                </span>
              )}
              {queryObj.guests && (
                <span className="rounded-full bg-white border border-[#dddddd] px-3 py-1 text-xs font-medium">
                  {queryObj.guests}+ guests
                </span>
              )}
              {queryObj.category && (
                <span className="rounded-full bg-white border border-[#dddddd] px-3 py-1 text-xs font-medium">
                  {queryObj.category}
                </span>
              )}
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-white border border-[#dddddd] px-3 py-1 text-xs font-medium">
                  {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"} active
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#222222] underline hover:text-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset all
            </button>
          </div>
        )}

        {loading ? (
          <ListingGridSkeleton count={12} />
        ) : error ? (
          <div className="my-16 max-w-md mx-auto text-center rounded-2xl border border-[#dddddd] p-8 space-y-4">
            <h2 className="text-lg font-semibold text-[#222222]">
              Couldn&apos;t load stays
            </h2>
            <p className="text-sm text-[#717171]">{error}</p>
            <button
              type="button"
              onClick={() => setReloadCounter((c) => c + 1)}
              className="rounded-xl bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white hover:bg-black transition cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="my-20 max-w-md mx-auto text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#f7f7f7] flex items-center justify-center text-[#717171]">
              <SearchX className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-semibold text-[#222222]">No exact matches</h2>
            <p className="text-sm text-[#717171]">
              Try changing or removing some of your filters, or adjusting your dates and guest count.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-xl border border-[#222222] px-5 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-10">
              {data.items.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onToggleWishlist={handleToggleWishlist}
                  queryString={detailPassThroughQuery}
                />
              ))}
            </div>

            {data.total_pages > 1 && (
              <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#ebebeb] pt-8">
                <div className="text-sm text-[#717171]">
                  Showing{" "}
                  <span className="font-semibold text-[#222222]">
                    {(data.page - 1) * data.limit + 1}–
                    {Math.min(data.page * data.limit, data.total)}
                  </span>{" "}
                  of <span className="font-semibold text-[#222222]">{data.total}</span>{" "}
                  places
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={data.page <= 1}
                    onClick={() => pushQuery({ page: data.page - 1 }, false)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#dddddd] px-4 py-2 text-sm font-semibold text-[#222222] disabled:opacity-40 hover:border-[#222222] transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  {Array.from({ length: data.total_pages }, (_, idx) => idx + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => pushQuery({ page: pageNum }, false)}
                        className={`w-9 h-9 rounded-full text-sm font-semibold transition cursor-pointer ${
                          pageNum === data.page
                            ? "bg-[#222222] text-white"
                            : "text-[#222222] hover:bg-[#f7f7f7]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    disabled={!data.has_more}
                    onClick={() => pushQuery({ page: data.page + 1 }, false)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#dddddd] px-4 py-2 text-sm font-semibold text-[#222222] disabled:opacity-40 hover:border-[#222222] transition cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
      <MobileBottomNav />

      {filtersOpen && (
        <FiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          amenities={amenities}
          initial={{
            min_price: queryObj.min_price,
            max_price: queryObj.max_price,
            type: queryObj.type,
            bedrooms: queryObj.bedrooms,
            amenities: queryObj.amenities || [],
          }}
          onApply={(next: FilterValues) =>
            pushQuery({
              min_price: next.min_price,
              max_price: next.max_price,
              type: next.type,
              bedrooms: next.bedrooms,
              amenities: next.amenities,
            })
          }
        />
      )}
    </div>
  );
}
