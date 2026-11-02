"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  X,
  LayoutGrid,
  Search,
  Check,
  Plus,
  RotateCcw,
  Sparkles,
  PieChart,
  BarChart3,
  TrendingUp,
  Package,
  Activity,
  Layers,
  Smartphone,
  Laptop,
} from "lucide-react";
import { AdminPortal } from "@/components/admin/ui/AdminPortal";
import { cn } from "@/components/admin/ui";

export type WidgetCategory =
  | "All"
  | "Audience Insights"
  | "Performance"
  | "Operations"
  | "Finances"
  | "Analytics";

export interface DashboardWidgetCatalogItem {
  id: string;
  title: string;
  description: string;
  category: WidgetCategory;
  previewType: "device_donut" | "metric_pill" | "volume_bars" | "retention_arc" | "inventory_health" | "revenue_velocity";
  badge?: string;
}

export const WIDGET_CATALOG: DashboardWidgetCatalogItem[] = [
  {
    id: "dashboard_overview",
    title: "Dashboard Overview",
    description: "View key business metrics, transactional momentum, and performance trends in one place.",
    category: "Performance",
    previewType: "metric_pill",
    badge: "Core",
  },
  {
    id: "visitors_by_device",
    title: "Visitors by Device",
    description: "Track how customers access your store across mobile, desktop, and tablet.",
    category: "Audience Insights",
    previewType: "device_donut",
    badge: "Popular",
  },
  {
    id: "orders_performance",
    title: "Most Active Days",
    description: "Analyze daily visit volume, order distribution, and identify weekly peak shopping windows.",
    category: "Audience Insights",
    previewType: "volume_bars",
  },
  {
    id: "trend_analysis",
    title: "Repeated Customers",
    description: "Analyze repeat purchase cohorts, repurchase frequency, and customer lifetime loyalty rate.",
    category: "Audience Insights",
    previewType: "retention_arc",
    badge: "Retention",
  },
  {
    id: "inventory_health",
    title: "Inventory Health",
    description: "Track out-of-stock risk and automatically flag fast-depleting SKUs before stockout.",
    category: "Operations",
    previewType: "inventory_health",
  },
  {
    id: "revenue_velocity",
    title: "Revenue Velocity",
    description: "Monitor hourly transactional velocity against period revenue targets.",
    category: "Finances",
    previewType: "revenue_velocity",
  },
];

export interface AddWidgetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeWidgetIds?: string[];
  onToggleWidget?: (widgetId: string) => void;
  onResetWidgets?: () => void;
}

/**
 * High-fidelity visual preview generator for each modular widget (grounded in video frames 18-20)
 */
