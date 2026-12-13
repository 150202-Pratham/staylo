"use client";

import {
  Building2,
  Compass,
  Flame,
  LayoutGrid,
  Mountain,
  Palette,
  SlidersHorizontal,
  Trees,
  Umbrella,
  Waves,
} from "lucide-react";

export const CATEGORIES = [
  { id: "All", label: "All stays", icon: LayoutGrid },
  { id: "Beachfront", label: "Beachfront", icon: Umbrella },
  { id: "Cabins", label: "Cabins", icon: Trees },
  { id: "Amazing views", label: "Amazing views", icon: Mountain },
  { id: "Design", label: "Design", icon: Palette },
  { id: "Cityscape", label: "Cityscape", icon: Building2 },
  { id: "Countryside", label: "Countryside", icon: Compass },
  { id: "Trending", label: "Trending", icon: Flame },
  { id: "Lakefront", label: "Lakefront", icon: Waves },
] as const;

interface CategoryBarProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
}

export function CategoryBar({
  activeCategory,
  onSelectCategory,
  activeFilterCount,
  onOpenFilters,
}: CategoryBarProps) {
  return (
    <div className="sticky top-20 z-30 bg-white/95 backdrop-blur-sm border-b border-[#ebebeb]">
      <div className="max-w-[1760px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20 flex items-center justify-between gap-4 py-3">
        <div className="flex items-center gap-6 md:gap-8 overflow-x-auto no-scrollbar py-1">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active =
              (activeCategory || "All").toLowerCase() === cat.id.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`group flex flex-col items-center gap-1.5 pb-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-[#222222] text-[#222222] opacity-100"
                    : "border-transparent text-[#717171] opacity-80 hover:opacity-100 hover:border-[#dddddd]"
                }`}
              >
                <Icon className="w-6 h-6" strokeWidth={active ? 2 : 1.65} />
                <span className="text-xs font-semibold">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenFilters}
          className="relative shrink-0 inline-flex items-center gap-2 rounded-xl border border-[#dddddd] bg-white px-4 py-2.5 text-xs font-semibold text-[#222222] hover:border-[#222222] transition cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#222222] text-white text-[10px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
