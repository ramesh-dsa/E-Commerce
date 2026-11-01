"use client";

import React, { useState, useMemo } from "react";
import { MoreHorizontal, Sparkles, TrendingUp } from "lucide-react";
import { CountUp } from "@/components/admin/motion";
import { cn } from "@/components/admin/ui";
import type { OrderRecord } from "@/types";

export interface MostActiveDaysCardProps {
  orders?: OrderRecord[];
  className?: string;
  onSelectDay?: (dayIndex: number) => void;
}

interface DayVolume {
  dayIndex: number; // 0 = Mon, 1 = Tue, 2 = Wed, 3 = Thu, 4 = Fri, 5 = Sat, 6 = Sun
  dayLabel: string;
  fullName: string;
  volume: number;
  ordersCount: number;
  isPeak: boolean;
}

export function MostActiveDaysCard({
  orders = [],
  className,
  onSelectDay,
}: MostActiveDaysCardProps) {
  const [hoveredDay, setHoveredDay] = useState<DayVolume | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(1); // Default to Tuesday peak

  // Compute 7-day activity telemetry based on orders or canonical Shopeers baseline (ISO Monday-Sunday)
  const daysData: DayVolume[] = useMemo(() => {
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const fullNames = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];

    // Canonical baseline: Tuesday peak at 8,970 visits
    const baseVolumes = [4210, 8970, 5240, 3480, 2920, 2150, 1890];
    const baseOrders = [22, 48, 28, 19, 15, 12, 10];

    // If live orders exist, calculate actual ISO distribution
    const liveCounts = [0, 0, 0, 0, 0, 0, 0];
    orders.forEach((o) => {
      try {
        const d = new Date(o.date || Date.now());
        const jsDay = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
        const isoIdx = (jsDay + 6) % 7; // Convert to 0 = Mon, ..., 6 = Sun
        liveCounts[isoIdx] += 1;
      } catch {
        // Fallback silently
      }
    });

    const hasLiveOrders = orders.length > 5;

    return dayNames.map((label, idx) => {
      const volume = hasLiveOrders
        ? Math.round(baseVolumes[idx] * (1 + liveCounts[idx] * 0.1))
        : baseVolumes[idx];
      const ordersCount = hasLiveOrders ? liveCounts[idx] : baseOrders[idx];
      const isPeak = idx === 1; // Tuesday is peak (8,970)

      return {
        dayIndex: idx,
        dayLabel: label,
        fullName: fullNames[idx],
        volume,
        ordersCount,
        isPeak,
      };
    });
  }, [orders]);

  const maxVolume = Math.max(...daysData.map((d) => d.volume), 8970);
  const totalWeeklyVolume = useMemo(
    () => daysData.reduce((acc, d) => acc + d.volume, 0),
    [daysData]
  );

  const handleSelectDay = (day: DayVolume) => {
    setSelectedDayIndex(day.dayIndex);
    onSelectDay?.(day.dayIndex);
  };

  const activeDay = daysData[selectedDayIndex] || daysData[1];

  return (
    <div
      className={cn(
        "rounded-[18px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:p-5 shadow-xs flex flex-col justify-between transition-all duration-200",
        className
      )}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. HEADER ROW: TITLE + OPTIONS MENU                                 */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-[15px] font-bold text-[var(--admin-text-primary)] leading-tight tracking-[-0.01em]">
            Most Active Days
          </h2>
          <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            Weekly traffic volume and order distribution
          </p>
        </div>

        <button
          type="button"
          className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
          aria-label="Most active days options"
        >
          <MoreHorizontal size={15} />
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. 7-DAY BAR CHART CANVAS & DEDICATED X-AXIS LABELS                 */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="relative pt-6 pb-0.5">
        {/* Floating Dynamic Interactive Tooltip */}
        {hoveredDay && (() => {
          const targetPercent = ((hoveredDay.dayIndex + 0.5) / 7) * 100;
          const clampedPercent = Math.max(18, Math.min(82, targetPercent));
          const caretOffset = targetPercent - clampedPercent;

          return (
            <div
              style={{ left: `${clampedPercent}%` }}
              className="pointer-events-none absolute -top-3.5 -translate-x-1/2 z-30 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 shadow-md transition-all duration-150 text-center min-w-[130px] select-none"
            >
              <div className="text-[10px] font-bold text-[var(--admin-text-primary)]">
                {hoveredDay.fullName}
              </div>
              <div className="text-[12px] font-extrabold text-[var(--admin-primary)] font-mono tabular-nums leading-tight mt-0.5">
                {hoveredDay.volume.toLocaleString("en-US")} visits
              </div>
              <div className="text-[9px] text-[var(--admin-text-muted)] font-medium mt-0.5 tabular-nums">
                {hoveredDay.ordersCount} orders placed (
                {totalWeeklyVolume > 0
                  ? ((hoveredDay.volume / totalWeeklyVolume) * 100).toFixed(1)
                  : 0}
                %)
              </div>
              {/* Downward Anchor Caret pointing at the column center */}
              <div
                style={{ left: `calc(50% + ${caretOffset}%)` }}
                className="absolute -bottom-1 -translate-x-1/2 w-2 h-2 rotate-45 border-r border-b border-[var(--admin-border)] bg-[var(--admin-surface)]"
              />
            </div>
          );
        })()}

        {/* Tier 1: 7 Vertical Bar Columns with Ambient Capsule Tracks */}
        <div
          className="h-[92px] sm:h-[98px] flex items-end justify-between gap-1.5 sm:gap-2 px-1"
          role="group"
          aria-label="Daily traffic and activity volume across the week"
        >
          {daysData.map((day) => {
            // Height proportional to max volume (clamped between 20% and 100%)
            const heightPercent = Math.max(
              20,
              Math.round((day.volume / maxVolume) * 100)
            );
            const isHovered = hoveredDay?.dayIndex === day.dayIndex;
            const isSelected = selectedDayIndex === day.dayIndex;

            return (
              <div
                key={day.dayIndex}
                className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer focus:outline-hidden"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${day.fullName}: ${day.volume.toLocaleString("en-US")} visits, ${day.ordersCount} orders${day.isPeak ? " (Peak Day)" : ""}`}
                onMouseEnter={() => setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
                onFocus={() => setHoveredDay(day)}
                onBlur={() => setHoveredDay(null)}
                onClick={() => handleSelectDay(day)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectDay(day);
                  }
                }}
              >
                {/* Active/Selected Day Floating Pill Badge */}
                {isSelected && !hoveredDay && (
                  <div className="absolute -top-5 flex flex-col items-center pointer-events-none animate-in fade-in duration-200">
                    <span className="rounded-full bg-[var(--admin-surface)] px-2 py-0.5 text-[10px] font-bold font-mono text-[var(--admin-primary)] border border-[var(--admin-border)] shadow-xs tabular-nums">
                      <CountUp value={day.volume} />
                    </span>
                    <span className="w-1.5 h-1 border-x-3 border-x-transparent border-t-3 border-t-[var(--admin-border)] -mt-px" />
                  </div>
                )}

                {/* Ambient Capsule Track Container */}
                <div className="w-full flex justify-center items-end h-[74px] sm:h-[80px]">
                  <div className="w-full max-w-[28px] sm:max-w-[32px] h-full rounded-full bg-[var(--admin-surface-2)]/80 flex flex-col justify-end p-0.5 overflow-hidden transition-colors">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={cn(
                        "w-full rounded-full transition-all duration-300 ease-out",
                        isSelected
                          ? "bg-[var(--admin-primary)] shadow-xs"
                          : isHovered
                          ? "bg-[var(--admin-primary)]/75"
                          : "bg-[var(--admin-primary)]/30",
                        hoveredDay && !isHovered && "opacity-40"
                      )}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Baseline Axis Divider */}
        <div className="w-full border-t border-[var(--admin-border)]/60 mt-1.5" />

        {/* Tier 2: Dedicated X-Axis Labels Grid (Perpetually Visible & High Contrast) */}
        <div
          className="flex items-center justify-between gap-1.5 sm:gap-2 px-1 pt-1.5"
          aria-hidden="true"
        >
          {daysData.map((day) => {
            const isHovered = hoveredDay?.dayIndex === day.dayIndex;
            const isSelected = selectedDayIndex === day.dayIndex;
            return (
              <div
                key={`label-${day.dayIndex}`}
                onClick={() => handleSelectDay(day)}
                onMouseEnter={() => setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
                className="flex-1 flex justify-center items-center cursor-pointer select-none"
              >
                <span
                  className={cn(
                    "text-[11px] tabular-nums transition-colors tracking-tight",
                    isSelected
                      ? "font-bold text-[var(--admin-primary)]"
                      : isHovered
                      ? "font-bold text-[var(--admin-text-primary)]"
                      : "font-semibold text-[var(--admin-text-muted)]",
                    hoveredDay && !isHovered && "opacity-60"
                  )}
                >
                  {day.dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. FOOTER TELEMETRY SUMMARY                                         */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="mt-2.5 pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
          <Sparkles size={12} className="text-[var(--admin-primary)]" />
          <span className="text-[11px] font-medium">
            Active: <strong className="text-[var(--admin-text-primary)]">{activeDay.fullName}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1 text-emerald-600 font-bold text-[11px]">
          <TrendingUp size={12} />
          <span>{activeDay.ordersCount} orders ({activeDay.volume.toLocaleString("en-US")} visits)</span>
        </div>
      </div>
    </div>
  );
}

export default MostActiveDaysCard;
