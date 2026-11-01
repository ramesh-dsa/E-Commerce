"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Package,
  TrendingUp,
  Download,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  ArrowUpDown,
  ShoppingBag,
  DollarSign,
  Clock,
  Shirt,
  Sparkles,
  ArrowUpRight,
  Percent,
  Warehouse,
  Boxes,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { products as catalogProducts } from "@/data/products";
import type { Product } from "@/types";
import {
  PageHeader,
  StatCard,
  Toolbar,
  Tabs,
  Badge,
  Button,
  IconButton,
  Input,
  Drawer,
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
  downloadTopProductsCSV,
  type TopProductsExportData,
  type TopProductExportItem,
} from "@/utils/adminExports";

// ── TIMEFRAME CONFIG ─────────────────────────────────────────────────────────

type TimeframeKey = "7d" | "30d" | "90d" | "ytd";

const TIMEFRAME_TABS = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "ytd", label: "Year to Date" },
];

type CategoryFilter = "ALL" | "Clothing" | "Footwear" | "Watches";

const CATEGORY_TABS = [
  { value: "ALL", label: "All Collections" },
  { value: "Clothing", label: "Apparel & Tees" },
  { value: "Footwear", label: "Footwear" },
  { value: "Watches", label: "Watches & Horology" },
];

type SortKey = "revenue" | "units" | "margin" | "runway";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── PRODUCT MERCHANDISING BASELINE DATA ─────────────────────────────────────
// Seed realistic manufacturing COGS, baseline units sold, stock counts, and return rates
interface ProductMerchandisingProfile {
  cogs: number;
  baseUnits30d: number;
  stock: number;
  returnRate: number;
  sizeDistribution: Record<string, number>;
  primaryReturnReason: string;
}

const MERCHANDISING_MAP: Record<string, ProductMerchandisingProfile> = {
  // Tees
  "vey-tsh-ovr-001": {
    cogs: 380,
    baseUnits30d: 285,
    stock: 94,
    returnRate: 2.1,
    sizeDistribution: { S: 15, M: 40, L: 35, XL: 10 },
    primaryReturnReason: "Customer ordered one size larger than needed",
  },
  "vey-tsh-ovr-002": {
    cogs: 380,
    baseUnits30d: 218,
    stock: 62,
    returnRate: 2.8,
    sizeDistribution: { S: 20, M: 45, L: 25, XL: 10 },
    primaryReturnReason: "Color preference exchange (swapped for Black)",
  },
  "vey-tsh-ovr-003": {
    cogs: 395,
    baseUnits30d: 184,
    stock: 45,
    returnRate: 3.2,
    sizeDistribution: { S: 12, M: 38, L: 38, XL: 12 },
    primaryReturnReason: "Oversized silhouette too relaxed",
  },
  "vey-tsh-gfx-001": {
    cogs: 420,
    baseUnits30d: 165,
    stock: 38,
    returnRate: 1.9,
    sizeDistribution: { S: 18, M: 42, L: 30, XL: 10 },
    primaryReturnReason: "Gift size mismatch",
  },
  "vey-tsh-reg-001": {
    cogs: 340,
    baseUnits30d: 142,
    stock: 88,
    returnRate: 1.4,
    sizeDistribution: { S: 22, M: 48, L: 22, XL: 8 },
    primaryReturnReason: "Sizing reorder",
  },
  "vey-tsh-txt-001": {
    cogs: 440,
    baseUnits30d: 128,
    stock: 24,
    returnRate: 2.6,
    sizeDistribution: { S: 15, M: 35, L: 35, XL: 15 },
    primaryReturnReason: "Waffle texture touch & feel question",
  },
  // Footwear
  "vey-ftw-min-001": {
    cogs: 1150,
    baseUnits30d: 96,
    stock: 31,
    returnRate: 6.8,
    sizeDistribution: { "UK 7": 15, "UK 8": 35, "UK 9": 35, "UK 10": 15 },
    primaryReturnReason: "Sizing exchange (narrow toe box)",
  },
  "vey-ftw-min-002": {
    cogs: 1200,
    baseUnits30d: 84,
    stock: 19,
    returnRate: 7.2,
    sizeDistribution: { "UK 7": 12, "UK 8": 40, "UK 9": 36, "UK 10": 12 },
    primaryReturnReason: "Heel slip exchange for smaller size",
  },
  "vey-ftw-ret-001": {
    cogs: 1280,
    baseUnits30d: 72,
    stock: 14,
    returnRate: 8.4,
    sizeDistribution: { "UK 7": 10, "UK 8": 45, "UK 9": 35, "UK 10": 10 },
    primaryReturnReason: "Shoe size conversion from US to UK",
  },
  // Watches
  "vey-wtc-chr-001": {
    cogs: 2400,
    baseUnits30d: 58,
    stock: 22,
    returnRate: 1.1,
    sizeDistribution: { "40mm Steel": 60, "40mm Leather": 40 },
    primaryReturnReason: "Strap adjustment link removal assistance",
  },
  "vey-wtc-aut-001": {
    cogs: 3600,
    baseUnits30d: 46,
    stock: 12,
    returnRate: 0.8,
    sizeDistribution: { "42mm Noir": 100 },
    primaryReturnReason: "Buyer needed automatic winding guidance",
  },
  "vey-wtc-min-001": {
    cogs: 1850,
    baseUnits30d: 64,
    stock: 28,
    returnRate: 1.5,
    sizeDistribution: { "38mm Bone": 50, "38mm Silver": 50 },
    primaryReturnReason: "Dial diameter smaller than expected",
  },
};

