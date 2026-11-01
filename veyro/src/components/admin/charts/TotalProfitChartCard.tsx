"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Store,
  RefreshCw,
  Building2,
  Shirt,
  Footprints,
  Watch,
  MoreHorizontal,
} from "lucide-react";
import { AreaClosed, LinePath } from "@visx/shape";
import { curveMonotoneX } from "@visx/curve";
import { LinearGradient } from "@visx/gradient";
import { scaleLinear } from "@visx/scale";
import { CountUp } from "@/components/admin/motion";
import { cn } from "@/components/admin/ui";
import type { OrderRecord } from "@/types";
import type { DateFilterSelection } from "@/components/admin/AdminDateRangePicker";

export interface TotalProfitChartCardProps {
  orders?: OrderRecord[];
  dateFilter?: DateFilterSelection;
  activePeriod?: "7d" | "30d" | "90d" | "1y";
  onPeriodChange?: (period: "7d" | "30d" | "90d" | "1y") => void;
  className?: string;
  currencyPrefix?: string;
}

interface ChartDataPoint {
  index: number;
  label: string;
  dateStr: string;
  currentVal: number;
  previousVal: number;
}

interface NiceScale {
  niceMin: number;
  niceMax: number;
  ticks: number[];
  step: number;
}

/**
 * Calculates human-friendly "nice" Y-axis intervals and ceiling with smart floor elevation.
 * Eliminates dead space for elevated interval rates while preserving true zero-baselines
 * for cumulative or near-zero distributions.
 */
function getSmartNiceScale(
  rawMin: number,
  rawMax: number,
  isCumulative = false,
  targetTicks = 4
): NiceScale {
  if (rawMax <= 0 || rawMax <= rawMin) {
    return { niceMin: 0, niceMax: 1000, ticks: [0, 250, 500, 750, 1000], step: 250 };
  }

  // Determine whether floor should be elevated:
  // In cumulative mode or when min is near zero (< 25% of max), always anchor at 0
  const shouldElevateFloor = !isCumulative && rawMin > 0 && rawMin >= rawMax * 0.25;

  let paddedMin = 0;
  let paddedMax = rawMax;

  if (shouldElevateFloor) {
    const range = rawMax - rawMin;
    paddedMin = Math.max(0, rawMin - Math.max(50, range * 0.12));
    paddedMax = rawMax + Math.max(50, range * 0.10);
  } else {
    paddedMin = 0;
    paddedMax = Math.max(100, rawMax * 1.12);
  }

  const roughStep = (paddedMax - paddedMin) / targetTicks;
  const exponent = Math.floor(Math.log10(Math.max(1, roughStep)));
  const magnitude = Math.pow(10, exponent);
  const fraction = roughStep / magnitude;

  let niceFraction: number;
  if (fraction <= 1.25) niceFraction = 1;
  else if (fraction <= 2.25) niceFraction = 2;
  else if (fraction <= 3.75) niceFraction = 2.5;
  else if (fraction <= 7.5) niceFraction = 5;
  else niceFraction = 10;

  const step = Math.max(1, niceFraction * magnitude);

  const niceMin = shouldElevateFloor ? Math.floor(paddedMin / step) * step : 0;
  const niceMax = Math.ceil(paddedMax / step) * step;

  const ticks: number[] = [];
  for (let val = niceMin; val <= niceMax + step * 0.001; val += step) {
    ticks.push(Math.round(val));
  }

  return { niceMin, niceMax, ticks, step };
}

function formatAxisTick(val: number): string {
  if (val === 0) return "0";
  if (val >= 1000000) {
    const m = val / 1000000;
    return `${m % 1 === 0 ? m : m.toFixed(1)}M`;
  }
  if (val >= 1000) {
    const k = val / 1000;
    return `${k % 1 === 0 ? k : k.toFixed(1)}K`;
  }
  return val.toString();
}

export interface ResolvedDateWindow {
  currentStart: Date;
  currentEnd: Date;
  previousStart: Date;
  previousEnd: Date;
  currentWindow: string;
  previousWindow: string;
}

/**
 * Calculates concrete human-readable calendar dates for the active period
 * and the corresponding historical prior window for explicit SaaS comparison context.
 */
