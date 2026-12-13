"use client";

import Link from "next/link";
import { Globe } from "lucide-react";
import { useApp } from "./AppProvider";

export function Footer() {
  const { openComingSoon } = useApp();

  return (
    <footer className="bg-[#f7f7f7] border-t border-[#dddddd] mt-16 pb-20 md:pb-8">
      <div className="max-w-[1760px] mx-auto px-6 md:px-10 lg:px-20 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pb-8 border-b border-[#dddddd] text-sm">
          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222]">Support</h3>
            <ul className="space-y-2.5 text-[#717171]">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openComingSoon(
                      "24/7 Guest Messaging",
                      "Real-time threaded messaging between guests and hosts is planned for the next release."
                    )
                  }
                  className="hover:underline text-left"
                >
                  Host & Guest Messaging
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openComingSoon(
                      "Identity Verification",
                      "Government ID verification and selfie matching are mocked in this demo build."
                    )
                  }
                  className="hover:underline text-left"
                >
                  Identity Verification
                </button>
              </li>
              <li>
                <Link href="/trips" className="hover:underline">
                  Cancellation options
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222]">Hosting</h3>
            <ul className="space-y-2.5 text-[#717171]">
              <li>
                <Link href="/host" className="hover:underline">
                  Staylo your home
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openComingSoon(
                      "Live Price Pins & Smart Pricing",
                      "Dynamic nightly pricing pins on the interactive map are coming soon."
                    )
                  }
                  className="hover:underline text-left"
                >
                  Live Price Pins
                </button>
              </li>
              <li>
                <Link href="/host" className="hover:underline">
                  Host Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-[#222222]">Staylo</h3>
            <ul className="space-y-2.5 text-[#717171]">
              <li>
                <Link href="/" className="hover:underline">
                  Explore stays
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:underline">
                  Saved wishlists
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openComingSoon(
                      "Real Payment Processing",
                      "Staylo currently uses a mocked checkout form. Stripe Connect payouts are coming soon."
                    )
                  }
                  className="hover:underline text-left"
                >
                  Payments & Payouts
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#717171]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>© {new Date().getFullYear()} Staylo Marketplace</span>
            <span>·</span>
            <span>Demo marketplace (mocked auth & payments)</span>
          </div>
          <div className="flex items-center gap-4 font-medium text-[#222222]">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              English (US)
            </span>
            <span>$ USD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