// Default fallback generator for remaining catalog items
function getProductMerch(product: Product): ProductMerchandisingProfile {
  if (MERCHANDISING_MAP[product.id]) {
    return MERCHANDISING_MAP[product.id];
  }

  const isFootwear = product.category === "Footwear";
  const isWatch = product.category === "Watches" || (product.subcategory && product.subcategory.toLowerCase().includes("watch"));
  
  if (isWatch) {
    const cogs = Math.round(product.price * 0.38);
    return {
      cogs,
      baseUnits30d: 38,
      stock: 18,
      returnRate: 1.2,
      sizeDistribution: { "Standard Case": 100 },
      primaryReturnReason: "Band resizing request",
    };
  }

  if (isFootwear) {
    const cogs = Math.round(product.price * 0.42);
    return {
      cogs,
      baseUnits30d: 54,
      stock: 25,
      returnRate: 7.5,
      sizeDistribution: { "UK 7": 15, "UK 8": 40, "UK 9": 35, "UK 10": 10 },
      primaryReturnReason: "Footwear sizing half-size exchange",
    };
  }

  // Standard Tee / Apparel
  const cogs = Math.round(product.price * 0.32);
  return {
    cogs,
    baseUnits30d: 88,
    stock: 42,
    returnRate: 2.5,
    sizeDistribution: { S: 18, M: 42, L: 30, XL: 10 },
    primaryReturnReason: "Customer preferred different colorway",
  };
}

export interface MerchandisedProductItem {
  product: Product;
  rank: number;
  unitsSold: number;
  grossRevenue: number;
  factoryCogs: number;
  grossProfit: number;
  marginPercent: number;
  currentStock: number;
  dailyVelocity: number;
  daysRunway: number;
  returnRate: number;
  stockStatus: "In Stock" | "Low Stock" | "Critical" | "Out of Stock";
  sizeDistribution: Record<string, number>;
  primaryReturnReason: string;
}

