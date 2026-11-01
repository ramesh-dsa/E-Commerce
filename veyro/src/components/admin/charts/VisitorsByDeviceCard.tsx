"use client";

import React, { useState } from "react";
import { Smartphone, Laptop, Tablet, MoreHorizontal, TrendingUp } from "lucide-react";
import { CountUp } from "@/components/admin/motion";
import { cn } from "@/components/admin/ui";

export interface VisitorsByDeviceCardProps {
  className?: string;
  totalVisitors?: number;
}

interface DeviceMetric {
  id: "mobile" | "desktop" | "tablet";
  name: string;
  share: number;
  count: number;
  growth: number;
  color: string;
  dashLength: number;
  startAngle: number;
  icon: typeof Smartphone;
}

export function VisitorsByDeviceCard({
  className,
  totalVisitors = 16431,
}: VisitorsByDeviceCardProps) {
  const [activeDevice, setActiveDevice] = useState<"mobile" | "desktop" | "tablet" | null>(null);

  // Circumference for r=38 is 2 * PI * 38 = 238.761px
  // Refined 7.5px precision stroke with 2.5px uniform visual gaps (strokeWidth = 7.5px)
  // Round caps extend by 3.75px on each end (7.5px per slice). Total cap extension = 22.5px.
  // Visual gaps = 3 * 2.5px = 7.5px.
  // Net available dash perimeter = 238.761 - 30.0 = 208.761px (96.9% circle data coverage).
  // Mobile (58%): dashLength = 121.08px, startAngle = -82.46° (visual span = 193.87° -> true dominant majority)
  // Desktop (32%): dashLength = 66.80px, startAngle = 115.18° (visual span = 112.03° -> authoritative one-third)
  // Tablet (10%): dashLength = 20.88px, startAngle = 230.98° (visual span = 42.79° -> crisp proportional cap)
  const deviceMetrics: DeviceMetric[] = [
    {
      id: "mobile",
      name: "Mobile",
      share: 58,
      count: Math.round(totalVisitors * 0.58),
      growth: 14.2,
      color: "#3B5BFD",
      dashLength: 121.08,
      startAngle: -82.46,
      icon: Smartphone,
    },
    {
      id: "desktop",
      name: "Desktop",
      share: 32,
      count: Math.round(totalVisitors * 0.32),
      growth: 8.6,
      color: "#10B981",
      dashLength: 66.80,
      startAngle: 115.18,
      icon: Laptop,
    },
    {
      id: "tablet",
      name: "Tablet",
      share: 10,
      count: Math.round(totalVisitors * 0.1),
      growth: -2.1,
      color: "#94A3B8",
      dashLength: 20.88,
      startAngle: 230.98,
      icon: Tablet,
    },
  ];

  const highlightedItem = activeDevice
    ? deviceMetrics.find((d) => d.id === activeDevice)
    : null;

  return (
    <div
      className={cn(
        "rounded-[20px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 sm:p-7 shadow-xs flex flex-col justify-between transition-all duration-200 h-full",
        className
      )}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. HEADER STRIP                                                     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between pb-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-bold text-[var(--admin-text-primary)] leading-tight tracking-[-0.01em]">
              Visitors by Device
            </h2>
            <span className="rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-[10px] font-bold text-[var(--admin-primary)] border border-blue-200/60 dark:border-blue-800/40">
              Device Share
            </span>
          </div>
          <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            Traffic distribution across mobile, desktop, and tablet
          </p>
        </div>

        <button
          type="button"
          className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
          aria-label="More options"
        >
          <MoreHorizontal size={15} />
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. HERO SEGMENTED RADIAL DONUT GAUGE                                */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="relative py-2.5 flex flex-col items-center justify-center">
        <div className="relative w-[168px] h-[168px] flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {/* Background Track */}
            <circle
              cx="50"
              cy="50"
              r="38"
              fill="none"
              stroke="var(--admin-surface-2)"
              strokeWidth="7.5"
              opacity="0.6"
            />

            {/* Device Segments */}
            {deviceMetrics.map((device) => {
              const isHovered = activeDevice === device.id;
              const isAnyHovered = activeDevice !== null;

              return (
                <circle
                  key={device.id}
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke={device.color}
                  strokeWidth={isHovered ? "9.5" : "7.5"}
                  strokeDasharray={`${device.dashLength} 240`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                  transform={`rotate(${device.startAngle} 50 50)`}
                  className={cn(
                    "transition-all duration-200 cursor-pointer",
                    isAnyHovered && !isHovered && "opacity-35"
                  )}
                  onMouseEnter={() => setActiveDevice(device.id)}
                  onMouseLeave={() => setActiveDevice(null)}
                />
              );
            })}
          </svg>

          {/* Center Metric Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none">
            {highlightedItem ? (
              <>
                <span className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider leading-none">
                  {highlightedItem.name}
                </span>
                <span
                  className="font-heading text-[22px] font-bold tabular-nums leading-tight tracking-tight my-0.5"
                  style={{ color: highlightedItem.color }}
                >
                  {highlightedItem.share}%
                </span>
                <span className="text-[10px] text-[var(--admin-text-muted)] tabular-nums">
                  {highlightedItem.count.toLocaleString("en-US")} visits
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider leading-none">
                  Total Visits
                </span>
                <span className="font-heading text-[22px] font-bold text-[var(--admin-text-primary)] tabular-nums leading-tight tracking-tight my-0.5">
                  <CountUp value={totalVisitors} />
                </span>
                <div
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 border border-emerald-200/60 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold tabular-nums shadow-2xs"
                  aria-label="Visitor growth: 18.2% increase versus previous period"
                >
                  <TrendingUp size={10} strokeWidth={2.6} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>+18.2%</span>
                  <span className="text-emerald-600/75 dark:text-emerald-400/75 text-[9px] font-medium">
                    vs prev
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. MODERN INTEGRATED TELEMETRY COLUMNS (Rule 13: Zero Nested Cards) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 divide-x divide-[var(--admin-border)]/60 pt-3 border-t border-[var(--admin-border)]/70">
        {deviceMetrics.map((device, idx) => {
          const Icon = device.icon;
          const isHovered = activeDevice === device.id;
          const isAnyHovered = activeDevice !== null;

          return (
            <div
              key={device.id}
              role="button"
              tabIndex={0}
              aria-label={`${device.name}: ${device.share}% share, ${device.count.toLocaleString("en-US")} visits`}
              onMouseEnter={() => setActiveDevice(device.id)}
              onMouseLeave={() => setActiveDevice(null)}
              onFocus={() => setActiveDevice(device.id)}
              onBlur={() => setActiveDevice(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveDevice(activeDevice === device.id ? null : device.id);
                }
              }}
              className={cn(
                "group relative flex flex-col items-center justify-between py-1 transition-all duration-200 cursor-pointer select-none focus:outline-hidden",
                idx === 0 ? "pr-2" : idx === 1 ? "px-2" : "pl-2",
                isAnyHovered && !isHovered && "opacity-50"
              )}
            >
              {/* Device Name + Indicator Dot */}
              <div className="flex items-center justify-center gap-1.5 mb-1.5">
                <span
                  className={cn(
                    "w-2 h-2 rounded-full shrink-0 transition-transform duration-200",
                    isHovered && "scale-125"
                  )}
                  style={{ backgroundColor: device.color }}
                />
                <span className="text-[11px] font-medium text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors">
                  {device.name}
                </span>
              </div>

              {/* Share Percentage */}
              <div className="font-heading font-extrabold text-[15px] sm:text-[16px] text-[var(--admin-text-primary)] tabular-nums leading-none tracking-tight">
                {device.share}%
              </div>

              {/* Growth Metric */}
              <div
                className={cn(
                  "text-[10px] font-semibold mt-1 tabular-nums flex items-center justify-center gap-0.5",
                  device.growth >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                )}
              >
                <span>{device.growth >= 0 ? `+${device.growth}%` : `${device.growth}%`}</span>
              </div>

              {/* Baseline Indicator Accent Bar */}
              <div className="mt-2.5 h-[2.5px] w-full rounded-full overflow-hidden bg-[var(--admin-surface-2)]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    isHovered ? "opacity-100" : "opacity-75 group-hover:opacity-100"
                  )}
                  style={{
                    width: isHovered ? "100%" : `${device.share}%`,
                    backgroundColor: device.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VisitorsByDeviceCard;
