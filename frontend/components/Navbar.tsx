"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  Heart,
  Home,
  MapPin,
  Menu,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";
import { addDaysIso, formatDateRange, todayIso } from "@/lib/format";
import { useApp } from "./AppProvider";

interface NavbarProps {
  initialLocation?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  onSearchSubmit?: (next: {
    location: string;
    check_in: string;
    check_out: string;
    guests: number;
  }) => void;
  compact?: boolean;
}

const POPULAR_CITIES = [
  "Lisbon",
  "Kyoto",
  "New York",
  "Santorini",
  "Reykjavik",
  "Tulum",
  "Zermatt",
  "Cape Town",
];

export function Navbar({
  initialLocation = "",
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = 0,
  onSearchSubmit,
  compact = false,
}: NavbarProps) {
  const router = useRouter();
  const { users, currentUser, setCurrentUserId, showToast, openComingSoon } = useApp();

  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [location, setLocation] = useState(initialLocation);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);

  const menuRef = useRef<HTMLDivElement>(null);

  const openSearchModal = () => {
    setLocation(initialLocation);
    setCheckIn(initialCheckIn);
    setCheckOut(initialCheckOut);
    setGuests(initialGuests);
    setSearchOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const today = todayIso();

  const applySearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      showToast("Please pick both check-in and check-out dates", "error");
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      showToast("Check-out must be after check-in", "error");
      return;
    }

    setSearchOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit({
        location: location.trim(),
        check_in: checkIn,
        check_out: checkOut,
        guests,
      });
      return;
    }

    const qs = new URLSearchParams();
    if (location.trim()) qs.set("location", location.trim());
    if (checkIn) qs.set("check_in", checkIn);
    if (checkOut) qs.set("check_out", checkOut);
    if (guests > 0) qs.set("guests", String(guests));
    router.push(qs.toString() ? `/?${qs.toString()}` : "/");
  };

  const clearSearch = () => {
    setLocation("");
    setCheckIn("");
    setCheckOut("");
    setGuests(0);
    setSearchOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit({ location: "", check_in: "", check_out: "", guests: 0 });
    } else {
      router.push("/");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#ebebeb]">
        <div className="max-w-[1760px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 text-[#ff385c] shrink-0 group"
            aria-label="Staylo home"
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-hover:scale-105"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
              <circle cx="12" cy="14" r="2.4" />
            </svg>
            <span className="hidden sm:inline text-[22px] font-bold tracking-tight">
              staylo
            </span>
          </Link>

          {/* Desktop Center Search Pill */}
          <button
            type="button"
            onClick={openSearchModal}
            className={`hidden md:flex items-center rounded-full border border-[#dddddd] bg-white pl-5 pr-2 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.08),0_4px_12px_rgba(0,0,0,0.05)] hover:shadow-[0_2px_6px_rgba(0,0,0,0.14)] transition cursor-pointer ${
              compact ? "max-w-md" : ""
            }`}
          >
            <span className="text-sm font-semibold text-[#222222] px-3 truncate max-w-[140px]">
              {location || "Anywhere"}
            </span>
            <span className="h-5 w-px bg-[#dddddd]" />
            <span className="text-sm font-semibold text-[#222222] px-3 whitespace-nowrap">
              {formatDateRange(checkIn, checkOut)}
            </span>
            <span className="h-5 w-px bg-[#dddddd]" />
            <span className="text-sm text-[#717171] px-3 whitespace-nowrap">
              {guests > 0 ? `${guests} ${guests === 1 ? "guest" : "guests"}` : "Add guests"}
            </span>
            <span className="ml-1 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#ff385c] text-white shrink-0">
              <Search className="w-4 h-4" strokeWidth={2.5} />
            </span>
          </button>

          {/* Mobile Search Pill */}
          <button
            type="button"
            onClick={openSearchModal}
            className="flex md:hidden flex-1 items-center gap-3 rounded-full border border-[#dddddd] bg-white px-4 py-2.5 shadow-[0_3px_10px_rgba(0,0,0,0.08)] text-left"
          >
            <Search className="w-4 h-4 text-[#222222] shrink-0" strokeWidth={2.25} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#222222] truncate">
                {location || "Where to?"}
              </div>
              <div className="text-xs text-[#717171] truncate">
                {formatDateRange(checkIn, checkOut)} ·{" "}
                {guests > 0 ? `${guests} guests` : "Add guests"}
              </div>
            </div>
          </button>

          {/* Right Host Link + User Menu */}
          <div className="flex items-center gap-2 shrink-0 relative" ref={menuRef}>
            <Link
              href="/host"
              className="hidden lg:inline-flex items-center rounded-full px-4 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition"
            >
              {currentUser?.is_host ? "Host dashboard" : "Staylo your home"}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Open user menu"
              className="flex items-center gap-2.5 rounded-full border border-[#dddddd] bg-white py-1.5 pl-3 pr-2 hover:shadow-[0_2px_4px_rgba(0,0,0,0.14)] transition cursor-pointer"
            >
              <Menu className="w-4 h-4 text-[#222222]" />
              {currentUser ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover border border-[#ebebeb]"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-[#717171] text-white flex items-center justify-center">
                  <UserIcon className="w-4 h-4" />
                </span>
              )}
              <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#717171]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-14 w-72 rounded-2xl bg-white shadow-[0_8px_28px_rgba(0,0,0,0.16)] border border-[#ebebeb] py-2 z-50 overflow-hidden">
                {currentUser && (
                  <div className="px-4 py-2.5 border-b border-[#ebebeb] bg-[#fafafa]">
                    <div className="text-xs font-medium text-[#717171]">Signed in as (mock)</div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-sm font-semibold text-[#222222] truncate">
                        {currentUser.name}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#dddddd] text-[#222222]">
                        {currentUser.is_superhost
                          ? "Superhost"
                          : currentUser.is_host
                          ? "Host"
                          : "Guest"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="py-1.5 border-b border-[#ebebeb] text-sm">
                  <Link
                    href="/trips"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 font-medium text-[#222222] hover:bg-[#f7f7f7]"
                  >
                    <Calendar className="w-4 h-4 text-[#717171]" />
                    My Trips
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 font-medium text-[#222222] hover:bg-[#f7f7f7]"
                  >
                    <Heart className="w-4 h-4 text-[#717171]" />
                    Wishlists
                  </Link>
                  <Link
                    href="/host"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 font-medium text-[#222222] hover:bg-[#f7f7f7]"
                  >
                    <Home className="w-4 h-4 text-[#717171]" />
                    Host Dashboard
                  </Link>
                </div>

                <div className="py-1.5 border-b border-[#ebebeb] text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openComingSoon(
                        "Messages",
                        "Direct real-time chat between guests and hosts is coming soon."
                      );
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-[#717171] hover:bg-[#f7f7f7]"
                  >
                    <span className="flex items-center gap-3">
                      <MessageSquare className="w-4 h-4" />
                      Messages
                    </span>
                    <span className="text-[10px] uppercase font-semibold tracking-wide text-[#ff385c]">
                      Soon
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openComingSoon(
                        "Identity Verification",
                        "Government ID verification is mocked for this demo assignment."
                      );
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-[#717171] hover:bg-[#f7f7f7]"
                  >
                    <span className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4" />
                      Verify identity
                    </span>
                    <span className="text-[10px] uppercase font-semibold tracking-wide text-[#ff385c]">
                      Soon
                    </span>
                  </button>
                </div>

                {/* Log in as switcher */}
                <div className="pt-2 pb-1">
                  <div className="px-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#717171]">
                    Log in as
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {users.map((u) => {
                      const active = currentUser?.id === u.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setCurrentUserId(u.id);
                            setMenuOpen(false);
                            showToast(`Switched account to ${u.name}`, "info");
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-2 text-left text-sm transition ${
                            active ? "bg-[#fff0f3]/60" : "hover:bg-[#f7f7f7]"
                          }`}
                        >
                          <img
                            src={u.avatar_url}
                            alt={u.name}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-[#222222] truncate flex items-center gap-1">
                              {u.name}
                              {u.is_superhost && (
                                <Sparkles className="w-3 h-3 text-[#ff385c] shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-[#717171]">
                              {u.is_superhost
                                ? "Superhost"
                                : u.is_host
                                ? "Host"
                                : "Guest"}
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-[#ff385c] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search Modal / Expanded Search Panel (Responsive Desktop + Fullscreen Mobile) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center md:pt-6"
          onClick={() => setSearchOpen(false)}
        >
          <form
            onSubmit={applySearch}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full md:h-auto md:max-w-3xl bg-white md:rounded-3xl shadow-2xl border border-[#ebebeb] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebebeb]">
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 -ml-2 rounded-full hover:bg-[#f7f7f7]"
                aria-label="Close search"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="font-semibold text-base">Search stays</span>
              <button
                type="button"
                onClick={clearSearch}
                className="text-sm font-semibold underline text-[#717171] hover:text-[#222222]"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Destination */}
              <div className="rounded-2xl border border-[#dddddd] p-4 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#222222]">
                  Where
                </label>
                <div className="flex items-center gap-2.5 rounded-xl border border-[#dddddd] px-3.5 py-2.5 focus-within:border-[#222222]">
                  <MapPin className="w-4 h-4 text-[#717171] shrink-0" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Search destinations (e.g. Lisbon, Kyoto, Santorini)"
                    className="w-full text-sm text-[#222222] placeholder:text-[#717171] focus:outline-none"
                  />
                  {location && (
                    <button
                      type="button"
                      onClick={() => setLocation("")}
                      className="text-[#717171] hover:text-[#222222]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setLocation(city)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                        location.toLowerCase() === city.toLowerCase()
                          ? "bg-[#222222] text-white border-[#222222]"
                          : "bg-[#f7f7f7] text-[#222222] border-transparent hover:border-[#dddddd]"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dates */}
              <div className="rounded-2xl border border-[#dddddd] p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#222222]">
                  When
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#717171]">Check in</span>
                    <input
                      type="date"
                      min={today}
                      value={checkIn}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCheckIn(val);
                        if (val && (!checkOut || checkOut <= val)) {
                          setCheckOut(addDaysIso(val, 3));
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-[#dddddd] px-3 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#717171]">Check out</span>
                    <input
                      type="date"
                      min={checkIn ? addDaysIso(checkIn, 1) : addDaysIso(today, 1)}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#dddddd] px-3 py-2.5 text-sm focus:border-[#222222] focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Guests */}
              <div className="rounded-2xl border border-[#dddddd] p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#222222]">
                    Who
                  </div>
                  <div className="text-sm text-[#717171] mt-0.5">
                    {guests > 0 ? `${guests} guests minimum` : "Any number of guests"}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.max(0, g - 1))}
                    disabled={guests === 0}
                    className="w-8 h-8 rounded-full border border-[#b0b0b0] flex items-center justify-center disabled:opacity-30 hover:border-[#222222]"
                    aria-label="Decrease guests"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {guests}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.min(16, g + 1))}
                    className="w-8 h-8 rounded-full border border-[#b0b0b0] flex items-center justify-center hover:border-[#222222]"
                    aria-label="Increase guests"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#ebebeb] bg-white flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={clearSearch}
                className="text-sm font-semibold text-[#222222] underline"
              >
                Clear all
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e61e4d] via-[#e31c5f] to-[#d70466] px-6 py-3 text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