function WidgetPreviewGraphic({ type }: { type: DashboardWidgetCatalogItem["previewType"] }) {
  switch (type) {
    case "metric_pill":
      return (
        <div className="w-full h-full flex flex-col justify-between p-2 select-none bg-[var(--admin-surface)] rounded-[10px]">
          {/* Skeleton lines representing card header */}
          <div className="space-y-1">
            <div className="w-10 h-1 rounded-full bg-[var(--admin-border-strong)]" />
            <div className="w-6 h-0.5 rounded-full bg-[var(--admin-border)]" />
          </div>

          {/* Metric & Trend */}
          <div>
            <div className="font-heading font-bold text-sm text-[var(--admin-text-primary)] tabular-nums leading-none tracking-tight">
              1,682
            </div>
            <div className="flex items-center gap-1 mt-1">
              <span className="inline-flex items-center px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 text-[8px] font-bold border border-emerald-200/60">
                +18%
              </span>
              <span className="text-[8px] text-[var(--admin-text-muted)] truncate">vs yesterday</span>
            </div>
          </div>

          {/* Micro Progress Bar */}
          <div className="w-full h-1 rounded-full bg-[var(--admin-surface-2)] overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-[var(--admin-primary)]" />
          </div>
        </div>
      );

    case "device_donut":
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-1.5 select-none bg-[var(--admin-surface)] rounded-[10px]">
          {/* Segmented Radial Donut Graphic */}
          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="w-12 h-12 -rotate-90">
              <circle
                cx="20"
                cy="20"
                r="14"
                fill="none"
                stroke="var(--admin-surface-2)"
                strokeWidth="4"
              />
              {/* Mobile Arc (58%) */}
              <circle
                cx="20"
                cy="20"
                r="14"
                fill="none"
                stroke="#3B5BFD"
                strokeWidth="4"
                strokeDasharray="51 37"
                strokeLinecap="round"
              />
              {/* Desktop Arc (32%) */}
              <circle
                cx="20"
                cy="20"
                r="14"
                fill="none"
                stroke="#10B981"
                strokeWidth="4"
                strokeDasharray="28 60"
                strokeDashoffset="-53"
                strokeLinecap="round"
              />
              {/* Tablet Arc (10%) */}
              <circle
                cx="20"
                cy="20"
                r="14"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="4"
                strokeDasharray="9 79"
                strokeDashoffset="-83"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[var(--admin-text-primary)] tabular-nums">
              58%
            </div>
          </div>

          {/* Micro Legend */}
          <div className="flex items-center gap-2 mt-1 text-[8px] text-[var(--admin-text-muted)] font-medium">
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3B5BFD]" />
              <span>Mobile</span>
            </span>
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              <span>Desk</span>
            </span>
          </div>
        </div>
      );

    case "volume_bars":
      return (
        <div className="w-full h-full flex flex-col justify-between p-2 select-none bg-[var(--admin-surface)] rounded-[10px]">
          <div className="flex items-center justify-between text-[8px] text-[var(--admin-text-muted)] font-medium">
            <span>Visits</span>
            <span className="font-bold text-[var(--admin-text-primary)]">8.9k</span>
          </div>

          {/* 4-Bar Chart with Highlighted Tuesday Peak */}
          <div className="flex items-end justify-center gap-1.5 h-9 pt-1">
            <div className="w-2.5 h-5 rounded-t-[3px] bg-slate-200 dark:bg-slate-700" />
            <div className="w-2.5 h-8.5 rounded-t-[3px] bg-[#3B5BFD] shadow-xs relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[7px] font-bold text-[#3B5BFD]">
                ★
              </span>
            </div>
            <div className="w-2.5 h-4 rounded-t-[3px] bg-slate-200 dark:bg-slate-700" />
            <div className="w-2.5 h-6.5 rounded-t-[3px] bg-slate-200 dark:bg-slate-700" />
          </div>

          {/* Baseline */}
          <div className="w-full h-px bg-[var(--admin-border)]" />
        </div>
      );

    case "retention_arc":
      return (
        <div className="w-full h-full flex flex-col justify-between p-2 select-none bg-[var(--admin-surface)] rounded-[10px]">
          <div className="flex items-center justify-between text-[8px] text-[var(--admin-text-muted)] font-medium">
            <span>Retention</span>
            <span className="font-bold text-emerald-600">74.2%</span>
          </div>

          {/* Dual-Curve Wave Spline SVG */}
          <div className="h-8 flex items-center justify-center">
            <svg viewBox="0 0 44 24" className="w-full h-full">
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B5BFD" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#3B5BFD" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 2 20 Q 12 16 22 8 T 42 6 L 42 22 L 2 22 Z"
                fill="url(#trendGrad)"
              />
              <path
                d="M 2 20 Q 12 16 22 8 T 42 6"
                fill="none"
                stroke="#3B5BFD"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="22" cy="8" r="2.5" fill="#3B5BFD" />
            </svg>
          </div>

          <div className="w-full h-px bg-[var(--admin-border)]" />
        </div>
      );

    case "inventory_health":
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 select-none bg-[var(--admin-surface)] rounded-[10px]">
          <div className="relative flex items-center justify-center">
            <Package size={22} className="text-[#3B5BFD]" />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[var(--admin-surface)]" />
          </div>
          <span className="text-[10px] font-bold text-emerald-600 mt-1">98.2%</span>
          <span className="text-[8px] text-[var(--admin-text-muted)]">Healthy</span>
        </div>
      );

    case "revenue_velocity":
    default:
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 select-none bg-[var(--admin-surface)] rounded-[10px]">
          <Activity size={22} className="text-[#3B5BFD]" />
          <span className="text-[10px] font-mono font-bold text-[var(--admin-text-primary)] mt-1">
            $446.7K
          </span>
          <span className="text-[8px] text-[var(--admin-text-muted)]">Run-rate</span>
        </div>
      );
  }
}

