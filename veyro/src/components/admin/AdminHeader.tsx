"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Calendar as CalendarIcon,
  Check,
  Bell,
  Sun,
  Moon,
  Plus,
  Download,
  LayoutGrid,
  X,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  FileSpreadsheet,
  Printer,
  Sparkles,
} from "lucide-react";

import type { OrderRecord, Product } from "@/types";
import type { CustomSection } from "@/context/CustomSectionsContext";
import type { AdminNotificationItem, TopProductItem } from "@/types/admin";
import {
  AdminDateRangePicker,
  DateFilterSelection,
} from "./AdminDateRangePicker";
import { AdminCommandPalette } from "./search/AdminCommandPalette";
import {
  downloadAllOrdersCSV,
  downloadAllProductsCSV,
  printOrDownloadOrderSlip,
} from "@/utils/adminExports";
import { cn } from "./ui";

/**
 * Calculates deterministic executive greeting based on time of day
 */
export function getTimeOfDayGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours >= 4 && hours < 12) return "Good morning";
  if (hours >= 12 && hours < 17) return "Good afternoon";
  return "Good evening";
}

function NotificationIconBadge({ type }: { type: AdminNotificationItem["type"] }) {
  switch (type) {
    case "return_request":
      return (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] mt-0.5"
          aria-hidden="true"
        >
          <RotateCcw size={15} strokeWidth={2.2} />
        </div>
      );
    case "order_delivered":
      return (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--admin-success-soft)] text-[var(--admin-success)] mt-0.5"
          aria-hidden="true"
        >
          <CheckCircle2 size={15} strokeWidth={2.2} />
        </div>
      );
    case "low_stock":
      return (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] mt-0.5"
          aria-hidden="true"
        >
          <AlertTriangle size={15} strokeWidth={2.2} />
        </div>
      );
    case "new_order":
      return (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--admin-info-soft)] text-[var(--admin-info)] mt-0.5"
          aria-hidden="true"
        >
          <ShoppingBag size={15} strokeWidth={2.2} />
        </div>
      );
    default:
      return (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] mt-0.5"
          aria-hidden="true"
        >
          <Bell size={15} strokeWidth={2.2} />
        </div>
      );
  }
}

export interface AdminHeaderProps {
  // Page Title & Context
  title?: string;
  subtitle?: string;
  adminName?: string;

  // Search & Command Palette
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  orders?: OrderRecord[];
  products?: Product[];
  sections?: CustomSection[];
  topProducts?: TopProductItem[];
  onSelectOrder?: (order: OrderRecord) => void;
  pendingReturnsCount?: number;

  // Date Filtering
  currentFilter?: DateFilterSelection;
  onSelectFilter?: (filter: DateFilterSelection) => void;
  showDateFilter?: boolean;

  // Notifications
  notifications?: AdminNotificationItem[];
  unreadNotifCount?: number;
  onMarkAllRead?: () => void;
  onToggleRead?: (id: string) => void;
  onDismissNotif?: (id: string) => void;
  onClearAllNotifs?: () => void;
  onNotifClick?: (notif: AdminNotificationItem) => void;

  // Actions
  onOpenWidgetDrawer?: () => void;
  rightAction?: React.ReactNode;
}

