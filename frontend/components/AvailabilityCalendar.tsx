"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toIsoDate, todayIso } from "@/lib/format";

interface AvailabilityCalendarProps {
  unavailableDates: string[];
  checkIn: string;
  checkOut: string;
  onChangeDates: (nextCheckIn: string, nextCheckOut: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function addMonths(year: number, monthIndex: number, delta: number): { year: number; month: number } {
  const dt = new Date(year, monthIndex + delta, 1);
  return { year: dt.getFullYear(), month: dt.getMonth() };
}

function buildMonthGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(toIsoDate(new Date(year, monthIndex, d)));
  }
  return cells;
}

export function AvailabilityCalendar({
  unavailableDates,
  checkIn,
  checkOut,
  onChangeDates,
}: AvailabilityCalendarProps) {
  const now = new Date();
  const [baseMonth, setBaseMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });

  const today = todayIso();
  const unavailableSet = useMemo(() => new Set(unavailableDates), [unavailableDates]);

  const monthOne = baseMonth;
  const monthTwo = addMonths(baseMonth.year, baseMonth.month, 1);

  const hasBlockedNightInRange = (startIso: string, endIso: string): boolean => {
    for (const night of unavailableDates) {
      if (night >= startIso && night < endIso) return true;
    }
    return false;
  };

  const handleDayClick = (iso: string) => {
    if (iso < today) return;

    // Starting a new selection when none selected, both selected, or clicking <= checkIn
    if (!checkIn || (checkIn && checkOut) || iso <= checkIn) {
      if (unavailableSet.has(iso)) return;
      onChangeDates(iso, "");
      return;
    }

    // Completing [checkIn, iso) — half-open: iso itself can be another booking's check-in
    if (hasBlockedNightInRange(checkIn, iso)) {
      if (!unavailableSet.has(iso)) {
        onChangeDates(iso, "");
      }
      return;
    }
    onChangeDates(checkIn, iso);
  };

  const renderMonth = (year: number, month: number, hideOnMobile = false) => {
    const label = new Date(year, month, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
    const cells = buildMonthGrid(year, month);

    return (
      <div className={hideOnMobile ? "hidden md:block" : "block"}>
        <div className="text-center font-semibold text-sm text-[#222222] mb-4">
          {label}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center text-[11px] font-semibold text-[#717171] mb-2">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((iso, idx) => {
            if (!iso) return <div key={`empty-${idx}`} />;

            const isPast = iso < today;
            const isBookedNight = unavailableSet.has(iso);
            const canBeCheckout =
              Boolean(checkIn && !checkOut && iso > checkIn && !hasBlockedNightInRange(checkIn, iso));
            const disabled = isPast || (isBookedNight && !canBeCheckout);

            const isStart = iso === checkIn;
            const isEnd = iso === checkOut;
            const isInRange = Boolean(checkIn && checkOut && iso > checkIn && iso < checkOut);

            const dayNum = Number(iso.split("-")[2]);

            return (
              <div
                key={iso}
                className={`flex items-center justify-center ${
                  isInRange ? "bg-[#f7f7f7]" : ""
                } ${isStart && checkOut ? "bg-gradient-to-r from-transparent to-[#f7f7f7]" : ""} ${
                  isEnd ? "bg-gradient-to-l from-transparent to-[#f7f7f7]" : ""
                }`}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(iso)}
                  title={
                    isBookedNight && !canBeCheckout
                      ? "Unavailable"
                      : canBeCheckout && isBookedNight
                      ? "Available for check-out"
                      : undefined
                  }
                  className={`w-10 h-10 rounded-full text-xs font-semibold flex items-center justify-center transition ${
                    isStart || isEnd
                      ? "bg-[#222222] text-white"
                      : disabled
                      ? "text-[#b0b0b0] line-through cursor-not-allowed"
                      : "text-[#222222] hover:border hover:border-[#222222] cursor-pointer"
                  }`}
                >
                  {dayNum}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const canGoPrev =
    baseMonth.year > now.getFullYear() ||
    (baseMonth.year === now.getFullYear() && baseMonth.month > now.getMonth());

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => setBaseMonth((prev) => addMonths(prev.year, prev.month, -1))}
          className="p-2 rounded-full hover:bg-[#f7f7f7] disabled:opacity-30 cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-xs text-[#717171]">
          {checkIn && !checkOut
            ? "Select check-out date"
            : checkIn && checkOut
            ? "Dates selected"
            : "Select check-in date"}
        </div>
        <button
          type="button"
          onClick={() => setBaseMonth((prev) => addMonths(prev.year, prev.month, 1))}
          className="p-2 rounded-full hover:bg-[#f7f7f7] cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {renderMonth(monthOne.year, monthOne.month, false)}
        {renderMonth(monthTwo.year, monthTwo.month, true)}
      </div>

      {(checkIn || checkOut) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onChangeDates("", "")}
            className="text-xs font-semibold underline text-[#222222] hover:text-black cursor-pointer"
          >
            Clear dates
          </button>
        </div>
      )}
    </div>
  );
}