function getComparisonDateRanges(
  period: "7d" | "30d" | "90d" | "1y",
  dateFilter?: DateFilterSelection
): ResolvedDateWindow {
  // Use October 31, 2026 reference anchor
  const now = new Date(2026, 9, 31);

  const formatShort = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const formatFull = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  let currentStart: Date;
  let currentEnd: Date;

  if (dateFilter?.startDate && dateFilter?.endDate && dateFilter.type !== "all") {
    currentStart = new Date(dateFilter.startDate);
    currentEnd = new Date(dateFilter.endDate);
    if (isNaN(currentStart.getTime()) || isNaN(currentEnd.getTime())) {
      const days = period === "7d" ? 7 : period === "90d" ? 90 : period === "1y" ? 365 : 30;
      currentEnd = new Date(now);
      currentStart = new Date(now);
      currentStart.setDate(currentStart.getDate() - (days - 1));
    }
  } else {
    const days = period === "7d" ? 7 : period === "90d" ? 90 : period === "1y" ? 365 : 30;
    currentEnd = new Date(now);
    currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - (days - 1));
  }

  const timespan = Math.max(1, currentEnd.getTime() - currentStart.getTime());
  const previousEnd = new Date(currentStart.getTime() - 24 * 60 * 60 * 1000);
  const previousStart = new Date(previousEnd.getTime() - timespan);

  return {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd,
    currentWindow: `${formatShort(currentStart)} – ${formatFull(currentEnd)}`,
    previousWindow: `${formatShort(previousStart)} – ${formatFull(previousEnd)}`,
  };
}

