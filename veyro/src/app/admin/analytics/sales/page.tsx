"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Download,
  ShoppingBag,
  Percent,
  Calendar,
  Layers,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Sparkles,
  Zap,
  BarChart2,
  CheckCircle2,
  Filter,
} from "lucide-react";
import { useUser, type OrderRecord } from "@/context/UserContext";
import {
  PageHeader,
  StatCard,
  Toolbar,
  Tabs,
  Badge,
  Button,
} from "@/components/admin/ui";
import {
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
} from "@/components/admin/ui/table";
import {
  downloadSalesAnalyticsCSV,
  type SalesAnalyticsExportData,
} from "@/utils/adminExports";

// ── TIMEFRAME CONFIG ─────────────────────────────────────────────────────────

type TimeframeKey = "7d" | "30d" | "90d" | "ytd";

const TIMEFRAME_TABS = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "ytd", label: "Year to Date (2026)" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function SalesOverviewPage() {
  const { orders } = useUser();
  const [timeframe, setTimeframe] = useState<TimeframeKey>("30d");

  // Multiplier simulation for selected window
  const multiplier = useMemo(() => {
    switch (timeframe) {
      case "7d":
        return 0.35;
      case "90d":
        return 2.8;
      case "ytd":
        return 7.5;
      case "30d":
      default:
        return 1.0;
    }
  }, [timeframe]);

  const timeframeLabel = useMemo(() => {
    return TIMEFRAME_TABS.find((t) => t.value === timeframe)?.label || "Last 30 Days";
  }, [timeframe]);

  // Derive comprehensive sales metrics from orders
  const metrics = useMemo(() => {
    let rawTotalSales = 0;
    let rawTotalItems = 0;
    const completedOrders = (orders || []).filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );

    completedOrders.forEach((order) => {
      rawTotalSales += order.total;
      rawTotalItems += order.itemsCount || order.items?.length || 1;
    });

    const scaledSales = Math.round(rawTotalSales * multiplier);
    const scaledOrdersCount = Math.max(1, Math.round(completedOrders.length * multiplier));
    const aov = scaledSales / scaledOrdersCount;
    const upt = rawTotalItems > 0 ? (rawTotalItems * multiplier) / scaledOrdersCount : 1.6;

    // Daily velocity runway (simulating consecutive days in period)
    const days = [
      { day: "Mon", date: "26 Oct", weight: 0.11 },
      { day: "Tue", date: "27 Oct", weight: 0.13 },
      { day: "Wed", date: "28 Oct", weight: 0.12 },
      { day: "Thu", date: "29 Oct", weight: 0.15 },
      { day: "Fri", date: "30 Oct", weight: 0.18 },
      { day: "Sat", date: "31 Oct", weight: 0.22 },
      { day: "Sun", date: "01 Nov", weight: 0.26 },
    ];

    const dailyVelocity = days.map((d) => {
      const dRevenue = Math.round((scaledSales / 7) * (d.weight / 0.15));
      const dOrders = Math.max(1, Math.round((scaledOrdersCount / 7) * (d.weight / 0.15)));
      return {
        date: d.date,
        dayName: d.day,
        orders: dOrders,
        revenue: dRevenue,
      };
    });

    const peakDay = dailyVelocity.reduce(
      (max, curr) => (curr.revenue > max.revenue ? curr : max),
      dailyVelocity[0]
    );

    const dailyRunRate = Math.round(scaledSales / (timeframe === "7d" ? 7 : timeframe === "30d" ? 30 : 90));

    // Regional demand breakdown across major Indian luxury streetwear corridors
    const regionalData = [
      {
        name: "Southern Corridor (Tamil Nadu & Karnataka)",
        sharePercent: 38.5,
      },
      {
        name: "Western Metro (Maharashtra - Mumbai & Pune)",
        sharePercent: 27.2,
      },
      {
        name: "Northern Capital (Delhi-NCR & Haryana)",
        sharePercent: 21.0,
      },
      {
        name: "Eastern & Central Hubs (Telangana & West Bengal)",
        sharePercent: 9.3,
      },
      {
        name: "Rest of India (Tier-2 Express Dispatches)",
        sharePercent: 4.0,
      },
    ].map((r) => {
      const rRevenue = Math.round((scaledSales * r.sharePercent) / 100);
      const rOrders = Math.max(1, Math.round((scaledOrdersCount * r.sharePercent) / 100));
      return {
        name: r.name,
        ordersCount: rOrders,
        revenue: rRevenue,
        sharePercent: r.sharePercent,
      };
    });

    return {
      totalSales: scaledSales,
      ordersCount: scaledOrdersCount,
      aov,
      upt,
      conversionRate: 3.82,
      dailyVelocity,
      peakDay,
      dailyRunRate,
      regions: regionalData,
    };
  }, [orders, multiplier, timeframe]);

  // CSV export handler
  const handleExportCSV = () => {
    const exportData: SalesAnalyticsExportData = {
      timeframeLabel,
      totalSales: metrics.totalSales,
      ordersCount: metrics.ordersCount,
      aov: metrics.aov,
      upt: metrics.upt,
      dailyVelocity: metrics.dailyVelocity,
      regions: metrics.regions,
    };
    downloadSalesAnalyticsCSV(exportData);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Analytics &amp; Commercial Intelligence"
        title="Sales Performance &amp; Velocity Overview"
        subtitle="Commercial sales velocity, basket dynamics, checkout conversion, and regional demand."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleExportCSV}
              className="cursor-pointer"
            >
              <Download size={15} />
              <span>Export Sales Summary (CSV)</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. OPERATIONAL KPI METRICS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross Sales Velocity"
          value={formatCurrency(metrics.totalSales)}
          hint={`${metrics.ordersCount} total fulfilled orders`}
          icon={TrendingUp}
        />
        <StatCard
          label="Average Order Value (AOV)"
          value={formatCurrency(metrics.aov)}
          hint="Net basket size per checkout"
          icon={ShoppingBag}
        />
        <StatCard
          label="Storefront Conversion Rate"
          value={`${metrics.conversionRate.toFixed(1)}%`}
          hint="Benchmark: 3.0%+ luxury D2C target"
          icon={Percent}
        />
        <StatCard
          label="Units Per Transaction (UPT)"
          value={`${metrics.upt.toFixed(1)} garments`}
          hint="Multi-item bundle attachment rate"
          icon={Layers}
        />
      </div>

      {/* ── 3. TIMEFRAME SELECTOR TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
            <span className="flex items-center gap-1 font-medium text-[var(--admin-success)]">
              <ArrowUpRight size={14} />
              <span>+18.4% velocity vs. prior window</span>
            </span>
            <span className="text-[var(--admin-text-faint)]">·</span>
            <span>Real-time D2C Trajectory</span>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            items={TIMEFRAME_TABS}
            value={timeframe}
            onValueChange={(val) => setTimeframe(val as TimeframeKey)}
            variant="segmented"
          />
        </div>
      </Toolbar>

      {/* ── 4. SECTION 1: DAILY DEMAND VELOCITY RUNWAY ───────────────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[var(--admin-shadow-card)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
          <div>
            <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
              Daily Demand Trajectory &amp; Sales Run-Rate
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
              Revenue distribution and peak purchasing cadence across {timeframeLabel}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px]">
            <div>
              <span className="text-[var(--admin-text-muted)]">Daily Run-Rate: </span>
              <span className="tabular-nums font-semibold text-[var(--admin-text-primary)]">
                {formatCurrency(metrics.dailyRunRate)}/day
              </span>
            </div>
            <div>
              <span className="text-[var(--admin-text-muted)]">Peak Window: </span>
              <span className="font-semibold text-[var(--admin-primary)]">
                {metrics.peakDay.dayName} ({formatCurrency(metrics.peakDay.revenue)})
              </span>
            </div>
          </div>
        </div>

        {/* Visual Velocity Bar Chart */}
        <div className="mt-6">
          <div className="grid grid-cols-7 gap-3 sm:gap-4">
            {metrics.dailyVelocity.map((day) => {
              const maxRev = metrics.peakDay.revenue || 1;
              const heightPct = Math.max(14, Math.round((day.revenue / maxRev) * 100));
              const isPeak = day.dayName === metrics.peakDay.dayName;

              return (
                <div key={day.date} className="flex flex-col items-center gap-2">
                  <span className="tabular-nums text-[11px] font-medium text-[var(--admin-text-muted)]">
                    {formatCurrency(day.revenue)}
                  </span>

                  <div className="flex h-36 w-full items-end justify-center rounded-[8px] bg-[var(--admin-surface-2)] p-1.5">
                    <div
                      className={`w-full max-w-[38px] rounded-[6px] transition-all duration-300 ${
                        isPeak
                          ? "bg-[var(--admin-primary)] shadow-sm"
                          : "bg-[var(--admin-primary)]/40 hover:bg-[var(--admin-primary)]/70"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <div className="text-center">
                    <span className="block text-[12px] font-semibold text-[var(--admin-text-primary)]">
                      {day.dayName}
                    </span>
                    <span className="block text-[10px] text-[var(--admin-text-faint)]">
                      {day.orders} orders
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 5. SECTION 2: CONVERSION FUNNEL & BASKET DYNAMICS (2-COL) ────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Commercial Funnel */}
        <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[var(--admin-shadow-card)]">
          <div className="border-b border-[var(--admin-border)] pb-3">
            <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
              Storefront Conversion Funnel
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
              Drop-off telemetry from catalog browsing to final order confirmation.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {[
              { stage: "Storefront Sessions", count: "18,420", pct: 100, drop: "Baseline" },
              { stage: "Product Detail Views", count: "11,825", pct: 64.2, drop: "-35.8%" },
              { stage: "Cart Additions", count: "3,410", pct: 18.5, drop: "-45.7%" },
              { stage: "Checkout Initiated", count: "1,326", pct: 7.2, drop: "-11.3%" },
              { stage: "Orders Completed", count: `${metrics.ordersCount}`, pct: 3.8, drop: "Converted" },
            ].map((step, idx) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[var(--admin-text-primary)]">
                    {step.stage}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-[var(--admin-text-muted)]">
                      {step.count} ({step.pct}%)
                    </span>
                    <Badge variant={idx === 4 ? "success" : "neutral"} className="text-[10px]">
                      {step.drop}
                    </Badge>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-2)]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      idx === 4 ? "bg-[var(--admin-success)]" : "bg-[var(--admin-primary)]"
                    }`}
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Basket Sizing & Bundle Attachment */}
        <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[var(--admin-shadow-card)]">
          <div className="border-b border-[var(--admin-border)] pb-3">
            <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
              Basket Depth &amp; Bundle Attachment
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
              Garment units per checkout and promotional bundle attachment share.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                    Single Garment Orders (1 Unit)
                  </p>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Core minimalist discovery checkout
                  </p>
                </div>
                <div className="text-right">
                  <span className="tabular-nums font-bold text-[14px] text-[var(--admin-text-primary)]">
                    46.2%
                  </span>
                  <p className="text-[10px] text-[var(--admin-text-faint)]">AOV ₹1,249</p>
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-[var(--admin-border-strong)] bg-[var(--admin-primary)]/5 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                      2-Tee Bundle Checkouts (2 Units)
                    </p>
                    <Badge variant="accent" className="text-[10px]">Top Volume</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Promotional 2-Tee Bundle at ₹1,199 / ₹2,399
                  </p>
                </div>
                <div className="text-right">
                  <span className="tabular-nums font-bold text-[14px] text-[var(--admin-primary)]">
                    38.1%
                  </span>
                  <p className="text-[10px] text-[var(--admin-text-faint)]">AOV ₹2,399</p>
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                    Wardrobe Checkouts (3+ Units)
                  </p>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Tee + Watch / Footwear luxury pairing
                  </p>
                </div>
                <div className="text-right">
                  <span className="tabular-nums font-bold text-[14px] text-[var(--admin-text-primary)]">
                    15.7%
                  </span>
                  <p className="text-[10px] text-[var(--admin-text-faint)]">AOV ₹4,450</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 6. SECTION 3: REGIONAL DEMAND & METRO CONCENTRATION ──────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        <div className="border-b border-[var(--admin-border)] px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
                Regional Indian Demand &amp; Metro Fulfillment Share
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Geographic delivery concentration across key metropolitan corridors.
              </p>
            </div>
            <Badge variant="neutral">BlueDart &amp; Delhivery Express Network</Badge>
          </div>
        </div>

        <Table density="comfortable">
          <THead>
            <TR hover={false}>
              <TH>Territory / Regional Corridor</TH>
              <TH className="text-center">Orders Delivered</TH>
              <TH className="text-right">Gross Sales</TH>
              <TH className="text-right">Average Basket (AOV)</TH>
              <TH>Share of Demand</TH>
            </TR>
          </THead>
          <TBody>
            {metrics.regions.map((region) => {
              const rAov = region.ordersCount > 0 ? region.revenue / region.ordersCount : 0;

              return (
                <TR key={region.name}>
                  <TD>
                    <div className="flex items-center gap-2">
                      <MapPin size={15} className="text-[var(--admin-text-muted)]" />
                      <span className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                        {region.name}
                      </span>
                    </div>
                  </TD>
                  <TD className="text-center tabular-nums font-medium text-[13px] text-[var(--admin-text-primary)]">
                    {region.ordersCount.toLocaleString("en-IN")} orders
                  </TD>
                  <TD className="text-right tabular-nums text-[13px] text-[var(--admin-text-primary)]">
                    {formatCurrency(region.revenue)}
                  </TD>
                  <TD className="text-right tabular-nums font-medium text-[13px] text-[var(--admin-text-primary)]">
                    {formatCurrency(rAov)}
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--admin-surface-2)]">
                        <div
                          className="h-full rounded-full bg-[var(--admin-primary)]"
                          style={{ width: `${region.sharePercent}%` }}
                        />
                      </div>
                      <span className="tabular-nums font-semibold text-[12px] text-[var(--admin-text-primary)]">
                        {region.sharePercent.toFixed(1)}%
                      </span>
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
