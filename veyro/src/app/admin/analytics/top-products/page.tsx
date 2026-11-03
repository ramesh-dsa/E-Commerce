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
  ChevronLeft,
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
  Badge,
  Button,
  IconButton,
  Input,
  Drawer,
  Toolbar,
  cn,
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
  // Watches & Horology (Correct IDs and verified baseline data)
  "vey-wat-swa-015": {
    cogs: 41800,
    baseUnits30d: 38,
    stock: 14,
    returnRate: 0.9,
    sizeDistribution: { "30mm Case": 100 },
    primaryReturnReason: "Sizing fit inquiry",
  },
  "vey-wat-chr-001": {
    cogs: 19000,
    baseUnits30d: 34,
    stock: 22,
    returnRate: 1.4,
    sizeDistribution: { "42mm Case": 100 },
    primaryReturnReason: "Strap adjustment link removal assistance",
  },
  "vey-wat-ale-011": {
    cogs: 13300,
    baseUnits30d: 31,
    stock: 18,
    returnRate: 1.1,
    sizeDistribution: { "40mm Case": 100 },
    primaryReturnReason: "Leather strap buckle fit",
  },
  "vey-wat-div-003": {
    cogs: 11400,
    baseUnits30d: 28,
    stock: 19,
    returnRate: 1.8,
    sizeDistribution: { "45mm Case": 100 },
    primaryReturnReason: "Silicone strap wrist tightness",
  },
  "vey-wat-aut-002": {
    cogs: 5700,
    baseUnits30d: 46,
    stock: 25,
    returnRate: 2.1,
    sizeDistribution: { "40mm Case": 100 },
    primaryReturnReason: "Leather strap color exchange",
  },
  "vey-wat-skl-005": {
    cogs: 3420,
    baseUnits30d: 41,
    stock: 20,
    returnRate: 1.3,
    sizeDistribution: { "40mm Case": 100 },
    primaryReturnReason: "Automatic mechanical winding inquiry",
  },
  "vey-wat-fos-009": {
    cogs: 3598,
    baseUnits30d: 44,
    stock: 26,
    returnRate: 2.3,
    sizeDistribution: { "44mm Case": 100 },
    primaryReturnReason: "Chronograph zeroing question",
  },
  "vey-wat-emr-007": {
    cogs: 2800,
    baseUnits30d: 55,
    stock: 31,
    returnRate: 1.7,
    sizeDistribution: { "32mm Case": 100 },
    primaryReturnReason: "Bangle clasp adjustment",
  },
  "vey-wat-sol-008": {
    cogs: 2274,
    baseUnits30d: 62,
    stock: 36,
    returnRate: 2.0,
    sizeDistribution: { "34mm Case": 100 },
    primaryReturnReason: "Resin center link sizing",
  },
  "vey-wat-pan-006": {
    cogs: 2090,
    baseUnits30d: 68,
    stock: 32,
    returnRate: 2.9,
    sizeDistribution: { "44mm Case": 100 },
    primaryReturnReason: "Tire-tread strap comfort",
  },
  "vey-wat-cas-010": {
    cogs: 1698,
    baseUnits30d: 85,
    stock: 48,
    returnRate: 1.2,
    sizeDistribution: { "36mm Case": 100 },
    primaryReturnReason: "Clasp adjustment slider",
  },
  "vey-wat-drz-004": {
    cogs: 1440,
    baseUnits30d: 74,
    stock: 34,
    returnRate: 1.5,
    sizeDistribution: { "37mm Case": 100 },
    primaryReturnReason: "Bracelet pin sizing question",
  },
};

