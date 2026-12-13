"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Amenity } from "@/lib/types";
import { AmenityIcon } from "./AmenityIcon";

export interface FilterValues {
  min_price?: number;
  max_price?: number;
  type?: string;
  bedrooms?: number;
  amenities: number[];
}

interface FiltersModalProps {
  open: boolean;
  onClose: () => void;
  amenities: Amenity[];
  initial: FilterValues;
  onApply: (next: FilterValues) => void;
}

const PROPERTY_TYPES = [
  "Any",
  "Entire home",
  "Apartment",
  "Cabin",
  "Villa",
  "Loft",
  "Cottage",
];

const BEDROOM_OPTIONS = [
  { label: "Any", value: 0 },
  { label: "1+", value: 1 },
  { label: "2+", value: 2 },
  { label: "3+", value: 3 },
  { label: "4+", value: 4 },
];

export function FiltersModal({
  open,
  onClose,
  amenities,
  initial,
  onApply,
}: FiltersModalProps) {
  const [minPrice, setMinPrice] = useState<string>(
    initial.min_price !== undefined ? String(initial.min_price) : ""
  );
  const [maxPrice, setMaxPrice] = useState<string>(
    initial.max_price !== undefined ? String(initial.max_price) : ""
  );
  const [propertyType, setPropertyType] = useState<string>(initial.type || "Any");
  const [bedrooms, setBedrooms] = useState<number>(initial.bedrooms || 0);
  const [selectedAmenities, setSelectedAmenities] = useState<number[]>(initial.amenities);

  if (!open) return null;

  const toggleAmenity = (id: number) => {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleClear = () => {
    setMinPrice("");
    setMaxPrice("");
    setPropertyType("Any");
    setBedrooms(0);
    setSelectedAmenities([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMin = minPrice.trim() ? Number(minPrice) : undefined;
    const parsedMax = maxPrice.trim() ? Number(maxPrice) : undefined;
    onApply({
      min_price: parsedMin !== undefined && !Number.isNaN(parsedMin) ? parsedMin : undefined,
      max_price: parsedMax !== undefined && !Number.isNaN(parsedMax) ? parsedMax : undefined,
      type: propertyType === "Any" ? undefined : propertyType,
      bedrooms: bedrooms > 0 ? bedrooms : undefined,
      amenities: selectedAmenities,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-auto sm:max-h-[88vh] sm:max-w-2xl bg-white sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebebeb]">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-[#f7f7f7]"
            aria-label="Close filters"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-base text-[#222222]">Filters</h2>
          <span className="w-6" />
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Price range */}
          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-[#222222]">Price range</h3>
              <p className="text-sm text-[#717171]">Nightly prices before fees and taxes</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="rounded-xl border border-[#b0b0b0] px-3.5 py-2 focus-within:border-[#222222]">
                <span className="block text-[11px] font-medium text-[#717171]">
                  Minimum ($)
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="50"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full text-sm font-medium text-[#222222] focus:outline-none"
                />
              </label>
              <label className="rounded-xl border border-[#b0b0b0] px-3.5 py-2 focus-within:border-[#222222]">
                <span className="block text-[11px] font-medium text-[#717171]">
                  Maximum ($)
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="600"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full text-sm font-medium text-[#222222] focus:outline-none"
                />
              </label>
            </div>
          </section>

          <hr className="border-[#ebebeb]" />

          {/* Property type */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#222222]">Property type</h3>
            <div className="flex flex-wrap gap-2.5">
              {PROPERTY_TYPES.map((typeOption) => {
                const active = propertyType === typeOption;
                return (
                  <button
                    key={typeOption}
                    type="button"
                    onClick={() => setPropertyType(typeOption)}
                    className={`px-4 py-2 rounded-full border text-sm font-medium transition cursor-pointer ${
                      active
                        ? "bg-[#222222] text-white border-[#222222]"
                        : "bg-white text-[#222222] border-[#dddddd] hover:border-[#222222]"
                    }`}
                  >
                    {typeOption}
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#ebebeb]" />

          {/* Bedrooms */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#222222]">Bedrooms</h3>
            <div className="flex flex-wrap gap-2.5">
              {BEDROOM_OPTIONS.map((opt) => {
                const active = bedrooms === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setBedrooms(opt.value)}
                    className={`min-w-[56px] px-4 py-2 rounded-full border text-sm font-medium transition cursor-pointer ${
                      active
                        ? "bg-[#222222] text-white border-[#222222]"
                        : "bg-white text-[#222222] border-[#dddddd] hover:border-[#222222]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#ebebeb]" />

          {/* Amenities */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#222222]">Amenities</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {amenities.map((amenity) => {
                const checked = selectedAmenities.includes(amenity.id);
                return (
                  <button
                    key={amenity.id}
                    type="button"
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition cursor-pointer ${
                      checked
                        ? "border-[#222222] bg-[#f7f7f7] text-[#222222]"
                        : "border-[#dddddd] bg-white text-[#222222] hover:border-[#222222]"
                    }`}
                  >
                    <AmenityIcon name={amenity.icon} className="w-5 h-5 shrink-0" />
                    <span className="flex-1">{amenity.name}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                        checked
                          ? "bg-[#222222] border-[#222222] text-white"
                          : "border-[#b0b0b0]"
                      }`}
                    >
                      {checked ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-[#ebebeb] bg-white">
          <button
            type="button"
            onClick={handleClear}
            className="text-sm font-semibold underline text-[#222222] hover:text-black cursor-pointer"
          >
            Clear all
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#222222] px-6 py-3 text-sm font-semibold text-white hover:bg-black transition cursor-pointer"
          >
            Show places
          </button>
        </div>
      </form>
    </div>
  );
}