export default function TopProductsPage() {
  const { orders } = useUser();
  const [timeframe, setTimeframe] = useState<TimeframeKey>("30d");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("revenue");
  const [searchQuery, setSearchQuery] = useState("");
  const [stockHealthFilter, setStockHealthFilter] = useState<"ALL" | "LOW_STOCK" | "HEALTHY">("ALL");
  const [selectedProduct, setSelectedProduct] = useState<MerchandisedProductItem | null>(null);

  // Timeframe multiplier for real-time aggregation scaling
  const multiplier = useMemo(() => {
    switch (timeframe) {
      case "7d":
        return 0.28;
      case "90d":
        return 2.75;
      case "ytd":
        return 7.2;
      case "30d":
      default:
        return 1.0;
    }
  }, [timeframe]);

  const timeframeLabel = useMemo(() => {
    return TIMEFRAME_TABS.find((t) => t.value === timeframe)?.label || "Last 30 Days";
  }, [timeframe]);

  // Aggregate orders by SKU to reflect dynamic real store orders
  const dynamicOrderCounts = useMemo(() => {
    const counts: Record<string, { units: number; revenue: number }> = {};
    const validOrders = (orders || []).filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );

    validOrders.forEach((order) => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item) => {
          const key = item.productId || item.productSlug || item.productName;
          if (!counts[key]) {
            counts[key] = { units: 0, revenue: 0 };
          }
          counts[key].units += item.quantity || 1;
          counts[key].revenue += item.totalPrice || (item.unitPrice * (item.quantity || 1));
        });
      }
    });

    return counts;
  }, [orders]);

  // Build complete merchandised product list
  const rankedProducts: MerchandisedProductItem[] = useMemo(() => {
    const rawList = catalogProducts.map((p) => {
      const merch = getProductMerch(p);
      const dynamic = dynamicOrderCounts[p.id] || dynamicOrderCounts[p.slug] || { units: 0, revenue: 0 };

      // Total units sold scaled to selected timeframe window
      const baseUnits = Math.round((merch.baseUnits30d + dynamic.units * 3) * multiplier);
      const unitsSold = Math.max(1, baseUnits);
      const grossRevenue = unitsSold * p.price;
      const totalCogs = unitsSold * merch.cogs;
      const grossProfit = grossRevenue - totalCogs;
      const marginPercent = grossRevenue > 0 ? (grossProfit / grossRevenue) * 100 : 0;

      // Current stock calculation and daily burn runway
      const currentStock = Math.max(0, merch.stock);
      const daysCount = timeframe === "7d" ? 7 : timeframe === "90d" ? 90 : timeframe === "ytd" ? 300 : 30;
      const dailyVelocity = parseFloat((unitsSold / daysCount).toFixed(1));
      const daysRunway = dailyVelocity > 0 ? Math.round(currentStock / dailyVelocity) : 999;

      let stockStatus: "In Stock" | "Low Stock" | "Critical" | "Out of Stock" = "In Stock";
      if (currentStock <= 0) {
        stockStatus = "Out of Stock";
      } else if (daysRunway <= 7) {
        stockStatus = "Critical";
      } else if (daysRunway <= 15) {
        stockStatus = "Low Stock";
      }

      return {
        product: p,
        rank: 0, // will assign after sorting
        unitsSold,
        grossRevenue,
        factoryCogs: merch.cogs,
        grossProfit,
        marginPercent,
        currentStock,
        dailyVelocity,
        daysRunway,
        returnRate: merch.returnRate,
        stockStatus,
        sizeDistribution: merch.sizeDistribution,
        primaryReturnReason: merch.primaryReturnReason,
      };
    });

    // Default sorting for ranking assignment (by Revenue)
    rawList.sort((a, b) => b.grossRevenue - a.grossRevenue);
    rawList.forEach((item, index) => {
      item.rank = index + 1;
    });

    return rawList;
  }, [dynamicOrderCounts, multiplier, timeframe]);

  // Filter & sort ranked products for UI display
  const displayedProducts = useMemo(() => {
    let list = [...rankedProducts];

    // Category filter
    if (categoryFilter !== "ALL") {
      list = list.filter((item) => {
        if (categoryFilter === "Clothing") return item.product.category === "Clothing";
        if (categoryFilter === "Footwear") return item.product.category === "Footwear";
        if (categoryFilter === "Watches") return item.product.category === "Watches" || item.product.subcategory.toLowerCase().includes("watch");
        return true;
      });
    }

    // Stock health filter
    if (stockHealthFilter === "LOW_STOCK") {
      list = list.filter((item) => item.stockStatus === "Low Stock" || item.stockStatus === "Critical");
    } else if (stockHealthFilter === "HEALTHY") {
      list = list.filter((item) => item.stockStatus === "In Stock");
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.product.name.toLowerCase().includes(q) ||
          item.product.sku.toLowerCase().includes(q) ||
          item.product.subcategoryTag.toLowerCase().includes(q)
      );
    }

    // User-selected sort
    list.sort((a, b) => {
      if (sortBy === "revenue") return b.grossRevenue - a.grossRevenue;
      if (sortBy === "units") return b.unitsSold - a.unitsSold;
      if (sortBy === "margin") return b.marginPercent - a.marginPercent;
      if (sortBy === "runway") return a.daysRunway - b.daysRunway;
      return 0;
    });

    return list;
  }, [rankedProducts, categoryFilter, stockHealthFilter, searchQuery, sortBy]);

  // Key performance statistics for top 4 StatCards
  const topKpis = useMemo(() => {
    if (rankedProducts.length === 0) {
      return {
        topRevenueProduct: null,
        fastestVelocityProduct: null,
        highestMarginProduct: null,
        catalogReturnRate: 0,
        totalRevenue: 0,
        totalUnits: 0,
        avgMargin: 0,
      };
    }

    const topRevenue = rankedProducts[0];
    const fastest = [...rankedProducts].sort((a, b) => b.dailyVelocity - a.dailyVelocity)[0];
    const highestMargin = [...rankedProducts].sort((a, b) => b.marginPercent - a.marginPercent)[0];

    const totalRevenue = rankedProducts.reduce((sum, p) => sum + p.grossRevenue, 0);
    const totalUnits = rankedProducts.reduce((sum, p) => sum + p.unitsSold, 0);
    const avgMargin =
      rankedProducts.reduce((sum, p) => sum + p.marginPercent, 0) / rankedProducts.length;
    const avgReturnRate =
      rankedProducts.reduce((sum, p) => sum + p.returnRate, 0) / rankedProducts.length;

    return {
      topRevenueProduct: topRevenue,
      fastestVelocityProduct: fastest,
      highestMarginProduct: highestMargin,
      catalogReturnRate: avgReturnRate,
      totalRevenue,
      totalUnits,
      avgMargin,
    };
  }, [rankedProducts]);

  // Handle Export CSV
  const handleExportCSV = () => {
    const exportData: TopProductsExportData = {
      timeframeLabel,
      totalRevenue: topKpis.totalRevenue,
      totalUnitsSold: topKpis.totalUnits,
      avgMarginPercent: topKpis.avgMargin,
      avgReturnRate: topKpis.catalogReturnRate,
      products: displayedProducts.map((p): TopProductExportItem => ({
        rank: p.rank,
        sku: p.product.sku,
        name: p.product.name,
        category: p.product.category,
        subcategoryTag: p.product.subcategoryTag,
        price: p.product.price,
        cogs: p.factoryCogs,
        unitsSold: p.unitsSold,
        grossRevenue: p.grossRevenue,
        grossProfit: p.grossProfit,
        marginPercent: p.marginPercent,
        stockRemaining: p.currentStock,
        daysRunway: p.daysRunway,
        returnRatePercent: p.returnRate,
        status: p.stockStatus,
      })),
    };

    downloadTopProductsCSV(exportData);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Commercial Intelligence"
        title="Top Products & Merchandising Velocity"
        subtitle="SKU-level performance rankings, realized gross margins, inventory depletion runway, and return friction intelligence."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Download size={14} />
              <span>Export SKU Report</span>
            </Button>
            <Link href="/admin/products">
              <Button
                variant="primary"
                size="sm"
                className="gap-1.5 font-medium cursor-pointer"
              >
                <Package size={14} />
                <span>Catalog Inventory</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* ── TIMEFRAME SELECTOR TABS ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
        <Tabs
          items={TIMEFRAME_TABS}
          value={timeframe}
          onValueChange={(val) => setTimeframe(val as TimeframeKey)}
          ariaLabel="Analytics timeframe"
        />
        <div className="flex items-center gap-2 text-[12px] text-[var(--admin-text-muted)]">
          <Clock size={13} className="text-[var(--admin-text-faint)]" />
          <span>Calculated against {timeframeLabel} order volumes</span>
        </div>
      </div>

      {/* ── STATCARDS ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Top Revenue Product */}
        <StatCard
          label="#1 Revenue Driver"
          value={
            topKpis.topRevenueProduct
              ? formatCurrency(topKpis.topRevenueProduct.grossRevenue)
              : "₹0"
          }
          hint={
            topKpis.topRevenueProduct
              ? `${topKpis.topRevenueProduct.product.name} (${topKpis.topRevenueProduct.unitsSold} units)`
              : "No sales recorded"
          }
          icon={TrendingUp}
        />

        {/* Card 2: Fastest Velocity SKU */}
        <StatCard
          label="Fastest Velocity SKU"
          value={
            topKpis.fastestVelocityProduct
              ? `${topKpis.fastestVelocityProduct.dailyVelocity} units/day`
              : "0 units/day"
          }
          hint={
            topKpis.fastestVelocityProduct
              ? `${topKpis.fastestVelocityProduct.product.name} (${topKpis.fastestVelocityProduct.daysRunway}d runway)`
              : "Calculating pacing"
          }
          icon={Sparkles}
        />

        {/* Card 3: Highest Gross Margin */}
        <StatCard
          label="Highest Margin Performer"
          value={
            topKpis.highestMarginProduct
              ? `${topKpis.highestMarginProduct.marginPercent.toFixed(1)}%`
              : "0%"
          }
          hint={
            topKpis.highestMarginProduct
              ? `${topKpis.highestMarginProduct.product.name} (₹${topKpis.highestMarginProduct.factoryCogs} COGS)`
              : "Realized gross margin"
          }
          icon={Percent}
        />

        {/* Card 4: Catalog Return Rate Friction */}
        <StatCard
          label="Catalog Return Friction"
          value={`${topKpis.catalogReturnRate.toFixed(1)}%`}
          hint="Blended return & sizing exchange rate"
          icon={AlertTriangle}
        />
      </div>

      {/* ── TOOLBAR / FILTERS ─────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          <Tabs
            items={CATEGORY_TABS}
            value={categoryFilter}
            onValueChange={(val) => setCategoryFilter(val as CategoryFilter)}
            ariaLabel="Product Category Filter"
          />

          {/* Quick Filter Pill Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStockHealthFilter("ALL")}
              className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors ${
                stockHealthFilter === "ALL"
                  ? "bg-[var(--admin-primary)] text-white font-semibold"
                  : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              All Stock ({rankedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setStockHealthFilter("LOW_STOCK")}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors ${
                stockHealthFilter === "LOW_STOCK"
                  ? "bg-amber-600 text-white font-semibold"
                  : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              <AlertTriangle size={12} />
              <span>Stockout Alerts (&le;15d)</span>
            </button>
            <button
              type="button"
              onClick={() => setStockHealthFilter("HEALTHY")}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors ${
                stockHealthFilter === "HEALTHY"
                  ? "bg-emerald-600 text-white font-semibold"
                  : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              <CheckCircle2 size={12} />
              <span>Healthy Runway</span>
            </button>
          </div>
        </div>

        {/* Search & Sort Bar */}
        <Toolbar
          actions={
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--admin-text-faint)]">
                Sort By:
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSortBy("revenue")}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    sortBy === "revenue"
                      ? "bg-[var(--admin-surface-3)] text-[var(--admin-primary)] font-semibold"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  }`}
                >
                  Revenue
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("units")}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    sortBy === "units"
                      ? "bg-[var(--admin-surface-3)] text-[var(--admin-primary)] font-semibold"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  }`}
                >
                  Units
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("margin")}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    sortBy === "margin"
                      ? "bg-[var(--admin-surface-3)] text-[var(--admin-primary)] font-semibold"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  }`}
                >
                  Margin %
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("runway")}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    sortBy === "runway"
                      ? "bg-[var(--admin-surface-3)] text-[var(--admin-primary)] font-semibold"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  }`}
                >
                  Runway (Urgent)
                </button>
              </div>
            </div>
          }
        >
          <div className="relative w-full max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
            />
            <Input
              placeholder="Filter by SKU or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
            />
          </div>
        </Toolbar>
      </div>

      {/* ── RANKED MERCHANDISING TABLE ─────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
              SKU Performance Leaderboard
            </h3>
            <span className="text-xs text-[var(--admin-text-muted)]">
              ({displayedProducts.length} of {catalogProducts.length} SKUs listed)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">
            Window: {timeframeLabel}
          </span>
        </div>

        <Table>
          <THead>
            <TR>
              <TH className="w-12 text-center">Rank</TH>
              <TH>Product & SKU Code</TH>
              <TH className="text-right">Retail / COGS</TH>
              <TH className="text-right">Units Sold</TH>
              <TH className="text-right">Gross Sales</TH>
              <TH className="text-right">Realized Margin</TH>
              <TH className="text-center">Runway & Stock</TH>
              <TH className="text-center">Return Friction</TH>
              <TH className="text-right">Action</TH>
            </TR>
          </THead>
          <TBody>
            {displayedProducts.length === 0 ? (
              <TR>
                <TD colSpan={9} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                  No products matched your query or filter criteria.
                </TD>
              </TR>
            ) : (
              displayedProducts.map((item) => {
                const isTop3 = item.rank <= 3;
                return (
                  <TR
                    key={item.product.id}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer"
                    onClick={() => setSelectedProduct(item)}
                  >
                    {/* Rank Badge */}
                    <TD className="text-center font-mono font-bold text-xs">
                      {isTop3 ? (
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            item.rank === 1
                              ? "bg-amber-100 text-amber-800 border border-amber-300"
                              : item.rank === 2
                              ? "bg-neutral-200 text-neutral-800 border border-neutral-300"
                              : "bg-orange-100 text-orange-800 border border-orange-200"
                          }`}
                        >
                          {item.rank}
                        </span>
                      ) : (
                        <span className="text-[var(--admin-text-muted)]">#{item.rank}</span>
                      )}
                    </TD>

                    {/* Thumbnail, Name, SKU */}
                    <TD>
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
                          {item.product.imageUrl ? (
                            <Image
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--admin-text-faint)]">
                              <Shirt size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-xs text-[var(--admin-text-primary)] truncate">
                              {item.product.name}
                            </span>
                            {item.product.badge && (
                              <span className="rounded bg-neutral-100 px-1 py-0.2 text-[9px] font-semibold text-neutral-700 uppercase">
                                {item.product.badge}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                              {item.product.sku}
                            </span>
                            <span className="text-[10px] text-[var(--admin-text-faint)]">•</span>
                            <span className="text-[10px] text-[var(--admin-text-muted)]">
                              {item.product.subcategoryTag || item.product.category}
                            </span>
                          </div>
                        </div>
                      </div>
                    </TD>

                    {/* Retail / Factory COGS */}
                    <TD className="text-right">
                      <div className="text-xs font-semibold text-[var(--admin-text-primary)] font-mono">
                        {formatCurrency(item.product.price)}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                        COGS: {formatCurrency(item.factoryCogs)}
                      </div>
                    </TD>

                    {/* Units Sold */}
                    <TD className="text-right font-mono font-medium text-xs text-[var(--admin-text-primary)]">
                      {item.unitsSold.toLocaleString("en-IN")}{" "}
                      <span className="text-[10px] text-[var(--admin-text-muted)] font-sans">
                        pcs
                      </span>
                    </TD>

                    {/* Gross Sales */}
                    <TD className="text-right">
                      <div className="text-xs font-bold text-[var(--admin-text-primary)] font-mono">
                        {formatCurrency(item.grossRevenue)}
                      </div>
                      <div className="text-[10px] text-emerald-600 font-mono">
                        Profit: {formatCurrency(item.grossProfit)}
                      </div>
                    </TD>

                    {/* Realized Margin % */}
                    <TD className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                          item.marginPercent >= 65
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : item.marginPercent >= 55
                            ? "bg-neutral-100 text-neutral-800 border border-neutral-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {item.marginPercent.toFixed(1)}%
                      </span>
                    </TD>

                    {/* Runway & Stock Status */}
                    <TD className="text-center">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            item.stockStatus === "Critical"
                              ? "bg-rose-100 text-rose-800 font-bold"
                              : item.stockStatus === "Low Stock"
                              ? "bg-amber-100 text-amber-800 font-semibold"
                              : item.stockStatus === "Out of Stock"
                              ? "bg-neutral-800 text-white font-bold"
                              : "bg-emerald-100 text-emerald-800 font-medium"
                          }`}
                        >
                          {item.daysRunway <= 15
                            ? `${item.daysRunway}d runway (${item.currentStock} left)`
                            : `Healthy (${item.currentStock} pcs)`}
                        </span>
                        <span className="text-[10px] text-[var(--admin-text-faint)] mt-0.5">
                          ~{item.dailyVelocity}/day burn
                        </span>
                      </div>
                    </TD>

                    {/* Return Friction */}
                    <TD className="text-center">
                      <span
                        className={`text-xs font-mono font-medium ${
                          item.returnRate > 5.0
                            ? "text-rose-600 font-bold"
                            : item.returnRate > 3.0
                            ? "text-amber-600"
                            : "text-[var(--admin-text-muted)]"
                        }`}
                      >
                        {item.returnRate.toFixed(1)}%
                      </span>
                    </TD>

                    {/* Action Button */}
                    <TD className="text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedProduct(item)}
                        className="h-7 px-2 text-xs text-[var(--admin-primary)] font-medium gap-1"
                      >
                        <span>Analyze</span>
                        <ChevronRight size={13} />
                      </Button>
                    </TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>
      </div>

      {/* ── PRODUCT DEEP INSPECTION DRAWER ──────────────────────────────── */}
      {selectedProduct && (
        <Drawer
          open={Boolean(selectedProduct)}
          onClose={() => setSelectedProduct(null)}
          size="lg"
          title={`SKU Velocity Analysis: ${selectedProduct.product.name}`}
          description={`Comprehensive merchandising velocity, variant sizing splits, and Tirupur reorder schedule.`}
          footer={
            <div className="flex items-center justify-between w-full">
              <Link
                href={`/${selectedProduct.product.slug}`}
                target="_blank"
                className="text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] flex items-center gap-1"
              >
                <span>View on Storefront</span>
                <ExternalLink size={12} />
              </Link>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedProduct(null)}
                >
                  Close
                </Button>
                <Link href="/admin/products">
                  <Button variant="primary" size="sm">
                    Manage Stock in Catalog
                  </Button>
                </Link>
              </div>
            </div>
          }
        >
          <div className="space-y-6 text-sm">
            {/* Merchandising Hero Card */}
            <div className="flex items-start gap-4 p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
              <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                {selectedProduct.product.imageUrl ? (
                  <Image
                    src={selectedProduct.product.imageUrl}
                    alt={selectedProduct.product.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[var(--admin-text-faint)]">
                    <Shirt size={24} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[var(--admin-text-muted)]">
                    {selectedProduct.product.sku}
                  </span>
                  <Badge variant="neutral">Rank #{selectedProduct.rank}</Badge>
                </div>
                <h3 className="font-heading font-bold text-base text-[var(--admin-text-primary)] mt-0.5 truncate">
                  {selectedProduct.product.name}
                </h3>
                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                  {selectedProduct.product.category} • {selectedProduct.product.material || "Premium Quality"}
                </p>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[var(--admin-border)]">
                  <div>
                    <span className="text-[10px] text-[var(--admin-text-faint)] uppercase block">
                      Retail Price
                    </span>
                    <span className="font-mono font-bold text-xs text-[var(--admin-text-primary)]">
                      {formatCurrency(selectedProduct.product.price)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--admin-text-faint)] uppercase block">
                      Factory COGS
                    </span>
                    <span className="font-mono font-bold text-xs text-[var(--admin-text-muted)]">
                      {formatCurrency(selectedProduct.factoryCogs)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--admin-text-faint)] uppercase block">
                      Gross Margin
                    </span>
                    <span className="font-mono font-bold text-xs text-emerald-600">
                      {selectedProduct.marginPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Performance Metrics Breakdown */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-faint)] mb-2">
                Velocity & Profit Economics ({timeframeLabel})
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <span className="text-[11px] text-[var(--admin-text-muted)] block">Units Dispatched</span>
                  <span className="font-mono font-bold text-base text-[var(--admin-text-primary)]">
                    {selectedProduct.unitsSold} pcs
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <span className="text-[11px] text-[var(--admin-text-muted)] block">Gross Sales</span>
                  <span className="font-mono font-bold text-base text-[var(--admin-text-primary)]">
                    {formatCurrency(selectedProduct.grossRevenue)}
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <span className="text-[11px] text-[var(--admin-text-muted)] block">Gross Profit</span>
                  <span className="font-mono font-bold text-base text-emerald-600">
                    {formatCurrency(selectedProduct.grossProfit)}
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <span className="text-[11px] text-[var(--admin-text-muted)] block">Daily Sales Burn</span>
                  <span className="font-mono font-bold text-base text-[var(--admin-text-primary)]">
                    ~{selectedProduct.dailyVelocity} pcs/d
                  </span>
                </div>
              </div>
            </div>

            {/* Inventory Runway & Reorder Alert */}
            <div className="p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Warehouse size={16} className="text-[var(--admin-primary)]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                    Inventory Depletion Runway
                  </h4>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                    selectedProduct.stockStatus === "Critical"
                      ? "bg-rose-100 text-rose-800"
                      : selectedProduct.stockStatus === "Low Stock"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {selectedProduct.stockStatus} ({selectedProduct.daysRunway} Days Left)
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--admin-text-muted)]">Warehouse Stock Available:</span>
                  <span className="font-mono font-bold text-[var(--admin-text-primary)]">
                    {selectedProduct.currentStock} units
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--admin-text-muted)]">Burn Rate:</span>
                  <span className="font-mono text-[var(--admin-text-primary)]">
                    {selectedProduct.dailyVelocity} units sold per day
                  </span>
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-[var(--admin-border)]">
                  <span className="text-[var(--admin-text-muted)] font-medium">Reorder Recommendation:</span>
                  <span className="font-medium text-amber-700">
                    PO of {Math.max(100, Math.round(selectedProduct.dailyVelocity * 30))} units advised
                  </span>
                </div>
              </div>
            </div>

            {/* Variant / Sizing Share Breakdown */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-faint)] mb-2">
                Variant Size Share & Demand Distribution
              </h4>
              <div className="border border-[var(--admin-border)] rounded-xl overflow-hidden bg-[var(--admin-surface)]">
                <Table>
                  <THead>
                    <TR>
                      <TH>Size / Variant</TH>
                      <TH className="text-right">Share of Sales %</TH>
                      <TH className="text-right">Units Sold (Est.)</TH>
                      <TH className="text-right">Variant Stock</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {Object.entries(selectedProduct.sizeDistribution).map(([size, share]) => {
                      const estUnits = Math.round((selectedProduct.unitsSold * share) / 100);
                      const estVariantStock = Math.round((selectedProduct.currentStock * share) / 100);
                      return (
                        <TR key={size}>
                          <TD className="font-mono font-bold text-xs">{size}</TD>
                          <TD className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 h-1.5 bg-[var(--admin-surface-3)] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[var(--admin-primary)] rounded-full"
                                  style={{ width: `${share}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs">{share}%</span>
                            </div>
                          </TD>
                          <TD className="text-right font-mono text-xs">{estUnits} pcs</TD>
                          <TD className="text-right font-mono text-xs font-semibold">
                            {estVariantStock} pcs
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </div>
            </div>

            {/* Return Friction & Customer Feedback */}
            <div className="p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  Return & Exchange Friction
                </span>
                <span className="font-mono font-bold text-xs text-rose-600">
                  {selectedProduct.returnRate.toFixed(1)}% Return Rate
                </span>
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                <strong className="text-[var(--admin-text-primary)]">Dominant Return Driver: </strong>
                {selectedProduct.primaryReturnReason}
              </p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
