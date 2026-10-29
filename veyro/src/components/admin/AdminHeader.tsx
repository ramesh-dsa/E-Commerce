"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Calendar as CalendarIcon, Check } from "lucide-react";
import type { OrderRecord } from "@/types";
import {
  AdminDateRangePicker,
  DateFilterSelection,
} from "./AdminDateRangePicker";

/**
 * Calculates deterministic executive greeting based on time of day
 * 04:00 - 11:59 -> "Good morning"
 * 12:00 - 16:59 -> "Good afternoon"
 * 17:00 - 03:59 -> "Good evening"
 */
export function getTimeOfDayGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours >= 4 && hours < 12) {
    return "Good morning";
  }
  if (hours >= 12 && hours < 17) {
    return "Good afternoon";
  }
  return "Good evening";
}

interface AdminHeaderProps {
  greeting?: React.ReactNode;
  adminName?: string;
  subtitle?: string;
  currentFilter?: DateFilterSelection;
  onSelectFilter?: (filter: DateFilterSelection) => void;
  orders?: OrderRecord[];
  rightAction?: React.ReactNode;
  showDateFilter?: boolean;
}

export function AdminHeader({
  greeting,
  adminName = "Santhosh",
  subtitle = "Here's what's happening in your store today.",
  currentFilter,
  onSelectFilter,
  orders = [],
  rightAction,
  showDateFilter = true,
}: AdminHeaderProps) {
  const [timeGreeting, setTimeGreeting] = useState<string>("Good morning");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isQuickFilterOpen, setIsQuickFilterOpen] = useState(false);
  const quickFilterRef = useRef<HTMLDivElement>(null);

  // Sync greeting with real client-side local time on mount & keep updated
  useEffect(() => {
    setTimeGreeting(getTimeOfDayGreeting());
    const interval = setInterval(() => {
      setTimeGreeting(getTimeOfDayGreeting());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const resolvedGreeting =
    greeting !== undefined
      ? greeting
      : adminName
      ? `${timeGreeting}, ${adminName}`
      : timeGreeting;

  // Close quick filter on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (quickFilterRef.current && !quickFilterRef.current.contains(e.target as Node)) {
        setIsQuickFilterOpen(false);
      }
    }
    if (isQuickFilterOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isQuickFilterOpen]);

  // Standard preset ranges based on current date
  const quickPresets = React.useMemo(() => {
    const now = new Date();
    const formatIso = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };
    const formatDisplay = (d: Date) => {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const day = String(d.getDate()).padStart(2, "0");
      const m = months[d.getMonth()];
      const y = d.getFullYear();
      return `${day} ${m} ${y}`;
    };

    const todayIso = formatIso(now);
    const todayDisplay = formatDisplay(now);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthStartIso = formatIso(monthStart);
    const monthStartDisplay = formatDisplay(monthStart);

    const last7 = new Date(now);
    last7.setDate(now.getDate() - 6);
    const last7Iso = formatIso(last7);
    const last7Display = formatDisplay(last7);

    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const prevMonthStartIso = formatIso(prevMonthStart);
    const prevMonthEndIso = formatIso(prevMonthEnd);
    const prevMonthLabel = `${formatDisplay(prevMonthStart)} - ${formatDisplay(prevMonthEnd)}`;

    return [
      {
        label: "This month",
        filter: {
          type: "preset" as const,
          label: `This Month (${monthStartDisplay.slice(0, 6)} - ${todayDisplay})`,
          startDate: monthStartIso,
          endDate: todayIso,
        },
      },
      {
        label: "Last month",
        filter: {
          type: "preset" as const,
          label: prevMonthLabel,
          startDate: prevMonthStartIso,
          endDate: prevMonthEndIso,
        },
      },
      {
        label: "Last 7 days",
        filter: {
          type: "preset" as const,
          label: `Last 7 Days (${last7Display.slice(0, 6)} - ${todayDisplay})`,
          startDate: last7Iso,
          endDate: todayIso,
        },
      },
      {
        label: "All time (Till Date)",
        filter: {
          type: "all" as const,
          label: "All Time (Till Date)",
          startDate: "2026-01-01",
          endDate: todayIso,
        },
      },
    ];
  }, []);

  // Display label on the dropdown trigger pill
  const activeLabel = React.useMemo(() => {
    if (!currentFilter) return "This month";
    if (currentFilter.type === "all") return "All time";
    if (currentFilter.label.toLowerCase().includes("this month")) return "This month";
    if (currentFilter.label.toLowerCase().includes("sep")) return "Last month";
    if (currentFilter.label.toLowerCase().includes("7 days")) return "Last 7 days";
    if (currentFilter.label.toLowerCase().includes("today")) return "Today";
    return currentFilter.label.split("(")[0].trim() || "This month";
  }, [currentFilter]);

  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      {/* Left side: Greeting + Subtitle */}
      <div>
        <h1
          className="font-heading text-[24px] font-bold leading-tight tracking-[-0.01em] text-[var(--admin-text-primary)] sm:text-[28px]"
          suppressHydrationWarning
        >
          {resolvedGreeting}
        </h1>
        <p className="mt-1 text-[13px] font-normal text-[var(--admin-text-muted)]">
          {subtitle}
        </p>
      </div>

      {/* Right side: Range Select Dropdown Pill + Calendar Button */}
      {(showDateFilter || rightAction) && (
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {rightAction}

          {showDateFilter && (
            <>
              {/* Range select pill */}
              <div className="relative" ref={quickFilterRef}>
                <button
                  type="button"
                  onClick={() => setIsQuickFilterOpen(!isQuickFilterOpen)}
                  className="admin-focus flex cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 py-2 text-[13px] font-medium text-[var(--admin-text-primary)] transition-colors hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)]"
                  aria-expanded={isQuickFilterOpen}
                  aria-label="Select date range"
                >
                  <span>{activeLabel}</span>
                  <ChevronDown size={14} className="text-[var(--admin-text-muted)]" />
                </button>

                {isQuickFilterOpen && (
                  <div className="admin-popover absolute right-0 top-full z-50 mt-2 w-48 space-y-0.5 p-1.5 text-[13px]">
                    {quickPresets.map((preset) => {
                      const isSelected = activeLabel === preset.label;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            if (onSelectFilter) {
                              onSelectFilter(preset.filter);
                            }
                            setIsQuickFilterOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[var(--admin-surface-hover)] font-semibold text-[var(--admin-text-primary)]"
                              : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                          }`}
                        >
                          <span>{preset.label}</span>
                          {isSelected && <Check size={13} className="text-[var(--admin-success)]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Standalone Calendar button (opens full picker if wired) */}
              <div className="relative">
                {currentFilter && onSelectFilter ? (
                  <AdminDateRangePicker
                    currentFilter={currentFilter}
                    onSelectFilter={onSelectFilter}
                    orders={orders}
                    compact
                    customTriggerLabel=""
                    className="dark-trigger-mode"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                    className="admin-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                    aria-label="Open Calendar Picker"
                  >
                    <CalendarIcon size={15} />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}