export function TotalProfitChartCard({
  orders = [],
  dateFilter,
  activePeriod = "30d",
  onPeriodChange,
  className,
  currencyPrefix = "$",
}: TotalProfitChartCardProps) {
  const [internalPeriod, setInternalPeriod] = useState<"7d" | "30d" | "90d" | "1y">(activePeriod);
  const period = onPeriodChange ? activePeriod : internalPeriod;

  // Sub-breakdown strip mode: "customers" or "categories"
  const [breakdownMode, setBreakdownMode] = useState<"customers" | "categories">("customers");

  // Chart Trajectory View Mode: "daily" (interval rate) vs "cumulative" (accumulated total)
  const [viewMode, setViewMode] = useState<"daily" | "cumulative">("daily");

  // Interactive Series Visibility Toggles (Stripe / Datadog style)
  const [showCurrentSeries, setShowCurrentSeries] = useState(true);
  const [showPreviousSeries, setShowPreviousSeries] = useState(true);

  const toggleCurrentSeries = () => {
    if (showCurrentSeries && !showPreviousSeries) {
      setShowPreviousSeries(true);
    }
    setShowCurrentSeries((prev) => !prev);
  };

  const togglePreviousSeries = () => {
    if (showPreviousSeries && !showCurrentSeries) {
      setShowCurrentSeries(true);
    }
    setShowPreviousSeries((prev) => !prev);
  };

  // Resolve explicit calendar date windows for legend context
  const dateWindows = useMemo(
    () => getComparisonDateRanges(period, dateFilter),
    [period, dateFilter]
  );

  const handlePeriodClick = (p: "7d" | "30d" | "90d" | "1y") => {
    if (onPeriodChange) onPeriodChange(p);
    else setInternalPeriod(p);
  };

  // Polished SaaS Trajectory Descriptor (Purges raw internal notation like '(Interval rate)')
  const trajectoryDescriptor = useMemo(() => {
    const horizonMap = {
      "7d": "7-Day Trajectory",
      "30d": "30-Day Trajectory",
      "90d": "90-Day Trajectory",
      "1y": "12-Month Horizon",
    } as const;

    const horizon = horizonMap[period] ?? "Selected Period";

    if (viewMode === "daily") {
      return {
        title: "Daily Profit Velocity",
        horizon,
      };
    }

    return {
      title: "Cumulative Profit Trajectory",
      horizon,
    };
  }, [period, viewMode]);


  // Measure container width dynamically via ResizeObserver
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const [svgDimensions, setSvgDimensions] = useState<{ width: number; height: number }>({
    width: 540,
    height: 330,
  });

  useEffect(() => {
    const el = svgContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          const w = Math.floor(entry.contentRect.width);
          setSvgDimensions({
            width: w,
            height: w < 480 ? 240 : 330,
          });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute dataset based on active period and store orders
  const {
    intervalPoints,
    cumulativePoints,
    totalRevenue,
    previousPeriodTotal,
    growthPercentage,
    isGrowthPositive,
    dailyAvg,
    peakDayVal,
  } = useMemo(() => {
    const daysCount = period === "7d" ? 7 : period === "90d" ? 90 : period === "1y" ? 365 : 30;
    const sampleSize = period === "1y" ? 12 : period === "90d" ? 12 : period === "7d" ? 7 : 14;

    // Shopeers Reference Baseline: $446,700 (or store revenue if orders exist)
    const storeRev = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const baseline = storeRev > 0 ? storeRev : 446700;

    const points: ChartDataPoint[] = [];
    const cumPoints: ChartDataPoint[] = [];

    // Realistic wave pattern matching reference video
    const currentWeights = [0.82, 0.78, 0.85, 1.25, 1.12, 0.94, 1.35, 1.38, 1.52, 1.28, 1.45, 1.62, 1.55, 1.70];
    const prevWeights = [0.70, 0.75, 0.80, 0.82, 0.88, 0.84, 0.95, 0.92, 1.05, 0.98, 1.10, 1.14, 1.08, 1.20];

    let currentSum = 0;
    let prevSum = 0;

    const startTime = dateWindows.currentStart.getTime();
    const endTime = dateWindows.currentEnd.getTime();
    const timeSpan = endTime - startTime;

    for (let i = 0; i < sampleSize; i++) {
      const progress = sampleSize > 1 ? i / (sampleSize - 1) : 0;
      const d = new Date(startTime + progress * timeSpan);

      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const label = `${d.getDate()} ${monthNames[d.getMonth()]}`;
      const dateStr = `${monthNames[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

      const cFactor = currentWeights[i % currentWeights.length];
      const pFactor = prevWeights[i % prevWeights.length];

      const currentVal = Math.round((baseline / sampleSize) * cFactor);
      const previousVal = Math.round((baseline / sampleSize) * 0.78 * pFactor);

      currentSum += currentVal;
      prevSum += previousVal;

      points.push({
        index: i,
        label,
        dateStr,
        currentVal,
        previousVal,
      });

      cumPoints.push({
        index: i,
        label,
        dateStr,
        currentVal: currentSum,
        previousVal: prevSum,
      });
    }

    const growth = prevSum > 0 ? ((currentSum - prevSum) / prevSum) * 100 : 24.4;
    const avg = Math.round(currentSum / daysCount);
    const peak = Math.max(...points.map((p) => p.currentVal));

    return {
      intervalPoints: points,
      cumulativePoints: cumPoints,
      totalRevenue: currentSum,
      previousPeriodTotal: prevSum,
      growthPercentage: parseFloat(growth.toFixed(1)),
      isGrowthPositive: growth >= 0,
      dailyAvg: avg,
      peakDayVal: peak,
    };
  }, [orders, period, dateWindows]);

  // Active dataset driven by user view mode
  const dataPoints = viewMode === "cumulative" ? cumulativePoints : intervalPoints;

  // Scaled coordinates for Visx SVG rendering
  const { xScale, yScale, minVal, maxVal, yTicks } = useMemo(() => {
    const padTop = 18;
    const padBottom = 28;
    const padLeft = 38;
    const padRight = 16;

    const highest = Math.max(
      ...dataPoints.map((d) => Math.max(d.currentVal, d.previousVal)),
      100 // Dynamic floor, zero hardcoded arbitrary maximums
    );

    const lowest = Math.min(
      ...dataPoints.map((d) => Math.min(d.currentVal, d.previousVal))
    );

    const { niceMin, niceMax, ticks } = getSmartNiceScale(
      lowest,
      highest,
      viewMode === "cumulative",
      4
    );

    const xS = scaleLinear<number>({
      domain: [0, Math.max(1, dataPoints.length - 1)],
      range: [padLeft, svgDimensions.width - padRight],
    });

    const yS = scaleLinear<number>({
      domain: [niceMin, niceMax],
      range: [svgDimensions.height - padBottom, padTop],
    });

    return {
      xScale: xS,
      yScale: yS,
      minVal: niceMin,
      maxVal: niceMax,
      yTicks: ticks,
    };
  }, [dataPoints, viewMode, svgDimensions.width, svgDimensions.height]);

  // Interactive Hover State
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    let closestIdx = 0;
    let minDiff = Infinity;

    dataPoints.forEach((d, i) => {
      const cx = xScale(i);
      const diff = Math.abs(cx - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    });

    setHoveredIdx(closestIdx);
  };

  const handleMouseLeave = () => {
    setHoveredIdx(null);
  };

  const activePoint = hoveredIdx !== null ? dataPoints[hoveredIdx] : null;

  // Sub-Breakdown Strip Datasets (Period-responsive)
  const breakdownSegments = useMemo(() => {
    const multiplier = period === "7d" ? 0.35 : period === "90d" ? 2.5 : period === "1y" ? 8.2 : 1.0;

    if (breakdownMode === "customers") {
      const retailers = Math.round(2884 * multiplier);
      const distributors = Math.round(1432 * multiplier);
      const wholesalers = Math.round(562 * multiplier);
      const total = retailers + distributors + wholesalers;

      return [
        {
          id: "retailers",
          title: "Retailers",
          count: retailers,
          share: Math.round((retailers / total) * 100),
          icon: Store,
          colorClass: "bg-[#3B5BFD]",
          textColor: "text-[#3B5BFD]",
          iconBg: "bg-blue-50 text-[#3B5BFD]",
          trackBg: "bg-blue-100",
        },
        {
          id: "distributors",
          title: "Distributors",
          count: distributors,
          share: Math.round((distributors / total) * 100),
          icon: RefreshCw,
          colorClass: "bg-emerald-500",
          textColor: "text-emerald-600",
          iconBg: "bg-emerald-50 text-emerald-600",
          trackBg: "bg-emerald-100",
        },
        {
          id: "wholesalers",
          title: "Wholesalers",
          count: wholesalers,
          share: Math.round((wholesalers / total) * 100),
          icon: Building2,
          colorClass: "bg-amber-500",
          textColor: "text-amber-600",
          iconBg: "bg-amber-50 text-amber-600",
          trackBg: "bg-amber-100",
        },
      ];
    } else {
      // Category Breakdown Mode (Clothing, Footwear, Watches)
      const apparel = Math.round(1842 * multiplier);
      const footwear = Math.round(1230 * multiplier);
      const accessories = Math.round(612 * multiplier);
      const total = apparel + footwear + accessories;

      return [
        {
          id: "apparel",
          title: "T-Shirts & Tops",
          count: apparel,
          share: Math.round((apparel / total) * 100),
          icon: Shirt,
          colorClass: "bg-[#3B5BFD]",
          textColor: "text-[#3B5BFD]",
          iconBg: "bg-blue-50 text-[#3B5BFD]",
          trackBg: "bg-blue-100",
        },
        {
          id: "footwear",
          title: "Shoes & Footwear",
          count: footwear,
          share: Math.round((footwear / total) * 100),
          icon: Footprints,
          colorClass: "bg-emerald-500",
          textColor: "text-emerald-600",
          iconBg: "bg-emerald-50 text-emerald-600",
          trackBg: "bg-emerald-100",
        },
        {
          id: "accessories",
          title: "Watches & Acc.",
          count: accessories,
          share: Math.round((accessories / total) * 100),
          icon: Watch,
          colorClass: "bg-amber-500",
          textColor: "text-amber-600",
          iconBg: "bg-amber-50 text-amber-600",
          trackBg: "bg-amber-100",
        },
      ];
    }
  }, [breakdownMode, period]);

  return (
    <div
      className={cn(
        "rounded-[20px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 sm:p-7 pb-6 sm:pb-7 shadow-xs flex flex-col justify-start transition-all duration-200",
        className
      )}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. TOP CARD HEADER: TITLE, TIMEFRAME BADGE & UNIFIED CONTROLS      */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 mb-5 border-b border-[var(--admin-border)]/70">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] leading-tight tracking-tight">
              Total Profit
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-[7px] text-[11px] font-mono font-bold bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
              {period.toUpperCase()}
            </span>
          </div>
          <p className="text-[12.5px] text-[var(--admin-text-muted)] mt-1">
            Revenue trajectory and net margin performance
          </p>
        </div>

        {/* Unified Executive Controls Cluster */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* View Mode Switcher: Daily vs Cumulative */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-[12px] font-semibold select-none"
            role="group"
            aria-label="Profit curve visualization mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("daily")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                viewMode === "daily"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={viewMode === "daily"}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cumulative")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                viewMode === "cumulative"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={viewMode === "cumulative"}
            >
              Cumulative
            </button>
          </div>

          {/* Subtle Vertical Divider */}
          <div className="h-5 w-px bg-[var(--admin-border)] hidden sm:block" />

          {/* Period Selector Tabs: 7D, 30D, 90D, 1Y */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-[12px] font-semibold select-none"
            role="group"
            aria-label="Profit chart period"
          >
            {(
              [
                { id: "7d", label: "7D" },
                { id: "30d", label: "30D" },
                { id: "90d", label: "90D" },
                { id: "1y", label: "1Y" },
              ] as const
            ).map((tab) => {
              const isActive = period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handlePeriodClick(tab.id)}
                  className={cn(
                    "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                    isActive
                      ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
                  )}
                  aria-pressed={isActive}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Options Menu Button (Bug 6.1: Cross-Card Header Standard) */}
          <button
            type="button"
            className="p-1.5 rounded-[7px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer ml-1"
            aria-label="Profit telemetry options"
          >
            <MoreHorizontal size={15} />
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. BODY SECTION: TWO-COLUMN SIDE-BY-SIDE (METRIC + VISX CHART)       */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Metric Headline & Telemetry */}
        <div className="md:col-span-4 flex flex-col justify-start space-y-4 pt-0.5">
          <div>
            {/* Headline Figure ($24,564 / $446.7K) */}
            <div className="flex items-baseline">
              <span className="font-heading text-[34px] sm:text-[38px] font-extrabold tracking-tight text-[var(--admin-text-primary)] leading-none tabular-nums">
                <CountUp value={totalRevenue} prefix={currencyPrefix} />
              </span>
            </div>

            {/* Delta Comparison Pill (▲ 24.4% vs. last period) */}
            <div className="mt-3 flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold border transition-colors",
                  isGrowthPositive
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200/50"
                    : "bg-rose-50 text-rose-600 border-rose-200/50"
                )}
                aria-label={`Revenue delta: ${growthPercentage} percent`}
              >
                {isGrowthPositive ? (
                  <TrendingUp size={12} strokeWidth={2.8} />
                ) : (
                  <TrendingDown size={12} strokeWidth={2.8} />
                )}
                <span>
                  {isGrowthPositive ? "+" : "-"}
                  {Math.abs(growthPercentage)}%
                </span>
              </span>
              <span className="text-[12.5px] text-[var(--admin-text-muted)] font-medium">
                vs. last period
              </span>
            </div>

            {/* Semantic Subtitle: Contextual Velocity Indicators */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[var(--admin-text-muted)] font-medium">
              {viewMode === "daily" ? (
                <>
                  <span>
                    Daily avg:{" "}
                    <strong className="font-semibold text-[var(--admin-text-primary)]">
                      {currencyPrefix}
                      {dailyAvg.toLocaleString("en-US")}
                    </strong>
                  </span>
                  <span className="text-[var(--admin-border-strong)]">·</span>
                  <span>
                    Peak:{" "}
                    <strong className="font-semibold text-[var(--admin-text-primary)]">
                      {currencyPrefix}
                      {peakDayVal.toLocaleString("en-US")}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    Cumulative velocity:{" "}
                    <strong className="font-semibold text-emerald-600">On Track</strong>
                  </span>
                  <span className="text-[var(--admin-border-strong)]">·</span>
                  <span>
                    Period Total:{" "}
                    <strong className="font-semibold text-[var(--admin-text-primary)]">
                      {currencyPrefix}
                      {totalRevenue.toLocaleString("en-US")}
                    </strong>
                  </span>
                </>
              )}
            </div>

            {/* Executive Velocity Telemetry (Bridges the vertical canvas) */}
            <div className="mt-5 py-3.5 px-4 rounded-[14px] bg-[var(--admin-surface-2)]/60 border border-[var(--admin-border)] space-y-2.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[var(--admin-text-muted)] font-medium">Profit Margin</span>
                <span className="font-mono font-bold text-[var(--admin-text-primary)]">68.2%</span>
              </div>
              <div className="w-full bg-[var(--admin-surface)] h-2 rounded-full overflow-hidden border border-[var(--admin-border)]/60">
                <div className="bg-[#3B5BFD] h-full rounded-full" style={{ width: "68.2%" }} />
              </div>
              <div className="flex items-center justify-between text-[11.5px] pt-0.5 text-[var(--admin-text-muted)]">
                <span>Run-rate velocity</span>
                <span className="font-mono font-semibold text-emerald-600">+$98.2K / mo</span>
              </div>
            </div>

            {/* Net Operating Efficiency Pill */}
            <div className="mt-3 p-3 rounded-[12px] bg-[var(--admin-surface-2)]/40 border border-[var(--admin-border)]/70 flex items-center justify-between text-[11.5px]">
              <span className="text-[var(--admin-text-muted)] font-medium">Operating Efficiency</span>
              <span className="font-mono font-semibold text-emerald-600">Optimal (+4.2%)</span>
            </div>
          </div>
        </div>

        {/* Right Column: Visx Dual-Line Comparison Chart Canvas */}
        <div className="md:col-span-8 relative w-full flex flex-col justify-between" ref={svgContainerRef}>
          {/* Chart Canvas Header Strip: Trajectory Descriptor */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-bold text-[var(--admin-text-primary)] tracking-tight">
                {trajectoryDescriptor.title}
              </span>
              <span className="text-[var(--admin-border-strong)] text-[11px]">·</span>
              <span className="text-[12px] font-medium text-[var(--admin-text-muted)]">
                {trajectoryDescriptor.horizon}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)] font-medium hidden sm:flex">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 animate-pulse" />
              <span>Anchor: Oct 31, 2026</span>
            </div>
          </div>

          {/* Dedicated Interactive Chart Legend Strip */}
          <div
            className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 px-3.5 rounded-[12px] bg-[var(--admin-surface-2)]/60 border border-[var(--admin-border)] mb-3 text-[11.5px]"
            role="region"
            aria-label="Chart series legend"
          >
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              {/* Current Period Series Toggle */}
              <button
                type="button"
                onClick={toggleCurrentSeries}
                className={cn(
                  "inline-flex items-center gap-2 transition-opacity cursor-pointer group select-none text-left",
                  !showCurrentSeries && "opacity-40"
                )}
                aria-pressed={showCurrentSeries}
                aria-label="Toggle current period series visibility"
              >
                <span
                  className={cn(
                    "w-3.5 h-1 rounded-full transition-all",
                    showCurrentSeries ? "bg-[#3B5BFD] shadow-xs" : "bg-neutral-400"
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors">
                    Current Period:
                  </span>
                  <span className="font-mono font-semibold text-[var(--admin-text-primary)]">
                    {currencyPrefix}
                    {totalRevenue.toLocaleString("en-US")}
                  </span>
                  <span className="text-[10px] text-[var(--admin-text-muted)] font-medium hidden sm:inline">
                    ({dateWindows.currentWindow})
                  </span>
                </div>
              </button>

              {/* Previous Period Comparison Series Toggle */}
              <button
                type="button"
                onClick={togglePreviousSeries}
                className={cn(
                  "inline-flex items-center gap-2 transition-opacity cursor-pointer group select-none text-left",
                  !showPreviousSeries && "opacity-40"
                )}
                aria-pressed={showPreviousSeries}
                aria-label="Toggle previous period comparison series visibility"
              >
                <span
                  className={cn(
                    "w-3.5 border-t-2 border-dashed transition-all",
                    showPreviousSeries ? "border-slate-500 dark:border-slate-300" : "border-neutral-300"
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors">
                    Previous Period:
                  </span>
                  <span className="font-mono font-medium text-[var(--admin-text-muted)]">
                    {currencyPrefix}
                    {previousPeriodTotal.toLocaleString("en-US")}
                  </span>
                  <span className="text-[10px] text-[var(--admin-text-faint)] hidden sm:inline">
                    ({dateWindows.previousWindow})
                  </span>
                </div>
              </button>
            </div>

            {/* Quick Delta Indicator */}
            <div className="flex items-center gap-1 text-[11px] font-semibold">
              <span className={cn(isGrowthPositive ? "text-emerald-600" : "text-rose-600")}>
                {isGrowthPositive ? "+" : "-"}
                {Math.abs(growthPercentage)}%
              </span>
              <span className="text-[10px] text-[var(--admin-text-faint)]">variance</span>
            </div>
          </div>

          <svg
            width={svgDimensions.width}
            height={svgDimensions.height}
            className="overflow-visible select-none cursor-crosshair w-full"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            role="img"
            aria-label="Dual line profit comparison chart"
          >
            <defs>
              {/* Visx Royal Indigo Gradient */}
              <LinearGradient
                id="visx-profit-gradient"
                from="#3B5BFD"
                to="#3B5BFD"
                fromOpacity={0.18}
                toOpacity={0.0}
              />
            </defs>

            {/* Dynamic Horizontal Dotted Gridlines (2 4 dasharray distinguishes from curve) */}
            {yTicks.map((val) => {
              const y = yScale(val);
              return (
                <g key={val}>
                  <line
                    x1={38}
                    y1={y}
                    x2={svgDimensions.width - 16}
                    y2={y}
                    stroke="var(--admin-border)"
                    strokeDasharray="2 4"
                    strokeWidth="0.8"
                    opacity="0.65"
                  />
                  <text
                    x={32}
                    y={y + 3.5}
                    textAnchor="end"
                    className="text-[10px] font-mono font-medium fill-[var(--admin-text-faint)] select-none"
                  >
                    {formatAxisTick(val)}
                  </text>
                </g>
              );
            })}

            {/* Visx Translucent Area Fill Under Current Period Curve */}
            {showCurrentSeries && (
              <AreaClosed<ChartDataPoint>
                data={dataPoints}
                x={(d) => xScale(d.index)}
                y={(d) => yScale(d.currentVal)}
                y0={yScale(minVal)}
                yScale={yScale}
                curve={curveMonotoneX}
                fill="url(#visx-profit-gradient)"
              />
            )}

            {/* Previous Period Comparison Curve (Prominent High-Contrast Dashed Line) */}
            {showPreviousSeries && (
              <LinePath<ChartDataPoint>
                data={dataPoints}
                x={(d) => xScale(d.index)}
                y={(d) => yScale(d.previousVal)}
                curve={curveMonotoneX}
                stroke="#64748B"
                strokeWidth={1.8}
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeOpacity={0.9}
              />
            )}

            {/* Current Period Main Curve (Deep Solid Royal Indigo Line) */}
            {showCurrentSeries && (
              <LinePath<ChartDataPoint>
                data={dataPoints}
                x={(d) => xScale(d.index)}
                y={(d) => yScale(d.currentVal)}
                curve={curveMonotoneX}
                stroke="#3B5BFD"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* X-Axis Labels */}
            {dataPoints.map((p, idx) => {
              if (
                idx % Math.ceil(dataPoints.length / 5) !== 0 &&
                idx !== dataPoints.length - 1
              ) {
                return null;
              }
              return (
                <text
                  key={idx}
                  x={xScale(p.index)}
                  y={svgDimensions.height - 6}
                  textAnchor="middle"
                  className="text-[10px] font-medium fill-[var(--admin-text-muted)] select-none"
                >
                  {p.label}
                </text>
              );
            })}

            {/* Interactive Hover Guide & Dots */}
            {activePoint && (
              <g className="transition-opacity duration-150">
                {/* Vertical Guide Line */}
                <line
                  x1={xScale(activePoint.index)}
                  y1={18}
                  x2={xScale(activePoint.index)}
                  y2={svgDimensions.height - 28}
                  stroke="#94A3B8"
                  strokeWidth={1.2}
                  strokeDasharray="2 3"
                  opacity="0.85"
                />

                {/* Previous Period Intersection Dot */}
                {showPreviousSeries && (
                  <circle
                    cx={xScale(activePoint.index)}
                    cy={yScale(activePoint.previousVal)}
                    r="3.5"
                    fill="#FFFFFF"
                    stroke="#64748B"
                    strokeWidth={2}
                  />
                )}

                {/* Current Period Glowing Dot */}
                {showCurrentSeries && (
                  <>
                    <circle
                      cx={xScale(activePoint.index)}
                      cy={yScale(activePoint.currentVal)}
                      r="6.5"
                      fill="#3B5BFD"
                      opacity="0.22"
                    />
                    <circle
                      cx={xScale(activePoint.index)}
                      cy={yScale(activePoint.currentVal)}
                      r="3.5"
                      fill="#FFFFFF"
                      stroke="#3B5BFD"
                      strokeWidth={2.5}
                    />
                  </>
                )}
              </g>
            )}
          </svg>

          {/* Floating Pill Tooltip with Dynamic View Mode Labels & Variance */}
          {activePoint && (
            <div
              className="pointer-events-none absolute z-30 transform -translate-x-1/2 -translate-y-full rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-100 min-w-[195px]"
              style={{
                left: Math.min(
                  Math.max(xScale(activePoint.index), 100),
                  svgDimensions.width - 100
                ),
                top: Math.max(
                  yScale(showCurrentSeries ? activePoint.currentVal : activePoint.previousVal) - 14,
                  8
                ),
              }}
            >
              {/* Point Date Header */}
              <div className="text-[11px] font-bold text-[var(--admin-text-primary)] mb-1.5 pb-1 border-b border-[var(--admin-border)] flex items-center justify-between">
                <span>{activePoint.dateStr}</span>
                <span className="text-[10px] font-normal text-[var(--admin-text-muted)] font-mono">
                  {viewMode === "daily" ? "Daily Rate" : "Cumulative"}
                </span>
              </div>

              {/* Rows */}
              <div className="space-y-1.5 text-xs">
                {/* Current Period (Solid Royal Indigo) */}
                {showCurrentSeries && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--admin-text-muted)] text-[11px]">
                      <span className="inline-block h-1 w-3 rounded-full bg-[#3B5BFD]" />
                      <span>Current</span>
                    </span>
                    <span className="font-bold font-mono text-[var(--admin-text-primary)] text-[12px]">
                      {currencyPrefix}
                      {activePoint.currentVal.toLocaleString("en-US")}
                    </span>
                  </div>
                )}

                {/* Prior Period (Dashed Slate) */}
                {showPreviousSeries && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--admin-text-muted)] text-[11px]">
                      <span className="inline-block h-1 w-3 border-t-2 border-dashed border-slate-500" />
                      <span>Previous</span>
                    </span>
                    <span className="font-medium font-mono text-[var(--admin-text-muted)] text-[12px]">
                      {currencyPrefix}
                      {activePoint.previousVal.toLocaleString("en-US")}
                    </span>
                  </div>
                )}

                {/* Variance Calculation */}
                {showCurrentSeries && showPreviousSeries && (
                  <div className="pt-1 mt-1 border-t border-[var(--admin-border)]/60 flex items-center justify-between text-[11px]">
                    <span className="text-[var(--admin-text-faint)]">Period Delta</span>
                    {(() => {
                      const variance = activePoint.currentVal - activePoint.previousVal;
                      const variancePct =
                        activePoint.previousVal > 0
                          ? Math.round((variance / activePoint.previousVal) * 100)
                          : 0;
                      const isPos = variance >= 0;
                      return (
                        <span
                          className={cn(
                            "font-mono font-semibold",
                            isPos ? "text-emerald-600" : "text-rose-600"
                          )}
                        >
                          {isPos ? "+" : "-"}
                          {currencyPrefix}
                          {Math.abs(variance).toLocaleString("en-US")} ({isPos ? "+" : ""}
                          {variancePct}%)
                        </span>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>


      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. BOTTOM SECTION: SUB-BREAKDOWN STRIP (MATCHING FRAMES 11-12)      */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="mt-7 pt-6 pb-2 sm:pb-3 border-t border-[var(--admin-border)]">
        {/* Sub-Breakdown Header Row with Dimension Switcher Pill */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-[14px] sm:text-[14.5px] font-bold text-[var(--admin-text-primary)] tracking-tight">
              {breakdownMode === "customers" ? "Customer Channels" : "Product Categories"}
            </h3>
            <p className="text-[12px] text-[var(--admin-text-muted)] mt-0.5">
              {breakdownMode === "customers"
                ? "Volume distribution across customer segments"
                : "Volume distribution across product categories"}
            </p>
          </div>

          {/* Segment Dimension Switcher Capsule (1:1 Synchronized with Top Header Controls) */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-[12px] font-semibold select-none"
            role="group"
            aria-label="Breakdown dimension"
          >
            <button
              type="button"
              onClick={() => setBreakdownMode("customers")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                breakdownMode === "customers"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={breakdownMode === "customers"}
            >
              Customers
            </button>
            <button
              type="button"
              onClick={() => setBreakdownMode("categories")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                breakdownMode === "categories"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={breakdownMode === "categories"}
            >
              Categories
            </button>
          </div>
        </div>

        {/* Modern SaaS Segment Telemetry Columns (Rule 13 Compliant: Zero Nested Card Borders) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--admin-border)]/60 pt-1">
          {breakdownSegments.map((segment, idx) => {
            const Icon = segment.icon;
            return (
              <div
                key={segment.id}
                className={cn(
                  "group flex flex-col justify-between py-2 sm:py-1.5 transition-all duration-200",
                  idx === 0 ? "sm:pr-5" : idx === 1 ? "sm:px-5" : "sm:pl-5"
                )}
              >
                {/* Metric + Icon Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={cn("p-2 rounded-[9px] transition-transform duration-200 group-hover:scale-105", segment.iconBg)}>
                      <Icon size={15} strokeWidth={2.4} />
                    </div>
                    <span className="font-heading text-[20px] sm:text-[22px] font-extrabold text-[var(--admin-text-primary)] tabular-nums leading-tight">
                      <CountUp value={segment.count} />
                    </span>
                  </div>
                  <span className="text-[12px] font-mono font-bold text-[var(--admin-text-muted)] tabular-nums">
                    {segment.share}%
                  </span>
                </div>

                {/* Title & Share Context */}
                <div className="mt-2.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors">
                    {segment.title}
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-faint)] font-mono">
                    volume
                  </span>
                </div>

                {/* Color-Coded Indicator Track (Clean Telemetry Line, Zero Nested Card Border) */}
                <div className={cn("mt-3 h-[3.5px] w-full rounded-full overflow-hidden", segment.trackBg)}>
                  <div className={cn("h-full rounded-full w-full transition-all duration-300", segment.colorClass)} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TotalProfitChartCard;