export function AddWidgetDrawer({
  isOpen,
  onClose,
  activeWidgetIds = ["visitors_by_device", "dashboard_overview", "orders_performance"],
  onToggleWidget,
  onResetWidgets,
}: AddWidgetDrawerProps) {
  const [selectedCategory, setSelectedCategory] = useState<WidgetCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Keyboard navigation: Escape key closes the drawer
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Filtered widgets based on category & search
  const filteredWidgets = useMemo(() => {
    return WIDGET_CATALOG.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCat) return false;
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  const categories: WidgetCategory[] = [
    "All",
    "Audience Insights",
    "Performance",
    "Operations",
    "Finances",
  ];

  const shouldReduceMotion = useReducedMotion();

  if (!isOpen) return null;

  return (
    <AdminPortal>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. BACKDROP SCRIM                                                   */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <motion.div
        key="add-widget-drawer-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: "easeOut" }}
        className="fixed inset-0 z-[100010] flex justify-end overflow-hidden admin-scrim"
        onClick={onClose}
      >
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* 2. SLIDE-OVER DRAWER (RIGHT-RAIL EXPONENTIAL EASING)             */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <motion.div
          key="add-widget-drawer-panel"
          initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          transition={{ duration: shouldReduceMotion ? 0.05 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full sm:w-[480px] lg:w-[540px] max-w-full bg-[var(--admin-surface)] border-l border-y-0 border-r-0 border-[var(--admin-border)] shadow-2xl flex flex-col overflow-hidden transform-gpu will-change-transform rounded-l-[20px] rounded-r-none"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Add widget to dashboard"
        >
          {/* ─────────────────────────────────────────────────────────────── */}
          {/* A. CRISP HEADER STRIP                                           */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-[10px] bg-[var(--admin-primary)]/10 text-[var(--admin-primary)] flex items-center justify-center shrink-0 border border-[var(--admin-primary)]/15">
                <LayoutGrid size={18} />
              </div>
              <div>
                <h2 className="text-[16px] sm:text-[17px] font-bold text-[var(--admin-text-primary)] tracking-[-0.01em] leading-tight font-heading">
                  Add widget
                </h2>
                <p className="text-[12px] text-[var(--admin-text-muted)] mt-0.5 truncate">
                  Personalize your dashboard with modular analytics
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
              title="Close drawer (Esc)"
              aria-label="Close drawer"
            >
              <X size={17} />
            </button>
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* B. SEARCH & CATEGORY FILTER CAPSULE STRIP                       */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-3.5 px-4 sm:px-5 border-b border-[var(--admin-border)] bg-[var(--admin-canvas)]/40 space-y-2.5 shrink-0">
            {/* Search Input */}
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search widgets by title or tag..."
                className="w-full h-9 pl-9 pr-3 rounded-[9px] bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] outline-none focus:border-[var(--admin-primary)] transition-colors"
              />
            </div>

            {/* Category Filter Chips with Smooth Sliding Pill */}
            <div className="flex items-center gap-1 overflow-x-auto admin-scroll pb-0.5 relative">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "relative cursor-pointer rounded-[7px] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors z-10",
                      isActive
                        ? "text-[var(--admin-text-primary)] font-bold"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeWidgetCategoryPill"
                        className="absolute inset-0 rounded-[7px] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] shadow-xs -z-10"
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* C. WIDGET CATALOG CARDS (MATCHING VIDEO FRAMES 18-20)           */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto admin-scroll p-4 sm:p-5 space-y-3">
            {filteredWidgets.length === 0 ? (
              <div className="py-16 text-center rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/30 flex flex-col items-center justify-center p-6">
                <LayoutGrid size={24} className="text-[var(--admin-text-muted)] mb-2" />
                <p className="text-xs font-semibold text-[var(--admin-text-primary)]">
                  No widgets found
                </p>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  Try adjusting your search query or category filter.
                </p>
              </div>
            ) : (
              filteredWidgets.map((widget) => {
                const isSelected = activeWidgetIds.includes(widget.id);

                return (
                  <div
                    key={widget.id}
                    className={cn(
                      "group rounded-[14px] border p-3 sm:p-3.5 bg-[var(--admin-surface)] transition-all duration-150 flex items-center gap-3.5",
                      isSelected
                        ? "border-[var(--admin-border-strong)] shadow-xs"
                        : "border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] hover:shadow-xs"
                    )}
                  >
                    {/* Left: Preview Graphic Container (matches frame 18-20) */}
                    <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-[12px] bg-[var(--admin-canvas)] border border-[var(--admin-border)] shrink-0 overflow-hidden flex items-center justify-center relative">
                      <WidgetPreviewGraphic type={widget.previewType} />
                      {widget.badge && (
                        <span className="absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-[var(--admin-primary)]/10 text-[var(--admin-primary)] border border-[var(--admin-primary)]/20">
                          {widget.badge}
                        </span>
                      )}
                    </div>

                    {/* Right: Content & Action */}
                    <div className="min-w-0 flex-1 flex flex-col justify-between h-full py-0.5">
                      <div>
                        <h3 className="text-[13px] sm:text-[14px] font-bold text-[var(--admin-text-primary)] leading-snug">
                          {widget.title}
                        </h3>
                        <p className="text-[11px] text-[var(--admin-text-muted)] mt-1 line-clamp-2 leading-relaxed">
                          {widget.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2.5 pt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
                          {widget.category}
                        </span>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onToggleWidget?.(widget.id)}
                          className={cn(
                            "cursor-pointer h-7 px-3.5 rounded-[7px] text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs",
                            isSelected
                              ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 hover:bg-emerald-500/15"
                              : "bg-[var(--admin-primary)] text-[var(--admin-on-primary)] hover:bg-[var(--admin-primary-hover)] shadow-xs"
                          )}
                          aria-pressed={isSelected}
                        >
                          {isSelected ? (
                            <>
                              <Check size={12} strokeWidth={2.5} />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <Plus size={12} strokeWidth={2.5} />
                              <span>Select</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* D. STICKY FOOTER ACTION BAR                                     */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-3.5 px-4 sm:px-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--admin-text-muted)]">
                <strong className="text-[var(--admin-text-primary)] font-bold">
                  {activeWidgetIds.length}
                </strong>{" "}
                of {WIDGET_CATALOG.length} active
              </span>

              {onResetWidgets && (
                <button
                  type="button"
                  onClick={onResetWidgets}
                  className="text-[11px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] underline cursor-pointer ml-1"
                >
                  Reset
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer h-9 px-4 rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-white text-xs font-semibold transition-all shadow-xs"
            >
              Done
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AdminPortal>
  );
}

export default AddWidgetDrawer;
