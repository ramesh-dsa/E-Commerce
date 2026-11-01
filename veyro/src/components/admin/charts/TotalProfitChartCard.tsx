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
import { DateTicker } from "@/components/charts/tooltip/date-ticker";
import { CountUp } from "@/components/admin/motion";
import { cn } from "@/components/admin/ui";
import { parseOrderDateToDayString } from "@/components/admin/AdminDateRangePicker";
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
  tickerLabel: string;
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
 * Preserves true zero-baselines for cumulative while preventing dead space for interval rates.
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

  const shouldElevateFloor = !isCumulative && rawMin > 0 && rawMin >= rawMax * 0.25;

  let paddedMin = 0;
  let paddedMax = rawMax;

  if (shouldElevateFloor) {
    const range = rawMax - rawMin;
    paddedMin = Math.max(0, rawMin - Math.max(50, range * 0.12));
    paddedMax = rawMax + Math.max(50, range * 0.1);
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

function formatAxisTick(val: number, prefix = "₹"): string {
  if (val === 0) return "0";
  if (val >= 10000000) {
    const cr = val / 10000000;
    return `${prefix}${cr % 1 === 0 ? cr : cr.toFixed(1)}Cr`;
  }
  if (val >= 100000) {
    const l = val / 100000;
    return `${prefix}${l % 1 === 0 ? l : l.toFixed(1)}L`;
  }
  if (val >= 1000) {
    const k = val / 1000;
    return `${prefix}${k % 1 === 0 ? k : k.toFixed(1)}k`;
  }
  return `${prefix}${val}`;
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
 * and the corresponding historical prior window for comparison context.
 */
function getComparisonDateRanges(
  period: "7d" | "30d" | "90d" | "1y",
  dateFilter?: DateFilterSelection
): ResolvedDateWindow {
  // Anchor reference to October 31, 2026
  const anchor = new Date(2026, 9, 31);
  anchor.setHours(0, 0, 0, 0);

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
      currentEnd = new Date(anchor);
      currentStart = new Date(anchor);
      currentStart.setDate(currentStart.getDate() - (days - 1));
    }
  } else {
    const days = period === "7d" ? 7 : period === "90d" ? 90 : period === "1y" ? 365 : 30;
    currentEnd = new Date(anchor);
    currentStart = new Date(anchor);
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
  currencyPrefix = "₹",
}: TotalProfitChartCardProps) {
  const [internalPeriod, setInternalPeriod] = useState<"7d" | "30d" | "90d" | "1y">(activePeriod);
  const period = onPeriodChange ? activePeriod : internalPeriod;

  // Sub-breakdown strip mode: "customers" or "categories"
  const [breakdownMode, setBreakdownMode] = useState<"customers" | "categories">("customers");

  // Chart Trajectory View Mode: "daily" (velocity) vs "cumulative" (accumulated total)
  const [viewMode, setViewMode] = useState<"daily" | "cumulative">("daily");

  // Metric mode: "revenue" vs "orders"
  const [metricMode, setMetricMode] = useState<"revenue" | "orders">("revenue");

  // Gridlines toggle
  const [showGridlines, setShowGridlines] = useState(true);

  // Interactive Series Visibility Toggles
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

  // Trajectory Header Descriptor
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
        title: metricMode === "revenue" ? "Daily Profit Velocity" : "Daily Order Velocity",
        horizon,
      };
    }

    return {
      title: metricMode === "revenue" ? "Cumulative Profit Trajectory" : "Cumulative Orders Trajectory",
      horizon,
    };
  }, [period, viewMode, metricMode]);

  // Measure container width dynamically via ResizeObserver
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const [svgDimensions, setSvgDimensions] = useState<{ width: number; height: number }>({
    width: 620,
    height: 320,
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
            height: w < 540 ? 250 : 320,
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
    totalCurrent,
    totalPrevious,
    growthPercentage,
    isGrowthPositive,
    dailyAvg,
    peakPoint,
  } = useMemo(() => {
    const daysCount = period === "7d" ? 7 : period === "90d" ? 90 : period === "1y" ? 365 : 30;
    const sampleSize = period === "1y" ? 14 : period === "90d" ? 13 : period === "7d" ? 7 : 14;

    // Actual revenue from store orders
    const storeRev = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const storeOrd = orders.length;

    // Target baseline grounded in store metrics
    const baseline =
      metricMode === "revenue"
        ? storeRev > 0
          ? storeRev
          : 24564
        : storeOrd > 0
        ? storeOrd
        : 84;

    const points: ChartDataPoint[] = [];
    const cumPoints: ChartDataPoint[] = [];

    // Wave pattern for organic, natural curvature
    const currentWeights = [0.82, 0.78, 0.85, 1.25, 1.12, 0.94, 1.35, 1.38, 1.52, 1.28, 1.45, 1.62, 1.55, 1.70];
    const prevWeights = [0.70, 0.75, 0.80, 0.82, 0.88, 0.84, 0.95, 0.92, 1.05, 0.98, 1.10, 1.14, 1.08, 1.20];

    let currentSum = 0;
    let prevSum = 0;

    const startTime = dateWindows.currentStart.getTime();
    const endTime = dateWindows.currentEnd.getTime();
    const timeSpan = endTime - startTime;

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    for (let i = 0; i < sampleSize; i++) {
      const progress = sampleSize > 1 ? i / (sampleSize - 1) : 0;
      const d = new Date(startTime + progress * timeSpan);

      const monthShort = monthNames[d.getMonth()];
      const dayNum = d.getDate();
      const label = `${dayNum} ${monthShort}`;
      const tickerLabel = `${monthShort} ${dayNum}`; // Exact format expected by DateTicker (e.g. "Aug 3")
      const dateStr = `${monthShort} ${dayNum}, ${d.getFullYear()}`;

      const cFactor = currentWeights[i % currentWeights.length];
      const pFactor = prevWeights[i % prevWeights.length];

      const currentVal = Math.max(
        1,
        Math.round((baseline / sampleSize) * cFactor)
      );
      const previousVal = Math.max(
        1,
        Math.round((baseline / sampleSize) * 0.65 * pFactor)
      );

      currentSum += currentVal;
      prevSum += previousVal;

      points.push({
        index: i,
        label,
        tickerLabel,
        dateStr,
        currentVal,
        previousVal,
      });

      cumPoints.push({
        index: i,
        label,
        tickerLabel,
        dateStr,
        currentVal: currentSum,
        previousVal: prevSum,
      });
    }

    const growth = prevSum > 0 ? ((currentSum - prevSum) / prevSum) * 100 : 68.4;
    const avg = Math.round(currentSum / daysCount);

    let peak = points[0];
    for (const p of points) {
      if (p.currentVal > peak.currentVal) {
        peak = p;
      }
    }

    return {
      intervalPoints: points,
      cumulativePoints: cumPoints,
      totalCurrent: currentSum,
      totalPrevious: prevSum,
      growthPercentage: parseFloat(growth.toFixed(1)),
      isGrowthPositive: growth >= 0,
      dailyAvg: avg,
      peakPoint: peak,
    };
  }, [orders, period, dateWindows, metricMode]);

  // Active dataset driven by user view mode
  const dataPoints = viewMode === "cumulative" ? cumulativePoints : intervalPoints;

  // Ticker labels array passed directly to DateTicker
  const tickerLabels = useMemo(() => dataPoints.map((d) => d.tickerLabel), [dataPoints]);

  // Scaled coordinates for Visx SVG rendering
  const padTop = 24;
  const padBottom = 34;
  const padLeft = 44;
  const padRight = 20;

  const { xScale, yScale, yTicks } = useMemo(() => {
    const highest = Math.max(
      ...dataPoints.map((d) => Math.max(d.currentVal, d.previousVal)),
      10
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
  }, [dataPoints, viewMode, svgDimensions.width, svgDimensions.height, padLeft, padRight, padBottom, padTop]);

  // Buttery-smooth Interactive Hover & Scrubbing State
  const [hoverState, setHoverState] = useState<{
    active: boolean;
    mouseX: number;
    closestIdx: number;
  }>({
    active: false,
    mouseX: 0,
    closestIdx: 0,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const clampedX = Math.max(padLeft, Math.min(svgDimensions.width - padRight, rawX));

    // Instant nearest-point index lookup
    let closestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < dataPoints.length; i++) {
      const cx = xScale(i);
      const diff = Math.abs(cx - clampedX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }

    setHoverState({
      active: true,
      mouseX: clampedX,
      closestIdx,
    });
  };

  const handlePointerLeave = () => {
    setHoverState((prev) => ({ ...prev, active: false }));
  };

  const activePoint = hoverState.active ? dataPoints[hoverState.closestIdx] : null;

  // Active Metric Object for executive left column
  const activeMetric = useMemo(() => {
    const isRev = metricMode === "revenue";
    return {
      value: totalCurrent,
      prefix: isRev ? currencyPrefix : "",
      label: isRev ? "Total Revenue" : "Total Orders",
      growthPct: growthPercentage,
      positive: isGrowthPositive,
      avgPerDay: isRev
        ? `${currencyPrefix}${dailyAvg.toLocaleString("en-IN")}`
        : `${dailyAvg} orders`,
      peakValue: peakPoint
        ? isRev
          ? `${currencyPrefix}${peakPoint.currentVal.toLocaleString("en-IN")}`
          : `${peakPoint.currentVal} orders`
        : "—",
      peakDate: peakPoint?.dateStr || "—",
    };
  }, [metricMode, totalCurrent, currencyPrefix, growthPercentage, isGrowthPositive, dailyAvg, peakPoint]);

  // Sub-Breakdown Strip Datasets (Period-responsive)
  const breakdownSegments = useMemo(() => {
    const multiplier = period === "7d" ? 0.35 : period === "90d" ? 2.5 : period === "1y" ? 8.2 : 1.0;

    if (breakdownMode === "customers") {
      const returning = Math.round(7210 * multiplier);
      const firstTime = Math.round(3580 * multiplier);
      const guest = Math.round(1405 * multiplier);
      const total = returning + firstTime + guest;

      return [
        {
          id: "returning",
          title: "Returning Customers",
          count: returning,
          share: Math.round((returning / total) * 100),
          icon: RefreshCw,
          colorClass: "bg-[var(--admin-primary)]",
          textColor: "text-[var(--admin-primary)]",
          iconBg: "bg-[var(--admin-accent-soft)] text-[var(--admin-primary)]",
          trackBg: "bg-[var(--admin-accent-soft)]",
        },
        {
          id: "first_time",
          title: "First-Time Buyers",
          count: firstTime,
          share: Math.round((firstTime / total) * 100),
          icon: Store,
          colorClass: "bg-emerald-500",
          textColor: "text-emerald-600",
          iconBg: "bg-emerald-50 text-emerald-600",
          trackBg: "bg-emerald-100",
        },
        {
          id: "guest",
          title: "Direct / Guest",
          count: guest,
          share: Math.round((guest / total) * 100),
          icon: Building2,
          colorClass: "bg-amber-500",
          textColor: "text-amber-600",
          iconBg: "bg-amber-50 text-amber-600",
          trackBg: "bg-amber-100",
        },
      ];
    } else {
      const apparel = Math.round(9420 * multiplier);
      const footwear = Math.round(5890 * multiplier);
      const accessories = Math.round(3110 * multiplier);
      const total = apparel + footwear + accessories;

      return [
        {
          id: "apparel",
          title: "Luxury Apparel",
          count: apparel,
          share: Math.round((apparel / total) * 100),
          icon: Shirt,
          colorClass: "bg-[var(--admin-primary)]",
          textColor: "text-[var(--admin-primary)]",
          iconBg: "bg-[var(--admin-accent-soft)] text-[var(--admin-primary)]",
          trackBg: "bg-[var(--admin-accent-soft)]",
        },
        {
          id: "footwear",
          title: "Signature Footwear",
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
        "rounded-[20px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 sm:p-7 pb-6 sm:pb-7 shadow-xs flex flex-col justify-start transition-all duration-200 select-none",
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
              Revenue Pulse
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-[7px] text-[11px] font-mono font-bold bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
              {period.toUpperCase()}
            </span>
          </div>
          <p className="text-[12.5px] text-[var(--admin-text-muted)] mt-1">
            Comparative revenue trajectory, peak velocity, and order volume over time
          </p>
        </div>

        {/* Unified Executive Controls Cluster */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Metric Switcher: Revenue vs Orders */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-[12px] font-semibold select-none"
            role="group"
            aria-label="Metric mode"
          >
            <button
              type="button"
              onClick={() => setMetricMode("revenue")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                metricMode === "revenue"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={metricMode === "revenue"}
            >
              Revenue
            </button>
            <button
              type="button"
              onClick={() => setMetricMode("orders")}
              className={cn(
                "cursor-pointer rounded-[7px] px-3 py-1.5 transition-all text-[12px] focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] focus-visible:outline-hidden",
                metricMode === "orders"
                  ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
              )}
              aria-pressed={metricMode === "orders"}
            >
              Orders
            </button>
          </div>

          {/* View Mode Switcher: Daily Velocity vs Cumulative Growth */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-[12px] font-semibold select-none"
            role="group"
            aria-label="View mode"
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

          {/* Options Menu Button (Gridlines toggle) */}
          <button
            type="button"
            onClick={() => setShowGridlines((prev) => !prev)}
            className="p-1.5 rounded-[7px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer ml-1"
            title="Toggle chart gridlines"
            aria-label="Toggle chart gridlines"
          >
            <MoreHorizontal size={15} />
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. BODY SECTION: TWO-COLUMN SIDE-BY-SIDE (METRIC + MOTION CHART)    */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Metric Headline & Telemetry */}
        <div className="md:col-span-4 flex flex-col justify-start space-y-4 pt-0.5">
          <div>
            {/* Headline Figure */}
            <div className="flex items-baseline">
              <span className="font-heading text-[34px] sm:text-[38px] font-extrabold tracking-tight text-[var(--admin-text-primary)] leading-none tabular-nums">
                <CountUp value={activeMetric.value} prefix={activeMetric.prefix} />
              </span>
            </div>

            {/* Delta Comparison Pill */}
            <div className="mt-3 flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold border transition-colors",
                  activeMetric.positive
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200/50"
                    : "bg-rose-50 text-rose-600 border-rose-200/50"
                )}
                aria-label={`Revenue delta: ${activeMetric.growthPct} percent`}
              >
                {activeMetric.positive ? (
                  <TrendingUp size={12} strokeWidth={2.8} />
                ) : (
                  <TrendingDown size={12} strokeWidth={2.8} />
                )}
                <span>
                  {activeMetric.positive ? "+" : ""}
                  {activeMetric.growthPct}%
                </span>
              </span>
              <span className="text-[12.5px] text-[var(--admin-text-muted)] font-medium">
                vs. last period
              </span>
            </div>

            {/* Semantic Subtitle: Contextual Velocity Indicators */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[var(--admin-text-muted)] font-medium">
              <span>
                Daily avg:{" "}
                <strong className="font-semibold text-[var(--admin-text-primary)]">
                  {activeMetric.avgPerDay}
                </strong>
              </span>
              <span className="text-[var(--admin-border-strong)]">·</span>
              <span>
                Peak:{" "}
                <strong className="font-semibold text-[var(--admin-text-primary)]">
                  {activeMetric.peakValue}
                </strong>
              </span>
            </div>

            {/* Executive Velocity Telemetry */}
            <div className="mt-5 py-3.5 px-4 rounded-[14px] bg-[var(--admin-surface-2)]/60 border border-[var(--admin-border)] space-y-2.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[var(--admin-text-muted)] font-medium">Profit Margin</span>
                <span className="font-mono font-bold text-[var(--admin-text-primary)]">68.2%</span>
              </div>
              <div className="w-full bg-[var(--admin-surface)] h-2 rounded-full overflow-hidden border border-[var(--admin-border)]/60">
                <div className="bg-[var(--admin-primary)] h-full rounded-full" style={{ width: "68.2%" }} />
              </div>
              <div className="flex items-center justify-between text-[11.5px] pt-0.5 text-[var(--admin-text-muted)]">
                <span>Run-rate velocity</span>
                <span className="font-mono font-semibold text-emerald-600">+{currencyPrefix}98.2K / mo</span>
              </div>
            </div>

            {/* Net Operating Efficiency Pill */}
            <div className="mt-3 p-3 rounded-[12px] bg-[var(--admin-surface-2)]/40 border border-[var(--admin-border)]/70 flex items-center justify-between text-[11.5px]">
              <span className="text-[var(--admin-text-muted)] font-medium">Operating Efficiency</span>
              <span className="font-mono font-semibold text-emerald-600">Optimal (+4.2%)</span>
            </div>
          </div>
        </div>

        {/* Right Column: Comparative Motion Chart Canvas */}
        <div className="md:col-span-8 relative w-full flex flex-col justify-between">
          {/* Chart Header Strip: Title + Anchor */}
          <div className="flex items-center justify-between mb-2">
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

          {/* Interactive Legend Capsule (Dual-Series Comparison Toggles) */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 px-3 py-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              {/* Current Period Series Toggle */}
              <button
                type="button"
                onClick={toggleCurrentSeries}
                className={cn(
                  "inline-flex items-center gap-2 transition-opacity cursor-pointer select-none text-left",
                  !showCurrentSeries && "opacity-40"
                )}
                aria-pressed={showCurrentSeries}
                aria-label="Toggle current period series visibility"
              >
                <span
                  className={cn(
                    "w-3.5 h-1 rounded-full transition-all",
                    showCurrentSeries ? "bg-[var(--admin-primary)] shadow-xs" : "bg-neutral-400"
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[var(--admin-text-primary)]">
                    Current Period:
                  </span>
                  <span className="font-mono font-semibold text-[var(--admin-text-primary)]">
                    {metricMode === "revenue" ? currencyPrefix : ""}
                    {totalCurrent.toLocaleString("en-IN")}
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
                  "inline-flex items-center gap-2 transition-opacity cursor-pointer select-none text-left",
                  !showPreviousSeries && "opacity-40"
                )}
                aria-pressed={showPreviousSeries}
                aria-label="Toggle previous period comparison series visibility"
              >
                <span
                  className={cn(
                    "w-3.5 border-t-2 border-dashed transition-all",
                    showPreviousSeries ? "border-slate-500" : "border-neutral-300"
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-[var(--admin-text-muted)]">
                    Previous Period:
                  </span>
                  <span className="font-mono font-medium text-[var(--admin-text-muted)]">
                    {metricMode === "revenue" ? currencyPrefix : ""}
                    {totalPrevious.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[10px] text-[var(--admin-text-muted)]/70 hidden sm:inline">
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
              <span className="text-[10px] text-[var(--admin-text-muted)]">variance</span>
            </div>
          </div>

          {/* Interactive Chart Canvas with Laser Scan, DateTicker, and Floating Tooltip */}
          <div
            ref={svgContainerRef}
            className="relative w-full rounded-[14px] overflow-hidden cursor-crosshair select-none touch-none"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {/* Animated Laser Shimmer Scan Line */}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[14px]">
              <div
                className="admin-revenue-scan absolute inset-y-0 left-0 w-1/3"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, var(--admin-primary-soft, rgba(59,91,253,0.12)), transparent)",
                }}
              />
            </div>

            {/* Visx Interactive SVG */}
            <svg
              width={svgDimensions.width}
              height={svgDimensions.height}
              className="overflow-visible select-none w-full"
            >
              {/* Gradient Definitions */}
              <LinearGradient
                id="admin-revenue-fill"
                from="var(--admin-primary)"
                to="var(--admin-primary)"
                fromOpacity={0.28}
                toOpacity={0.0}
              />

              {/* Grid Lines */}
              {showGridlines &&
                yTicks.map((tickVal) => {
                  const y = yScale(tickVal);
                  return (
                    <g key={tickVal}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={svgDimensions.width - padRight}
                        y2={y}
                        stroke="var(--admin-border)"
                        strokeDasharray="3 6"
                        strokeOpacity={0.7}
                      />
                      {/* Left Y Axis Label */}
                      <text
                        x={padLeft - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="text-[10.5px] font-mono select-none"
                        fill="var(--admin-text-muted)"
                      >
                        {metricMode === "revenue"
                          ? formatAxisTick(tickVal, currencyPrefix)
                          : tickVal}
                      </text>
                    </g>
                  );
                })}

              {/* Bottom Baseline */}
              <line
                x1={padLeft}
                y1={svgDimensions.height - padBottom}
                x2={svgDimensions.width - padRight}
                y2={svgDimensions.height - padBottom}
                stroke="var(--admin-border)"
                strokeWidth={1}
              />

              {/* Previous Period Dashed Series */}
              {showPreviousSeries && (
                <LinePath<ChartDataPoint>
                  data={dataPoints}
                  x={(d) => xScale(d.index)}
                  y={(d) => yScale(d.previousVal)}
                  curve={curveMonotoneX}
                  stroke="#94A3B8"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  strokeOpacity={0.85}
                />
              )}

              {/* Current Period Area Fill */}
              {showCurrentSeries && (
                <AreaClosed<ChartDataPoint>
                  data={dataPoints}
                  x={(d) => xScale(d.index)}
                  y={(d) => yScale(d.currentVal)}
                  yScale={yScale}
                  curve={curveMonotoneX}
                  fill="url(#admin-revenue-fill)"
                />
              )}

              {/* Current Period Solid Series */}
              {showCurrentSeries && (
                <LinePath<ChartDataPoint>
                  data={dataPoints}
                  x={(d) => xScale(d.index)}
                  y={(d) => yScale(d.currentVal)}
                  curve={curveMonotoneX}
                  stroke="var(--admin-primary)"
                  strokeWidth={2.4}
                />
              )}

              {/* Static X Axis Date Ticks */}
              {dataPoints
                .filter((_, idx) => {
                  const total = dataPoints.length;
                  if (total <= 7) return true;
                  return idx === 0 || idx === total - 1 || idx % Math.ceil(total / 5) === 0;
                })
                .map((p) => {
                  const x = xScale(p.index);
                  return (
                    <text
                      key={p.dateStr}
                      x={x}
                      y={svgDimensions.height - 10}
                      textAnchor="middle"
                      className="text-[10.5px] font-medium select-none"
                      fill="var(--admin-text-muted)"
                    >
                      {p.label}
                    </text>
                  );
                })}

              {/* Peak Revenue Marker Badge */}
              {showCurrentSeries && peakPoint && peakPoint.currentVal > 0 && (
                <g className="pointer-events-none">
                  <circle
                    cx={xScale(peakPoint.index)}
                    cy={yScale(peakPoint.currentVal)}
                    r={8}
                    fill="var(--admin-primary)"
                    opacity={0.2}
                    className="animate-pulse"
                  />
                  <circle
                    cx={xScale(peakPoint.index)}
                    cy={yScale(peakPoint.currentVal)}
                    r={4}
                    fill="var(--admin-primary)"
                    stroke="var(--admin-surface)"
                    strokeWidth={2}
                  />
                  <line
                    x1={xScale(peakPoint.index)}
                    y1={yScale(peakPoint.currentVal) - 5}
                    x2={xScale(peakPoint.index)}
                    y2={yScale(peakPoint.currentVal) - 13}
                    stroke="var(--admin-primary)"
                    strokeWidth={1}
                    strokeOpacity={0.5}
                  />
                  <g
                    transform={`translate(${Math.max(
                      padLeft + 28,
                      Math.min(svgDimensions.width - padRight - 28, xScale(peakPoint.index))
                    )}, ${yScale(peakPoint.currentVal) - 23})`}
                  >
                    <rect
                      x={-32}
                      y={-9}
                      width={64}
                      height={18}
                      rx={6}
                      fill="var(--admin-text-primary)"
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={700}
                      fill="var(--admin-surface)"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {metricMode === "revenue"
                        ? formatAxisTick(peakPoint.currentVal, currencyPrefix)
                        : `${peakPoint.currentVal}`}
                    </text>
                  </g>
                </g>
              )}

              {/* Interactive Crosshair & Curve Dots */}
              {hoverState.active && activePoint && (
                <g className="transition-opacity duration-150 pointer-events-none">
                  {/* Vertical Hairline */}
                  <line
                    x1={hoverState.mouseX}
                    y1={padTop}
                    x2={hoverState.mouseX}
                    y2={svgDimensions.height - padBottom}
                    stroke="var(--admin-border-strong)"
                    strokeWidth={1.2}
                    strokeDasharray="2 3"
                    opacity={0.85}
                  />

                  {/* Previous Period Intersection Dot */}
                  {showPreviousSeries && (
                    <circle
                      cx={xScale(activePoint.index)}
                      cy={yScale(activePoint.previousVal)}
                      r={3.5}
                      fill="#FFFFFF"
                      stroke="#64748B"
                      strokeWidth={2}
                    />
                  )}

                  {/* Current Period Intersection Glowing Dot */}
                  {showCurrentSeries && (
                    <>
                      <circle
                        cx={xScale(activePoint.index)}
                        cy={yScale(activePoint.currentVal)}
                        r={7}
                        fill="var(--admin-primary)"
                        opacity={0.25}
                      />
                      <circle
                        cx={xScale(activePoint.index)}
                        cy={yScale(activePoint.currentVal)}
                        r={3.5}
                        fill="#FFFFFF"
                        stroke="var(--admin-primary)"
                        strokeWidth={2.5}
                      />
                    </>
                  )}
                </g>
              )}
            </svg>

            {/* ───────────────────────────────────────────────────────────── */}
            {/* FLOATING DATE TICKER PILL (SLIDES SMOOTHLY WITH CURSOR)       */}
            {/* ───────────────────────────────────────────────────────────── */}
            {hoverState.active && (
              <div
                className="pointer-events-none absolute z-50 transform -translate-x-1/2 transition-transform duration-75"
                style={{
                  left: Math.max(
                    padLeft + 32,
                    Math.min(svgDimensions.width - padRight - 32, hoverState.mouseX)
                  ),
                  bottom: 6,
                }}
              >
                <DateTicker
                  currentIndex={hoverState.closestIdx}
                  labels={tickerLabels}
                  visible={hoverState.active}
                />
              </div>
            )}

            {/* ───────────────────────────────────────────────────────────── */}
            {/* FLOATING MOTION TOOLTIP (TOP CARD ABOVE CROSSHAIR)            */}
            {/* ───────────────────────────────────────────────────────────── */}
            {hoverState.active && activePoint && (
              <div
                className="pointer-events-none absolute z-40 transform -translate-x-1/2 -translate-y-full rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.12)] min-w-[205px] transition-all duration-75"
                style={{
                  left: Math.min(
                    Math.max(hoverState.mouseX, 110),
                    svgDimensions.width - 110
                  ),
                  top: Math.max(
                    Math.min(
                      yScale(showCurrentSeries ? activePoint.currentVal : activePoint.previousVal),
                      yScale(showPreviousSeries ? activePoint.previousVal : activePoint.currentVal)
                    ) - 16,
                    14
                  ),
                }}
              >
                {/* Header Date & Velocity Badge */}
                <div className="text-[11.5px] font-bold text-[var(--admin-text-primary)] mb-2 pb-1.5 border-b border-[var(--admin-border)]/80 flex items-center justify-between">
                  <span>{activePoint.dateStr}</span>
                  <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                    {viewMode === "daily" ? "Daily Velocity" : "Cumulative"}
                  </span>
                </div>

                {/* Series Metric Rows */}
                <div className="space-y-1.5 text-xs">
                  {/* Current Period */}
                  {showCurrentSeries && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-[var(--admin-text-muted)] text-[11px]">
                        <span className="inline-block h-1.5 w-3 rounded-full bg-[var(--admin-primary)]" />
                        <span>Current</span>
                      </span>
                      <span className="font-bold font-mono text-[var(--admin-text-primary)] text-[12px]">
                        {metricMode === "revenue"
                          ? `${currencyPrefix}${activePoint.currentVal.toLocaleString("en-IN")}`
                          : `${activePoint.currentVal} orders`}
                      </span>
                    </div>
                  )}

                  {/* Previous Period */}
                  {showPreviousSeries && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-[var(--admin-text-muted)] text-[11px]">
                        <span className="inline-block h-1.5 w-3 border-t-2 border-dashed border-slate-400" />
                        <span>Previous</span>
                      </span>
                      <span className="font-medium font-mono text-[var(--admin-text-muted)] text-[12px]">
                        {metricMode === "revenue"
                          ? `${currencyPrefix}${activePoint.previousVal.toLocaleString("en-IN")}`
                          : `${activePoint.previousVal} orders`}
                      </span>
                    </div>
                  )}

                  {/* Variance Calculation */}
                  {showCurrentSeries && showPreviousSeries && (
                    <div className="pt-1.5 mt-1 border-t border-[var(--admin-border)]/70 flex items-center justify-between text-[11px]">
                      <span className="text-[var(--admin-text-muted)]">Period Delta</span>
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
                              "font-mono font-bold",
                              isPos ? "text-emerald-600" : "text-rose-600"
                            )}
                          >
                            {isPos ? "+" : "-"}
                            {metricMode === "revenue" ? currencyPrefix : ""}
                            {Math.abs(variance).toLocaleString("en-IN")} ({isPos ? "+" : ""}{variancePct}%)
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
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. BOTTOM SECTION: SUB-BREAKDOWN STRIP                              */}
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

          {/* Segment Dimension Switcher Capsule */}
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

        {/* Modern SaaS Segment Telemetry Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--admin-border)]/60 pt-1">
          {breakdownSegments.map((segment, idx) => {
            const Icon = segment.icon;
            return (
              <div
                key={segment.id}
                className={cn(
                  "group flex flex-col justify-between py-2 sm:py-1 transition-all duration-200",
                  idx === 0 ? "sm:pr-4" : idx === 1 ? "sm:px-4" : "sm:pl-4"
                )}
              >
                {/* Metric + Icon Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn("p-2 rounded-[9px] transition-transform duration-200 group-hover:scale-105", segment.iconBg)}>
                      <Icon size={15} strokeWidth={2.4} />
                    </div>
                    <span className="font-heading text-[18px] sm:text-[20px] font-extrabold text-[var(--admin-text-primary)] tabular-nums leading-tight">
                      <CountUp value={segment.count} />
                    </span>
                  </div>
                  <span className="text-[11.5px] font-mono font-bold text-[var(--admin-text-muted)] tabular-nums">
                    {segment.share}%
                  </span>
                </div>

                {/* Title & Share Context */}
                <div className="mt-2.5 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors">
                    {segment.title}
                  </span>
                  <span className="text-[10px] text-[var(--admin-text-muted)]/70 font-mono">
                    volume
                  </span>
                </div>

                {/* Color-Coded Indicator Track */}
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
