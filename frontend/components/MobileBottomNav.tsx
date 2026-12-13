"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Compass, Heart, Home } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Explore", icon: Compass, active: pathname === "/" },
    {
      href: "/wishlist",
      label: "Wishlists",
      icon: Heart,
      active: pathname.startsWith("/wishlist"),
    },
    {
      href: "/trips",
      label: "Trips",
      icon: Briefcase,
      active: pathname.startsWith("/trips"),
    },
    {
      href: "/host",
      label: "Host",
      icon: Home,
      active: pathname.startsWith("/host"),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#ebebeb] px-4 py-2 flex items-center justify-around"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium transition ${
              item.active ? "text-[#ff385c]" : "text-[#717171] hover:text-[#222222]"
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={item.active ? 2.25 : 1.75} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