export function AdminHeader({
  title = "Dashboard",
  subtitle = "Sales, orders, and inventory velocity at a glance.",
  adminName = "Santhosh",
  searchQuery = "",
  setSearchQuery,
  orders = [],
  products = [],
  sections = [],
  topProducts = [],
  onSelectOrder,
  pendingReturnsCount = 0,
  currentFilter,
  onSelectFilter,
  showDateFilter = true,
  notifications = [],
  unreadNotifCount = 0,
  onMarkAllRead,
  onToggleRead,
  onDismissNotif,
  onClearAllNotifs,
  onNotifClick,
  onOpenWidgetDrawer,
  rightAction,
}: AdminHeaderProps) {
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState(false);
  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return next;
    });
  };

  // Notification popover state & filter
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");
  const notifRef = useRef<HTMLDivElement>(null);

  // Export dropdown state
  const [isExportOpen, setIsExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setIsNotifOpen(false);
      }
      if (exportRef.current && !exportRef.current.contains(target)) {
        setIsExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered notifications
  const filteredNotifications = useMemo(() => {
    if (notifFilter === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, notifFilter]);



  // Display label on the dropdown trigger pill
  const activeLabel = useMemo(() => {
    if (!currentFilter) return "This month";
    if (currentFilter.type === "all") return "All time";
    if (currentFilter.label.toLowerCase().includes("today")) return "Today";
    if (currentFilter.label.toLowerCase().includes("7 days")) return "Last 7 days";
    if (currentFilter.label.toLowerCase().includes("this month")) return "This month";
    if (currentFilter.label.toLowerCase().includes("sep") || currentFilter.label.toLowerCase().includes("last month")) return "Last month";
    return currentFilter.label.split("(")[0].trim() || "This month";
  }, [currentFilter]);

  // Formatted date interval for secondary label
  const formattedRangeInterval = useMemo(() => {
    if (!currentFilter || currentFilter.type === "all") return "All Available Data";
    if (currentFilter.startDate && currentFilter.endDate) {
      return `${currentFilter.startDate} — ${currentFilter.endDate}`;
    }
    return currentFilter.label;
  }, [currentFilter]);

  return (
    <div className="space-y-4 mb-6">
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TIER 1: OMNIPRESENT TOP UTILITY BAR                                  */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-3.5">
        {/* Left: Global Search Command Palette Input */}
        <div className="w-full md:flex-1 md:max-w-lg lg:max-w-xl xl:max-w-2xl">
          {setSearchQuery ? (
            <AdminCommandPalette
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              orders={orders}
              products={products}
              sections={sections}
              onSelectOrder={onSelectOrder}
              pendingReturnsCount={pendingReturnsCount}
            />
          ) : (
            <div className="relative w-full">
              <input
                type="text"
                readOnly
                placeholder="Search anything... ⌘K"
                className="w-full h-10 pl-10 pr-9 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text-primary)] cursor-pointer hover:border-[var(--admin-border-hover)] transition-colors shadow-xs"
              />
            </div>
          )}
        </div>

        {/* Right: Theme Toggle, Notifications, Admin Profile */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end shrink-0">
          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)] transition-colors shadow-xs"
            aria-label="Toggle theme mode"
          >
            {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {/* Notifications Bell with Unread Badge & Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="group relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)] transition-colors shadow-xs"
              aria-label="View notifications"
              aria-expanded={isNotifOpen}
            >
              <div className="relative inline-flex items-center justify-center">
                <Bell
                  size={17}
                  strokeWidth={2.1}
                  className="transition-transform group-hover:scale-105 motion-reduce:group-hover:scale-100"
                />
                {unreadNotifCount > 0 && (
                  <span
                    className={cn(
                      "absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow-xs tabular-nums leading-none pointer-events-none",
                      "bg-[var(--admin-primary)] ring-2 ring-[var(--admin-surface)] animate-in zoom-in-75 duration-150"
                    )}
                    aria-label={`${unreadNotifCount} unread notifications`}
                  >
                    {unreadNotifCount}
                  </span>
                )}
              </div>
            </button>

            {/* Notification Popover Dropdown */}
            {isNotifOpen && (
              <div
                className="admin-popover absolute right-0 top-full z-50 mt-2 w-80 sm:w-96 p-3 text-[13px] text-[var(--admin-text-primary)] rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl animate-in fade-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Popover Header */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold text-[var(--admin-text-primary)]">
                      Notifications
                    </span>
                    {unreadNotifCount > 0 ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200/50">
                        {unreadNotifCount} new
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/50">
                        All read
                      </span>
                    )}
                  </div>
                  {unreadNotifCount > 0 && onMarkAllRead && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-[11px] font-semibold text-[var(--admin-primary)] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setNotifFilter("all")}
                    className={cn(
                      "cursor-pointer rounded-[7px] px-2.5 py-1 text-[11px] font-medium transition-colors",
                      notifFilter === "all"
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-semibold"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    )}
                  >
                    All ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter("unread")}
                    className={cn(
                      "cursor-pointer rounded-[7px] px-2.5 py-1 text-[11px] font-medium transition-colors",
                      notifFilter === "unread"
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-semibold"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    )}
                  >
                    Unread ({unreadNotifCount})
                  </button>
                  {notifications.length > 0 && onClearAllNotifs && (
                    <button
                      type="button"
                      onClick={onClearAllNotifs}
                      className="ml-auto text-[11px] text-[var(--admin-text-muted)] hover:text-rose-600 font-medium cursor-pointer transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Notification Items List */}
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto admin-scroll pr-1">
                  {filteredNotifications.length === 0 ? (
                    <div className="py-7 text-center">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2 text-base">
                        <CheckCircle2 size={18} strokeWidth={2.2} />
                      </div>
                      <p className="font-semibold text-[var(--admin-text-primary)] text-xs">All caught up!</p>
                      <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                        {notifFilter === "unread"
                          ? "No unread notifications to display"
                          : "No notifications right now"}
                      </p>
                    </div>
                  ) : (
                    filteredNotifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onNotifClick?.(n)}
                        className={cn(
                          "group relative p-2.5 rounded-[10px] border flex items-start gap-2.5 cursor-pointer transition-all",
                          n.isRead
                            ? "bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                            : "bg-[var(--admin-canvas)] border-indigo-500/20 hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]"
                        )}
                      >
                        <NotificationIconBadge type={n.type} />

                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={cn(
                                "truncate leading-snug",
                                n.isRead
                                  ? "text-[var(--admin-text-muted)] font-medium"
                                  : "text-[var(--admin-text-primary)] font-bold"
                              )}
                            >
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-primary)] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] mt-0.5 leading-tight truncate text-[var(--admin-text-muted)]">
                            {n.subtitle}
                          </p>
                          <span className="text-[10px] text-[var(--admin-text-faint)] mt-1 block">
                            {n.timeAgo}
                          </span>
                        </div>

                        {/* Quick Action & Dismiss */}
                        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {onToggleRead && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleRead(n.id);
                              }}
                              title={n.isRead ? "Mark as unread" : "Mark as read"}
                              className="p-1 hover:bg-[var(--admin-surface-hover)] rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                            >
                              <span className="text-[11px] block font-mono">
                                {n.isRead ? "○" : "●"}
                              </span>
                            </button>
                          )}
                          {onDismissNotif && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDismissNotif(n.id);
                              }}
                              title="Dismiss notification"
                              className="p-1 hover:bg-rose-50 rounded text-[var(--admin-text-muted)] hover:text-rose-600 cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Popover Footer */}
                <div className="pt-2.5 mt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-[11px]">
                  <Link
                    href="/admin/orders"
                    onClick={() => setIsNotifOpen(false)}
                    className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-semibold flex items-center gap-1 hover:underline"
                  >
                    <span>View all orders</span>
                    <ChevronRight size={12} />
                  </Link>
                  <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">
                    VEYRO Admin
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Admin Profile Avatar Pill */}
          <div className="flex items-center gap-2.5 pl-1.5 cursor-pointer select-none">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white font-bold text-sm shadow-xs border border-white/10">
              <span>{adminName.charAt(0).toUpperCase()}</span>
              {/* Online pulse indicator */}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 ring-2 ring-[var(--admin-surface)]" />
              </span>
            </div>

            <div className="hidden sm:block text-left">
              <div className="font-heading text-xs font-bold text-[var(--admin-text-primary)] leading-tight">
                {adminName} S
              </div>
              <div className="text-[11px] font-medium text-[var(--admin-text-muted)] leading-tight">
                Admin
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TIER 2: DASHBOARD SUB-HEADER & EXECUTIVE CONTROL STRIP               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
        {/* Left: Confident Page Title & Subtitle */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--admin-text-primary)] leading-tight">
              {title}
            </h1>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[var(--admin-primary)] border border-blue-200/50">
              Live
            </span>
          </div>
          <p className="mt-1 text-[13px] font-normal text-[var(--admin-text-muted)]">
            {subtitle}
          </p>
        </div>

        {/* Right: Date Range Dropdown, + Add Widget, and Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* Unified Single Date Range & Preset Picker Component */}
          {showDateFilter && currentFilter && onSelectFilter && (
            <AdminDateRangePicker
              currentFilter={currentFilter}
              onSelectFilter={onSelectFilter}
              orders={orders}
              align="right"
              customTriggerLabel={activeLabel}
            />
          )}

          {/* "+ Add Widget" Button (Trigger for Phase 6 slide-over drawer) */}
          <button
            type="button"
            onClick={onOpenWidgetDrawer}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 text-xs font-semibold text-[var(--admin-text-primary)] transition-colors hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)] shadow-xs"
            aria-label="Add widget to dashboard"
          >
            <LayoutGrid size={14} className="text-[var(--admin-primary)] shrink-0" />
            <span>Add widget</span>
          </button>

          {/* Export Action Button with Dropdown */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setIsExportOpen(!isExportOpen)}
              className={cn(
                "group flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border px-3.5 text-xs font-semibold transition-all shadow-xs",
                isExportOpen
                  ? "border-[var(--admin-border-hover)] bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] ring-2 ring-[var(--admin-border)]"
                  : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)]"
              )}
              aria-label="Export reports and data"
              aria-expanded={isExportOpen}
            >
              <Download
                size={14}
                strokeWidth={2.2}
                className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors"
              />
              <span>Export</span>
              <ChevronDown
                size={13}
                className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors"
              />
            </button>

            {/* Export Dropdown Menu */}
            {isExportOpen && (
              <div className="admin-popover absolute right-0 top-full z-50 mt-2 w-56 p-1.5 text-xs rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-lg animate-in fade-in zoom-in-95 duration-150">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                  Data Exports
                </div>

                <button
                  type="button"
                  onClick={() => {
                    downloadAllOrdersCSV(orders);
                    setIsExportOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-left text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer font-medium"
                >
                  <FileSpreadsheet size={15} className="text-emerald-600 shrink-0" />
                  <div>
                    <div>Export Orders (CSV)</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">{orders.length} total records</div>
                  </div>
                </button>

                {topProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadAllProductsCSV(topProducts, activeLabel);
                      setIsExportOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-left text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer font-medium"
                  >
                    <FileSpreadsheet size={15} className="text-blue-600 shrink-0" />
                    <div>
                      <div>Export Catalog (CSV)</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">{topProducts.length} top products</div>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (orders.length > 0) {
                      printOrDownloadOrderSlip(orders[0]);
                    }
                    setIsExportOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-left text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer font-medium"
                >
                  <Printer size={15} className="text-amber-600 shrink-0" />
                  <div>
                    <div>Daily Packing Slips</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">Print latest fulfillment slip</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Custom rightAction Slot (e.g. Add Product) */}
          {rightAction}
        </div>
      </section>
    </div>
  );
}

export default AdminHeader;
