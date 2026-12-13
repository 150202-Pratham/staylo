"use client";

import { useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { createListing, updateListing, uploadListingPhoto } from "@/lib/api";
import type { Amenity, ListingDetail } from "@/lib/types";
import { AmenityIcon } from "./AmenityIcon";
import { useApp } from "./AppProvider";

interface ListingFormModalProps {
  open: boolean;
  onClose: () => void;
  amenities: Amenity[];
  editing: ListingDetail | null;
  onSaved: () => void;
}

const PROPERTY_TYPES = [
  "Entire home",
  "Apartment",
  "Cabin",
  "Villa",
  "Loft",
  "Cottage",
];

const CATEGORIES = [
  "Beachfront",
  "Cabins",
  "Amazing views",
  "Design",
  "Cityscape",
  "Countryside",
  "Trending",
  "Lakefront",
];

const CITY_PRESETS = [
  { city: "Lisbon", country: "Portugal", lat: 38.7223, lng: -9.1393 },
  { city: "Kyoto", country: "Japan", lat: 35.0116, lng: 135.7681 },
  { city: "New York", country: "United States", lat: 40.7128, lng: -74.006 },
  { city: "Santorini", country: "Greece", lat: 36.3932, lng: 25.4615 },
  { city: "Reykjavik", country: "Iceland", lat: 64.1466, lng: -21.9426 },
  { city: "Tulum", country: "Mexico", lat: 20.2114, lng: -87.4654 },
];

const SAMPLE_PHOTO_FALLBACK =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";

export function ListingFormModal({
  open,
  onClose,
  amenities,
  editing,
  onSaved,
}: ListingFormModalProps) {
  const { currentUser, showToast } = useApp();

  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [propertyType, setPropertyType] = useState(
    editing?.property_type ?? "Entire home"
  );
  const [category, setCategory] = useState(editing?.category ?? "Design");
  const [city, setCity] = useState(editing?.city ?? "Lisbon");
  const [country, setCountry] = useState(editing?.country ?? "Portugal");
  const [lat, setLat] = useState(String(editing?.lat ?? 38.7223));
  const [lng, setLng] = useState(String(editing?.lng ?? -9.1393));
  const [pricePerNight, setPricePerNight] = useState(
    String(editing?.price_per_night ?? 185)
  );
  const [cleaningFee, setCleaningFee] = useState(
    String(editing?.cleaning_fee ?? 45)
  );
  const [maxGuests, setMaxGuests] = useState(String(editing?.max_guests ?? 4));
  const [bedrooms, setBedrooms] = useState(String(editing?.bedrooms ?? 2));
  const [beds, setBeds] = useState(String(editing?.beds ?? 2));
  const [baths, setBaths] = useState(String(editing?.baths ?? 1.5));
  const [photos, setPhotos] = useState<string[]>(
    editing && editing.photos.length > 0
      ? editing.photos.map((p) => p.url)
      : [SAMPLE_PHOTO_FALLBACK]
  );
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<number[]>(
    editing ? editing.amenities.map((a) => a.id) : [1, 2, 14]
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleAddPhotoUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    setPhotos((prev) => [...prev, trimmed]);
    setNewPhotoUrl("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    setUploading(true);
    try {
      const res = await uploadListingPhoto(file, currentUser.id);
      setPhotos((prev) => [...prev, res.url]);
      showToast("Photo uploaded", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const toggleAmenity = (id: number) => {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (photos.length === 0) {
      setError("Please add at least one photo URL or upload an image");
      return;
    }

    setSaving(true);
    setError(null);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      property_type: propertyType,
      category,
      city: city.trim(),
      country: country.trim(),
      lat: Number(lat) || 0,
      lng: Number(lng) || 0,
      price_per_night: Number(pricePerNight),
      cleaning_fee: Number(cleaningFee) || 0,
      max_guests: Number(maxGuests),
      bedrooms: Number(bedrooms),
      beds: Number(beds),
      baths: Number(baths),
      photos,
      amenity_ids: selectedAmenities,
    };

    try {
      if (editing) {
        await updateListing(editing.id, payload, currentUser.id);
        showToast("Listing updated", "success");
      } else {
        await createListing(payload, currentUser.id);
        showToast("Listing published!", "success");
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-3xl bg-white sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebebeb]">
          <h2 className="font-bold text-lg text-[#222222]">
            {editing ? "Edit listing" : "Create a new listing"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#f7f7f7]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 text-sm">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-rose-700">
              {error}
            </div>
          )}

          {/* Basics */}
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="font-semibold text-[#222222]">Listing title</span>
              <input
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunlit Alfama Terraced Loft"
                className="w-full rounded-xl border border-[#dddddd] px-3.5 py-2.5 focus:border-[#222222] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#222222]">Description</span>
              <textarea
                required
                minLength={20}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the space, neighborhood, and highlights..."
                className="w-full rounded-xl border border-[#dddddd] px-3.5 py-2.5 focus:border-[#222222] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="font-semibold text-[#222222]">Property type</span>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3.5 py-2.5 bg-white focus:border-[#222222] focus:outline-none"
                >
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#222222]">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3.5 py-2.5 bg-white focus:border-[#222222] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-3 pt-2 border-t border-[#ebebeb]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#222222]">Location</span>
              <div className="flex flex-wrap gap-1.5">
                {CITY_PRESETS.map((preset) => (
                  <button
                    key={preset.city}
                    type="button"
                    onClick={() => {
                      setCity(preset.city);
                      setCountry(preset.country);
                      setLat(String(preset.lat));
                      setLng(String(preset.lng));
                    }}
                    className="rounded-full bg-[#f7f7f7] px-2.5 py-1 text-xs font-medium hover:bg-[#ebebeb] cursor-pointer"
                  >
                    {preset.city}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">City</span>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Country</span>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Latitude</span>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Longitude</span>
                <input
                  type="number"
                  step="any"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Pricing & Capacity */}
          <div className="space-y-3 pt-2 border-t border-[#ebebeb]">
            <span className="block font-semibold text-[#222222]">
              Pricing & Capacity
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Nightly price ($)</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={pricePerNight}
                  onChange={(e) => setPricePerNight(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Cleaning fee ($)</span>
                <input
                  type="number"
                  min={0}
                  value={cleaningFee}
                  onChange={(e) => setCleaningFee(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Max guests</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={30}
                  value={maxGuests}
                  onChange={(e) => setMaxGuests(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Bedrooms</span>
                <input
                  type="number"
                  required
                  min={0}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Beds</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={beds}
                  onChange={(e) => setBeds(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#717171]">Baths</span>
                <input
                  type="number"
                  required
                  min={0.5}
                  step="0.5"
                  value={baths}
                  onChange={(e) => setBaths(e.target.value)}
                  className="w-full rounded-xl border border-[#dddddd] px-3 py-2 focus:border-[#222222] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Photos */}
          <div className="space-y-3 pt-2 border-t border-[#ebebeb]">
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold text-[#222222]">
                Photos ({photos.length})
              </span>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#dddddd] px-3 py-1.5 text-xs font-semibold hover:border-[#222222] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Uploading..." : "Upload image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Paste image URL (https://...)"
                className="flex-1 rounded-xl border border-[#dddddd] px-3.5 py-2 focus:border-[#222222] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="inline-flex items-center gap-1 rounded-xl bg-[#222222] px-4 py-2 text-xs font-semibold text-white hover:bg-black cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative group aspect-[4/3] rounded-xl overflow-hidden bg-[#f7f7f7] border border-[#ebebeb]"
                >
                  <img
                    src={url}
                    alt={`Photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-1.5 right-1.5 w-7 h-7 sm:w-6 sm:h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Cover
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-3 pt-2 border-t border-[#ebebeb]">
            <span className="block font-semibold text-[#222222]">Amenities</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {amenities.map((amenity) => {
                const checked = selectedAmenities.includes(amenity.id);
                return (
                  <button
                    key={amenity.id}
                    type="button"
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                      checked
                        ? "border-[#222222] bg-[#f7f7f7] text-[#222222]"
                        : "border-[#dddddd] text-[#717171] hover:border-[#222222]"
                    }`}
                  >
                    <AmenityIcon name={amenity.icon} className="w-4 h-4 shrink-0" />
                    <span className="leading-tight">{amenity.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#ebebeb] bg-white">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#dddddd] px-5 py-2.5 text-sm font-semibold text-[#222222]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#ff385c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#e00b41] disabled:opacity-50 cursor-pointer"
          >
            {saving
              ? "Saving..."
              : editing
              ? "Save changes"
              : "Publish listing"}
          </button>
        </div>
      </form>
    </div>
  );
}