// Default fallback generator for remaining catalog items
function getProductMerch(product: Product): ProductMerchandisingProfile {
  if (MERCHANDISING_MAP[product.id]) {
    return MERCHANDISING_MAP[product.id];
  }

  // Deterministic seed for realistic, varied merchandising figures
  const hash = product.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const isWatch =
    product.category === "Watches" ||
    (product.subcategory && product.subcategory.toLowerCase().includes("watch"));
  const isFootwear = product.category === "Footwear";

  if (isWatch) {
    const cogsRatio = 0.35 + (hash % 8) * 0.01;
    const cogs = Math.round(product.price * cogsRatio);
    const baseUnits30d = Math.max(14, Math.round(300000 / Math.max(product.price, 3000)) + (hash % 10));
    const stock = Math.max(6, (hash % 25) + 8);
    const returnRate = parseFloat((0.8 + (hash % 15) * 0.1).toFixed(1));
    return {
      cogs,
      baseUnits30d,
      stock,
      returnRate,
      sizeDistribution: { "Standard Case": 100 },
      primaryReturnReason: "Band resizing assistance request",
    };
  }

  if (isFootwear) {
    const cogsRatio = 0.38 + (hash % 8) * 0.01;
    const cogs = Math.round(product.price * cogsRatio);
    const baseUnits30d = Math.max(30, Math.round(180000 / Math.max(product.price, 1200)) + (hash % 15));
    const stock = Math.max(12, (hash % 35) + 10);
    const returnRate = parseFloat((4.5 + (hash % 30) * 0.1).toFixed(1));
    return {
      cogs,
      baseUnits30d,
      stock,
      returnRate,
      sizeDistribution: { "UK 7": 15, "UK 8": 40, "UK 9": 35, "UK 10": 10 },
      primaryReturnReason: "Footwear sizing half-size exchange",
    };
  }

  // Standard Apparel
  const cogsRatio = 0.28 + (hash % 8) * 0.01;
  const cogs = Math.round(product.price * cogsRatio);
  const baseUnits30d = Math.max(45, Math.round(160000 / Math.max(product.price, 700)) + (hash % 25));
  const stock = Math.max(15, (hash % 60) + 15);
  const returnRate = parseFloat((1.5 + (hash % 20) * 0.1).toFixed(1));
  return {
    cogs,
    baseUnits30d,
    stock,
    returnRate,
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

  // Pagination state (default: 10 per page for clean vertical rhythm)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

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

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(displayedProducts.length / pageSize));
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return displayedProducts.slice(startIndex, startIndex + pageSize);
  }, [displayedProducts, currentPage, pageSize]);

  // Category distribution counts across current timeframe
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: rankedProducts.length,
      Clothing: 0,
      Footwear: 0,
      Watches: 0,
    };
    rankedProducts.forEach((item) => {
      if (item.product.category === "Clothing") counts.Clothing++;
      else if (item.product.category === "Footwear") counts.Footwear++;
      else if (
        item.product.category === "Watches" ||
        item.product.subcategory.toLowerCase().includes("watch")
      ) {
        counts.Watches++;
      }
    });
    return counts;
  }, [rankedProducts]);

  // Stock health counts based on currently selected category
  const stockCounts = useMemo(() => {
    const inCategory = rankedProducts.filter((item) => {
      if (categoryFilter === "ALL") return true;
      if (categoryFilter === "Clothing") return item.product.category === "Clothing";
      if (categoryFilter === "Footwear") return item.product.category === "Footwear";
      if (categoryFilter === "Watches") {
        return (
          item.product.category === "Watches" ||
          item.product.subcategory.toLowerCase().includes("watch")
        );
      }
      return true;
    });

    let low = 0;
    let healthy = 0;
    inCategory.forEach((item) => {
      if (item.stockStatus === "Low Stock" || item.stockStatus === "Critical") {
        low++;
      } else {
        healthy++;
      }
    });

    return { total: inCategory.length, low, healthy };
  }, [rankedProducts, categoryFilter]);

  // Filter change handlers that automatically reset pagination
  const handleTimeframeChange = (val: TimeframeKey) => {
    setTimeframe(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: CategoryFilter) => {
    setCategoryFilter(val);
    setCurrentPage(1);
  };

  const handleStockHealthChange = (val: "ALL" | "LOW_STOCK" | "HEALTHY") => {
    setStockHealthFilter(val);
    setCurrentPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleSortChange = (val: SortKey) => {
    setSortBy(val);
    setCurrentPage(1);
  };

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
    <div className="space-y-6 pb-16 pt-2 sm:pt-4">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Commercial Intelligence"
        title="Top Products & Merchandising Velocity"
        subtitle="SKU-level performance rankings, realized gross margins, inventory depletion runway, and return friction."
        actions={
          <div className="flex items-center gap-2">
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
                variant="secondary"
                size="sm"
                className="gap-1.5 font-semibold bg-[var(--admin-text-primary)] hover:bg-[var(--admin-text-primary)]/90 text-[var(--admin-surface)] border border-transparent shadow-xs cursor-pointer"
              >
                <Package size={14} />
                <span>Catalog Inventory</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* ── TIMEFRAME SELECTOR TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        className="-mt-2 mb-2"
        actions={
          <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
            <Clock size={13} className="text-[var(--admin-text-faint)]" />
            <span>
              Telemetry calibrated against{" "}
              <span className="font-semibold text-[var(--admin-text-primary)]">
                {timeframeLabel}
              </span>{" "}
              order volumes
            </span>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Time Horizon:
          </span>
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--admin-surface-2)] border border-[var(--admin-border)] gap-0.5">
            {TIMEFRAME_TABS.map((tab) => {
              const active = timeframe === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleTimeframeChange(tab.value as TimeframeKey)}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-md font-medium transition-all cursor-pointer",
                    active
                      ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </Toolbar>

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
              ? `${topKpis.highestMarginProduct.product.name} (₹${topKpis.highestMarginProduct.factoryCogs.toLocaleString("en-IN")} COGS)`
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

      {/* ── RANKED MERCHANDISING TABLE WORKSTATION ──────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
        {/* Card Top Strip: Category Tabs & Stock Health Filter */}
        <div className="border-b border-[var(--admin-border)] px-4 sm:px-5 pt-3 pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--admin-surface)]">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 sm:gap-2 -mb-px overflow-x-auto scrollbar-none">
            {CATEGORY_TABS.map((cat) => {
              const active = categoryFilter === cat.value;
              const count = categoryCounts[cat.value] ?? 0;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => handleCategoryChange(cat.value as CategoryFilter)}
                  className={cn(
                    "pb-3 px-2 sm:px-3 text-xs font-medium transition-all border-b-2 cursor-pointer flex items-center gap-2 whitespace-nowrap",
                    active
                      ? "border-[var(--admin-text-primary)] text-[var(--admin-text-primary)] font-semibold"
                      : "border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:border-[var(--admin-border)]"
                  )}
                >
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] tabular-nums font-mono",
                      active
                        ? "bg-[var(--admin-text-primary)]/10 text-[var(--admin-text-primary)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stock Health Segmented Filter */}
          <div className="inline-flex items-center p-0.5 mb-2.5 rounded-lg bg-[var(--admin-surface-2)] border border-[var(--admin-border)] gap-0.5 shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => handleStockHealthChange("ALL")}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-medium",
                stockHealthFilter === "ALL"
                  ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              )}
            >
              All Stock ({stockCounts.total})
            </button>
            <button
              type="button"
              onClick={() => handleStockHealthChange("LOW_STOCK")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-medium",
                stockHealthFilter === "LOW_STOCK"
                  ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
              <span>Stockout Alerts ({stockCounts.low})</span>
            </button>
            <button
              type="button"
              onClick={() => handleStockHealthChange("HEALTHY")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-medium",
                stockHealthFilter === "HEALTHY"
                  ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              <span>Healthy Runway ({stockCounts.healthy})</span>
            </button>
          </div>
        </div>

        {/* Card Sub-Strip: Search, Sort & SKU Count */}
        <div className="px-4 sm:px-5 py-2.5 bg-[var(--admin-surface-2)]/30 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)] pointer-events-none"
            />
            <Input
              placeholder="Filter by SKU or title..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-8 text-xs h-8 bg-[var(--admin-surface)]"
            />
          </div>

          {/* Right: Showing Count & User Sort Selector */}
          <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
            <span className="text-xs text-[var(--admin-text-muted)] tabular-nums hidden sm:inline">
              Showing <span className="font-semibold text-[var(--admin-text-primary)]">{displayedProducts.length}</span> of {stockCounts.total} SKUs
            </span>

            <div className="h-4 w-px bg-[var(--admin-border)] hidden sm:block" />

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--admin-text-faint)]">
                Sort:
              </span>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--admin-surface-2)] border border-[var(--admin-border)] gap-0.5">
                {(
                  [
                    { key: "revenue", label: "Revenue" },
                    { key: "units", label: "Units" },
                    { key: "margin", label: "Margin %" },
                    { key: "runway", label: "Runway (Urgent)" },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSortChange(key)}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-medium",
                      sortBy === key
                        ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Table>
          <THead>
            <TR>
              <TH className="w-14 text-center">Rank</TH>
              <TH className="text-left min-w-[240px]">Product & SKU Code</TH>
              <TH className="text-right min-w-[110px]">Retail / COGS</TH>
              <TH className="text-right min-w-[90px]">Units Sold</TH>
              <TH className="text-right min-w-[120px]">Gross Sales</TH>
              <TH className="text-right min-w-[110px]">Realized Margin</TH>
              <TH className="text-center min-w-[140px]">Runway & Stock</TH>
              <TH className="text-center min-w-[100px]">Return Friction</TH>
              <TH className="text-right min-w-[80px]">Action</TH>
            </TR>
          </THead>
          <TBody>
            {paginatedProducts.length === 0 ? (
              <TR>
                <TD colSpan={9} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                  No products matched your query or filter criteria.
                </TD>
              </TR>
            ) : (
              paginatedProducts.map((item) => {
                return (
                  <TR
                    key={item.product.id}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer group"
                    onClick={() => setSelectedProduct(item)}
                  >
                    {/* Rank Badge - Uniform, consistent, professional across all rows */}
                    <TD className="text-center">
                      <div className="flex items-center justify-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-mono font-semibold tabular-nums border border-[var(--admin-border)] shrink-0">
                          {item.rank}
                        </span>
                      </div>
                    </TD>

                    {/* Thumbnail, Name, SKU */}
                    <TD className="text-left">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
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
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-xs text-[var(--admin-text-primary)] truncate max-w-[180px] sm:max-w-[260px]">
                              {item.product.name}
                            </span>
                            {item.product.badge && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold uppercase bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border)]">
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
                      <div className="text-xs font-semibold text-[var(--admin-text-primary)] font-mono tabular-nums">
                        {formatCurrency(item.product.price)}
                      </div>
                      <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono tabular-nums">
                        COGS: {formatCurrency(item.factoryCogs)}
                      </div>
                    </TD>

                    {/* Units Sold */}
                    <TD className="text-right">
                      <span className="font-mono font-semibold text-xs text-[var(--admin-text-primary)] tabular-nums">
                        {item.unitsSold.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[10px] text-[var(--admin-text-muted)] ml-1 font-sans">
                        pcs
                      </span>
                    </TD>

                    {/* Gross Sales */}
                    <TD className="text-right">
                      <div className="text-xs font-bold text-[var(--admin-text-primary)] font-mono tabular-nums">
                        {formatCurrency(item.grossRevenue)}
                      </div>
                      <div className="text-[10.5px] text-emerald-600 font-mono tabular-nums">
                        Profit: {formatCurrency(item.grossProfit)}
                      </div>
                    </TD>

                    {/* Realized Margin % */}
                    <TD className="text-right">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center px-2 py-0.5 rounded-[6px] text-xs font-mono font-semibold tabular-nums border",
                          item.marginPercent >= 65
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                            : item.marginPercent >= 55
                            ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border-[var(--admin-border)]"
                            : "bg-amber-50 text-amber-800 border-amber-200/70"
                        )}
                      >
                        {item.marginPercent.toFixed(1)}%
                      </span>
                    </TD>

                    {/* Runway & Stock Status */}
                    <TD className="text-center">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-semibold border tabular-nums",
                            item.stockStatus === "Critical"
                              ? "bg-rose-50 text-rose-700 border-rose-200/70"
                              : item.stockStatus === "Low Stock"
                              ? "bg-amber-50 text-amber-800 border-amber-200/70"
                              : item.stockStatus === "Out of Stock"
                              ? "bg-neutral-800 text-white border-neutral-700"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200/70"
                          )}
                        >
                          {item.daysRunway <= 15
                            ? `${item.daysRunway}d runway (${item.currentStock} left)`
                            : `Healthy (${item.currentStock} pcs)`}
                        </span>
                        <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 tabular-nums font-mono">
                          ~{item.dailyVelocity}/day burn
                        </span>
                      </div>
                    </TD>

                    {/* Return Friction */}
                    <TD className="text-center">
                      <span
                        className={cn(
                          "text-xs font-mono font-semibold tabular-nums",
                          item.returnRate > 5.0
                            ? "text-rose-600"
                            : item.returnRate > 3.0
                            ? "text-amber-600"
                            : "text-[var(--admin-text-muted)]"
                        )}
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
                        className="h-7 px-2 text-xs text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] font-medium gap-1 cursor-pointer"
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

        {/* ── INTEGRATED TABLE FOOTER & PAGINATION ─────────────────────── */}
        {displayedProducts.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/50 px-5 py-3 text-xs">
            <div className="text-[var(--admin-text-muted)]">
              Showing{" "}
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {(currentPage - 1) * pageSize + 1}
              </span>
              –
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {Math.min(currentPage * pageSize, displayedProducts.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {displayedProducts.length}
              </span>{" "}
              SKUs
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
                <span className="text-[11px]">Rows per page:</span>
                <select
                  value={pageSize.toString()}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--admin-text-primary)] focus:outline-hidden cursor-pointer"
                  aria-label="Rows per page"
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="36">All (36)</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    aria-label="Previous Page"
                  >
                    <ChevronLeft size={13} />
                  </button>

                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNum = i + 1;
                    const isActive = currentPage === pageNum;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={cn(
                          "inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-[6px] border text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                          isActive
                            ? "border-[var(--admin-text-primary)] bg-[var(--admin-text-primary)] text-[var(--admin-surface)]"
                            : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                        )}
                        aria-label={`Page ${pageNum}`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    aria-label="Next Page"
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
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
