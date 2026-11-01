"use client";

import React, { useMemo, useState, useRef, useEffect, useDeferredValue } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useProducts } from "@/context/ProductsContext";
import { useCustomSections, type CustomSection } from "@/context/CustomSectionsContext";
import { useUser } from "@/context/UserContext";
import type { OrderRecord, OrderStatus, Product } from "@/types";
import { AdminDateRangePicker, DateFilterSelection, parseOrderDateToDayString, formatDayDisplay } from "@/components/admin/AdminDateRangePicker";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminKpiCards } from "@/components/admin/metrics/AdminKpiCards";
import { TotalProfitChartCard } from "@/components/admin/charts/TotalProfitChartCard";
import { MostActiveDaysCard } from "@/components/admin/charts/MostActiveDaysCard";
import { RepeatCustomerRateCard } from "@/components/admin/charts/RepeatCustomerRateCard";
import { VisitorsByDeviceCard } from "@/components/admin/charts/VisitorsByDeviceCard";
import { InventoryHealthCard } from "@/components/admin/charts/InventoryHealthCard";
import { BestSellingProductsTable } from "@/components/admin/tables/BestSellingProductsTable";
import { AdminIconBadge } from "@/components/admin/AdminIconBadge";
import { StaggerGroup, StaggerItem, CountUp, DUR_FAST, EASE } from "@/components/admin/motion";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Badge,
  StatusPill,
  getCustomerAvatar,
  AdminPortal,
  cn,
} from "@/components/admin/ui";
import {
  ReturnRequestsReviewModal,
  ProductPerformanceModal,
  AllTopProductsModal,
  OrderDeepInspectionModal,
  AllOrdersManagerModal,
  AddWidgetDrawer,
  WIDGET_CATALOG,
} from "@/components/admin/modals";
import { AdminGlobalSearchBar } from "@/components/admin/search/AdminCommandPalette";
import {
  downloadProductCSV,
  downloadAllProductsCSV,
  generateInvoiceHtml,
  printOrDownloadOrderSlip,
  downloadAllOrdersCSV,
} from "@/utils/adminExports";
import type {
  AdminNotificationItem,
} from "@/types/admin";

const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All Inventory" },
  { value: "in_stock", label: "Healthy Stock (10+)" },
  { value: "low_stock", label: "Low Stock (≤10)" },
];

const TOP_PRODUCTS_SORT_OPTIONS = [
  { value: "revenue", label: "Sort: Highest Revenue" },
  { value: "units", label: "Sort: Most Units Sold" },
  { value: "margin", label: "Sort: Highest Margin %" },
  { value: "growth", label: "Sort: Fastest Growth" },
];

const RECENT_ORDERS_SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "highest", label: "Amount: High to Low" },
  { value: "lowest", label: "Amount: Low to High" },
];
import {
  searchProducts,
  searchOrders,
  searchTopProducts,
  getUnifiedSearchableProducts,
  searchSections,
  normalizeSearchText,
  stripToAlphaNumeric,
} from "@/utils/searchEngine";
import {
  Search,
  Calendar,
  CalendarDays,
  Bell,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Plus,
  IndianRupee,
  ShoppingCart,
  ShoppingBag,
  Package,
  BarChart3,
  MoreHorizontal,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Clock,
  SlidersHorizontal,
  Check,
  CheckCircle2,
  X,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
  Download,
  RotateCw,
  User,
  ExternalLink,
  Command,
  ArrowRight,
  Phone,
  MessageSquare,
  Award,
  Flame,
  Layers,
  Filter,
  ArrowUpDown,
  FileSpreadsheet,
  Boxes,
  Tag,
  Star,
  Percent,
  ShieldCheck,
  Printer,
  MapPin,
  CreditCard,
  Copy,
  FileText,
  Truck,
  RefreshCw,
  XCircle,
  PackageCheck,
  PhoneCall,
} from "lucide-react";
import {
  AreaChart,
  Area,
  Grid,
  XAxis,
  YAxis,
  ChartTooltip,
} from "@/components/charts";
import { useChartStable, useYScale } from "@/components/charts/chart-context";
import { curveMonotoneX } from "@visx/curve";

// ─── STATIC DATA & ASSETS MATCHING TARGET DESIGN ──────────────────────────────

export interface TopProductVariant {
  size: string;
  sold: number;
  revenue: number;
  stock: number;
  isBestseller?: boolean;
}

export interface TopProductTimeframeMetrics {
  soldCount: number;
  revenue: number;
  growth: number;
}

export interface TopProductItem {
  rank: number;
  id: string;
  sku: string;
  name: string;
  category: "T-Shirts" | "Shoes" | "Watches";
  soldCount: number;
  revenue: number;
  unitPrice: number;
  cogs: number;
  marginPercent: number;
  imageUrl: string;
  slug: string;
  growth: number;
  growthDirection: "up" | "down";
  stock: number;
  stockStatus: "healthy" | "low" | "critical";
  returnRate: number;
  rating: number;
  reviewCount: number;
  isFeatured?: boolean;
  variants: TopProductVariant[];
  timeframeStats: {
    thisMonth: TopProductTimeframeMetrics;
    thisWeek: TopProductTimeframeMetrics;
    today: TopProductTimeframeMetrics;
    allTime: TopProductTimeframeMetrics;
  };
}

export const TOP_PRODUCTS_MASTER: TopProductItem[] = [
  {
    rank: 1,
    id: "vey-tsh-ovr-004",
    sku: "VEY-TSH-OVR-004",
    name: "Mark Graphic Oversized Tee",
    category: "T-Shirts",
    soldCount: 42,
    revenue: 62958,
    unitPrice: 1499,
    cogs: 620,
    marginPercent: 58.6,
    imageUrl: "/products/tshirts/mark-graphic-tee-charcoal-front.webp",
    slug: "mark-graphic-oversized-tee-charcoal",
    growth: 32.4,
    growthDirection: "up",
    stock: 38,
    stockStatus: "healthy",
    returnRate: 1.2,
    rating: 4.9,
    reviewCount: 128,
    isFeatured: true,
    variants: [
      { size: "S", sold: 10, revenue: 14990, stock: 8 },
      { size: "M", sold: 18, revenue: 26982, stock: 14, isBestseller: true },
      { size: "L", sold: 10, revenue: 14990, stock: 11 },
      { size: "XL", sold: 4, revenue: 5996, stock: 5 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 42, revenue: 62958, growth: 32.4 },
      thisWeek: { soldCount: 14, revenue: 20986, growth: 18.2 },
      today: { soldCount: 3, revenue: 4497, growth: 50.0 },
      allTime: { soldCount: 320, revenue: 479680, growth: 42.1 },
    },
  },
  {
    rank: 2,
    id: "vey-ftw-min-001",
    sku: "VEY-FTW-MIN-001",
    name: "Blanc Court Sneaker",
    category: "Shoes",
    soldCount: 38,
    revenue: 53962,
    unitPrice: 1420,
    cogs: 680,
    marginPercent: 52.1,
    imageUrl: "/products/shoes/veyro-shoe-01-primary.webp",
    slug: "blanc-court-sneaker-white",
    growth: 24.1,
    growthDirection: "up",
    stock: 14,
    stockStatus: "healthy",
    returnRate: 2.1,
    rating: 4.8,
    reviewCount: 96,
    isFeatured: true,
    variants: [
      { size: "UK 7", sold: 8, revenue: 11360, stock: 3 },
      { size: "UK 8", sold: 16, revenue: 22720, stock: 5, isBestseller: true },
      { size: "UK 9", sold: 10, revenue: 14200, stock: 4 },
      { size: "UK 10", sold: 4, revenue: 5680, stock: 2 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 38, revenue: 53962, growth: 24.1 },
      thisWeek: { soldCount: 12, revenue: 17040, growth: 15.0 },
      today: { soldCount: 2, revenue: 2840, growth: 20.0 },
      allTime: { soldCount: 280, revenue: 397600, growth: 31.0 },
    },
  },
  {
    rank: 3,
    id: "vey-wat-drz-004",
    sku: "VEY-WAT-DRZ-004",
    name: "King Seiko Automatic",
    category: "Watches",
    soldCount: 30,
    revenue: 47970,
    unitPrice: 1599,
    cogs: 750,
    marginPercent: 53.1,
    imageUrl: "/products/watches/seiko-watch.jpg",
    slug: "king-seiko-automatic-silver",
    growth: 18.7,
    growthDirection: "up",
    stock: 9,
    stockStatus: "low",
    returnRate: 0.8,
    rating: 4.95,
    reviewCount: 84,
    isFeatured: true,
    variants: [
      { size: "37mm Case", sold: 18, revenue: 28782, stock: 5, isBestseller: true },
      { size: "40mm Case", sold: 12, revenue: 19188, stock: 4 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 30, revenue: 47970, growth: 18.7 },
      thisWeek: { soldCount: 9, revenue: 14391, growth: 12.5 },
      today: { soldCount: 2, revenue: 3198, growth: 33.3 },
      allTime: { soldCount: 210, revenue: 335790, growth: 28.4 },
    },
  },
  {
    rank: 4,
    id: "vey-wat-aut-002",
    sku: "VEY-WAT-AUT-002",
    name: "Daniel Wellington Classic St Mawes",
    category: "Watches",
    soldCount: 26,
    revenue: 41574,
    unitPrice: 1599,
    cogs: 720,
    marginPercent: 55.0,
    imageUrl: "/products/watches/dw-watch.jpg",
    slug: "dw-classic-st-mawes",
    growth: 14.2,
    growthDirection: "up",
    stock: 18,
    stockStatus: "healthy",
    returnRate: 1.0,
    rating: 4.85,
    reviewCount: 62,
    variants: [
      { size: "40mm Case", sold: 26, revenue: 41574, stock: 18, isBestseller: true },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 26, revenue: 41574, growth: 14.2 },
      thisWeek: { soldCount: 8, revenue: 12792, growth: 10.0 },
      today: { soldCount: 1, revenue: 1599, growth: 0.0 },
      allTime: { soldCount: 190, revenue: 303810, growth: 22.0 },
    },
  },
  {
    rank: 5,
    id: "vey-wat-chr-001",
    sku: "VEY-WAT-CHR-001",
    name: "Aigner Blue Roman Dial Watch",
    category: "Watches",
    soldCount: 22,
    revenue: 35178,
    unitPrice: 1599,
    cogs: 710,
    marginPercent: 55.6,
    imageUrl: "/products/watches/aigner-blue-watch.jpg",
    slug: "aigner-blue-roman-dial",
    growth: 9.8,
    growthDirection: "up",
    stock: 6,
    stockStatus: "low",
    returnRate: 1.5,
    rating: 4.78,
    reviewCount: 51,
    variants: [
      { size: "42mm Case", sold: 22, revenue: 35178, stock: 6, isBestseller: true },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 22, revenue: 35178, growth: 9.8 },
      thisWeek: { soldCount: 6, revenue: 9594, growth: 8.0 },
      today: { soldCount: 1, revenue: 1599, growth: 0.0 },
      allTime: { soldCount: 165, revenue: 263835, growth: 19.5 },
    },
  },
  {
    rank: 6,
    id: "vey-tsh-gfx-001",
    sku: "VEY-TSH-GFX-001",
    name: "Apex Arachnid Graphic Tee",
    category: "T-Shirts",
    soldCount: 19,
    revenue: 28481,
    unitPrice: 1499,
    cogs: 610,
    marginPercent: 59.3,
    imageUrl: "/products/tshirts/apex-arachnid-front.webp",
    slug: "motto-typography-tee-black",
    growth: 16.5,
    growthDirection: "up",
    stock: 24,
    stockStatus: "healthy",
    returnRate: 1.1,
    rating: 4.9,
    reviewCount: 48,
    variants: [
      { size: "S", sold: 4, revenue: 5996, stock: 6 },
      { size: "M", sold: 9, revenue: 13491, stock: 10, isBestseller: true },
      { size: "L", sold: 4, revenue: 5996, stock: 5 },
      { size: "XL", sold: 2, revenue: 2998, stock: 3 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 19, revenue: 28481, growth: 16.5 },
      thisWeek: { soldCount: 5, revenue: 7495, growth: 11.0 },
      today: { soldCount: 1, revenue: 1499, growth: 25.0 },
      allTime: { soldCount: 140, revenue: 209860, growth: 24.0 },
    },
  },
  {
    rank: 7,
    id: "vey-ftw-min-002",
    sku: "VEY-FTW-MIN-002",
    name: "Mono Low Sneaker",
    category: "Shoes",
    soldCount: 17,
    revenue: 24140,
    unitPrice: 1420,
    cogs: 660,
    marginPercent: 53.5,
    imageUrl: "/products/shoes/veyro-shoe-02-primary.webp",
    slug: "mono-low-sneaker-black",
    growth: 12.0,
    growthDirection: "up",
    stock: 11,
    stockStatus: "healthy",
    returnRate: 2.4,
    rating: 4.7,
    reviewCount: 39,
    variants: [
      { size: "UK 8", sold: 9, revenue: 12780, stock: 5, isBestseller: true },
      { size: "UK 9", sold: 8, revenue: 11360, stock: 6 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 17, revenue: 24140, growth: 12.0 },
      thisWeek: { soldCount: 5, revenue: 7100, growth: 9.0 },
      today: { soldCount: 1, revenue: 1420, growth: 10.0 },
      allTime: { soldCount: 125, revenue: 177500, growth: 18.0 },
    },
  },
  {
    rank: 8,
    id: "vey-wat-div-003",
    sku: "VEY-WAT-DIV-003",
    name: "Cerruti 1881 Men RUSCELLO",
    category: "Watches",
    soldCount: 15,
    revenue: 23985,
    unitPrice: 1599,
    cogs: 740,
    marginPercent: 53.7,
    imageUrl: "/products/watches/cerruti-watch.jpg",
    slug: "cerruti-1881-ruscello",
    growth: 11.2,
    growthDirection: "up",
    stock: 8,
    stockStatus: "low",
    returnRate: 0.9,
    rating: 4.92,
    reviewCount: 41,
    variants: [
      { size: "45mm Case", sold: 15, revenue: 23985, stock: 8, isBestseller: true },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 15, revenue: 23985, growth: 11.2 },
      thisWeek: { soldCount: 4, revenue: 6396, growth: 7.5 },
      today: { soldCount: 0, revenue: 0, growth: 0.0 },
      allTime: { soldCount: 110, revenue: 175890, growth: 15.0 },
    },
  },
  {
    rank: 9,
    id: "vey-tsh-gfx-002",
    sku: "VEY-TSH-GFX-002",
    name: "Echo Mythic Dragon Oversized Tee",
    category: "T-Shirts",
    soldCount: 13,
    revenue: 19487,
    unitPrice: 1499,
    cogs: 600,
    marginPercent: 60.0,
    imageUrl: "/products/tshirts/echo-dragon-oversized-tee-front.webp",
    slug: "echo-back-print-tee-off-white",
    growth: 8.5,
    growthDirection: "up",
    stock: 16,
    stockStatus: "healthy",
    returnRate: 1.3,
    rating: 4.88,
    reviewCount: 34,
    variants: [
      { size: "M", sold: 7, revenue: 10493, stock: 8, isBestseller: true },
      { size: "L", sold: 6, revenue: 8994, stock: 8 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 13, revenue: 19487, growth: 8.5 },
      thisWeek: { soldCount: 3, revenue: 4497, growth: 6.0 },
      today: { soldCount: 1, revenue: 1499, growth: 20.0 },
      allTime: { soldCount: 95, revenue: 142405, growth: 14.0 },
    },
  },
  {
    rank: 10,
    id: "vey-wat-fos-009",
    sku: "VEY-WAT-FOS-009",
    name: "Fossil Men's Chronograph Leather",
    category: "Watches",
    soldCount: 11,
    revenue: 17589,
    unitPrice: 1599,
    cogs: 730,
    marginPercent: 54.3,
    imageUrl: "/products/watches/fossil-watch.jpg",
    slug: "fossil-mens-chronograph-leather",
    growth: 7.1,
    growthDirection: "up",
    stock: 7,
    stockStatus: "low",
    returnRate: 1.0,
    rating: 4.8,
    reviewCount: 29,
    variants: [
      { size: "44mm Case", sold: 11, revenue: 17589, stock: 7, isBestseller: true },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 11, revenue: 17589, growth: 7.1 },
      thisWeek: { soldCount: 3, revenue: 4797, growth: 5.0 },
      today: { soldCount: 0, revenue: 0, growth: 0.0 },
      allTime: { soldCount: 88, revenue: 140712, growth: 12.0 },
    },
  },
  {
    rank: 11,
    id: "vey-wat-emr-007",
    sku: "VEY-WAT-EMR-007",
    name: "Titan Raga Women's Watch",
    category: "Watches",
    soldCount: 9,
    revenue: 14391,
    unitPrice: 1599,
    cogs: 710,
    marginPercent: 55.6,
    imageUrl: "/products/watches/titan-raga.jpg",
    slug: "titan-raga-rose-gold",
    growth: 6.4,
    growthDirection: "up",
    stock: 5,
    stockStatus: "critical",
    returnRate: 0.7,
    rating: 4.95,
    reviewCount: 27,
    variants: [
      { size: "32mm Case", sold: 9, revenue: 14391, stock: 5, isBestseller: true },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 9, revenue: 14391, growth: 6.4 },
      thisWeek: { soldCount: 2, revenue: 3198, growth: 4.0 },
      today: { soldCount: 0, revenue: 0, growth: 0.0 },
      allTime: { soldCount: 75, revenue: 119925, growth: 10.0 },
    },
  },
  {
    rank: 12,
    id: "vey-ftw-min-003",
    sku: "VEY-FTW-MIN-003",
    name: "Fog Low Sneaker",
    category: "Shoes",
    soldCount: 8,
    revenue: 11360,
    unitPrice: 1420,
    cogs: 670,
    marginPercent: 52.8,
    imageUrl: "/products/shoes/veyro-shoe-03-primary.webp",
    slug: "fog-low-sneaker-light-grey",
    growth: 5.2,
    growthDirection: "up",
    stock: 12,
    stockStatus: "healthy",
    returnRate: 2.0,
    rating: 4.75,
    reviewCount: 22,
    variants: [
      { size: "UK 8", sold: 5, revenue: 7100, stock: 7, isBestseller: true },
      { size: "UK 9", sold: 3, revenue: 4260, stock: 5 },
    ],
    timeframeStats: {
      thisMonth: { soldCount: 8, revenue: 11360, growth: 5.2 },
      thisWeek: { soldCount: 2, revenue: 2840, growth: 3.5 },
      today: { soldCount: 0, revenue: 0, growth: 0.0 },
      allTime: { soldCount: 65, revenue: 92300, growth: 8.5 },
    },
  },
];

export const TOP_PRODUCTS_TARGET: TopProductItem[] = TOP_PRODUCTS_MASTER;

// Revenue curve data points matching exact timeline with rich retail metrics
interface RevenuePoint {
  dayLabel: string;
  dateStr: string;
  value: number; // in ₹
  ordersCount: number; // daily order count
  growthPct?: string; // daily trend
}



// StatusPill, getCustomerAvatar, and AVATAR_COLORS are imported from @/components/admin/ui

// ─── SPARKLINE GENERATOR ──────────────────────────────────────────────────────

// ─── ACTION DROPDOWN FOR ORDER STATUS CARD ("..." MENU) ─────────────────────

function OrderStatusMenu({
  title,
  selectedStatus,
  onSelectStatus,
  onRefresh,
  stats,
}: {
  title: string;
  selectedStatus?: string | null;
  onSelectStatus?: (status: string | null) => void;
  onRefresh?: () => void;
  stats: {
    delivered: number;
    processing: number;
    shipped: number;
    cancelled: number;
    returned: number;
    totalOrd: number;
  };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleExportCSV = () => {
    const rows = [
      ["Order Status Breakdown Report", ""],
      ["Generated At", new Date().toLocaleString()],
      ["", ""],
      ["Status", "Orders Count", "Share (%)"],
      ["Delivered", stats.delivered.toString(), `${((stats.delivered / stats.totalOrd) * 100).toFixed(1)}%`],
      ["Processing", stats.processing.toString(), `${((stats.processing / stats.totalOrd) * 100).toFixed(1)}%`],
      ["Shipped", stats.shipped.toString(), `${((stats.shipped / stats.totalOrd) * 100).toFixed(1)}%`],
      ["Cancelled", stats.cancelled.toString(), `${((stats.cancelled / stats.totalOrd) * 100).toFixed(1)}%`],
      ["Returned", stats.returned.toString(), `${((stats.returned / stats.totalOrd) * 100).toFixed(1)}%`],
      ["Total Orders", stats.totalOrd.toString(), "100.0%"],
    ];
    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `veyro_order_status_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer"
        aria-label="Order Status options"
      >
        <MoreHorizontal size={18} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-56 bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border-strong)] p-1.5 z-40 text-xs font-medium text-[var(--admin-text-primary)] shadow-[var(--admin-shadow-popover)] animate-in fade-in zoom-in-95 duration-150 space-y-0.5">
          <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Filter View
          </div>
          <button
            onClick={() => {
              onSelectStatus?.(null);
              setOpen(false);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center justify-between cursor-pointer transition-colors ${
              !selectedStatus ? "bg-[var(--admin-surface-hover)] font-bold text-[var(--admin-text-primary)]" : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
            }`}
          >
            <span>All Statuses</span>
            <span className="text-[var(--admin-text-muted)] font-normal">{stats.totalOrd}</span>
          </button>
          {[
            { label: "Delivered", count: stats.delivered, dot: "bg-[var(--admin-success)]" },
            { label: "Processing", count: stats.processing, dot: "bg-[var(--admin-warning)]" },
            { label: "Shipped", count: stats.shipped, dot: "bg-[var(--admin-primary)]" },
            { label: "Cancelled", count: stats.cancelled, dot: "bg-[var(--admin-danger)]" },
            { label: "Returned", count: stats.returned, dot: "bg-[var(--admin-text-faint)]" },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => {
                onSelectStatus?.(selectedStatus === item.label ? null : item.label);
                setOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center justify-between cursor-pointer transition-colors ${
                selectedStatus === item.label ? "bg-[var(--admin-surface-hover)] font-bold text-[var(--admin-text-primary)]" : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                <span>{item.label}</span>
              </div>
              <span className="text-[var(--admin-text-muted)] font-normal">{item.count}</span>
            </button>
          ))}

          <div className="my-1 border-t border-[var(--admin-border)]" />

          <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Actions
          </div>
          <button
            onClick={handleExportCSV}
            className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center gap-2 cursor-pointer text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
          >
            <Download size={14} className="text-[var(--admin-text-muted)]" />
            <span>Export Breakdown CSV</span>
          </button>
          <button
            onClick={() => {
              onRefresh?.();
              setOpen(false);
            }}
            className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center gap-2 cursor-pointer text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
          >
            <RotateCw size={14} className="text-[var(--admin-text-muted)]" />
            <span>Refresh Metrics</span>
          </button>
        </div>
      )}
    </div>
  );
}

// ─── REVENUE CHART MENU ───────────────────────────────────────────────────────

function RevenueChartMenu({
  period,
  data,
  metricMode,
  setMetricMode,
  showGridlines,
  setShowGridlines,
}: {
  period: "7d" | "30d" | "90d";
  data: RevenuePoint[];
  metricMode: "revenue" | "orders";
  setMetricMode: (m: "revenue" | "orders") => void;
  showGridlines: boolean;
  setShowGridlines: (v: boolean | ((prev: boolean) => boolean)) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleExportCSV = () => {
    const rows = [
      ["Date", "Revenue (INR)", "Orders Count", "Daily Trend"],
      ...data.map((d) => [d.dateStr, d.value.toString(), d.ordersCount.toString(), d.growthPct || "0%"]),
    ];
    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `veyro_revenue_${period}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer outline-none focus:outline-none"
        aria-label="Revenue chart options"
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-60 bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border-strong)] p-1.5 z-40 text-xs font-medium text-[var(--admin-text-primary)] shadow-[var(--admin-shadow-popover)] animate-in fade-in duration-150 space-y-0.5">
          <div className="px-2.5 py-1 text-[11px] text-[var(--admin-text-muted)] font-semibold uppercase tracking-wider border-b border-[var(--admin-border)] mb-1">
            Chart View Options
          </div>
          <button
            onClick={() => {
              setMetricMode(metricMode === "revenue" ? "orders" : "revenue");
              setOpen(false);
            }}
            className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center justify-between cursor-pointer transition-colors text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
          >
            <div className="flex items-center gap-2">
              <BarChart3 size={13} className="text-[var(--admin-text-muted)]" />
              <span>Metric: {metricMode === "revenue" ? "Revenue (₹)" : "Orders (Units)"}</span>
            </div>
            <span className="text-[11px] text-[var(--admin-primary)] font-bold uppercase">Toggle</span>
          </button>
          <button
            onClick={() => {
              setShowGridlines((prev) => !prev);
              setOpen(false);
            }}
            className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center justify-between cursor-pointer transition-colors text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={13} className="text-[var(--admin-text-muted)]" />
              <span>Reference Gridlines</span>
            </div>
            <span className={`text-[11px] font-bold ${showGridlines ? "text-[var(--admin-success)]" : "text-[var(--admin-text-muted)]"}`}>
              {showGridlines ? "ON" : "OFF"}
            </span>
          </button>
          <div className="border-t border-[var(--admin-border)] my-1" />
          <button
            onClick={handleExportCSV}
            className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--admin-surface-hover)] flex items-center gap-2 cursor-pointer text-[var(--admin-text-primary)] font-semibold transition-colors"
          >
            <Download size={13} className="text-[var(--admin-text-muted)]" />
            <span>Export CSV Dataset</span>
          </button>
        </div>
      )}
    </div>
  );
}

// ─── REVENUE OVERVIEW CHART COMPONENT ────────────────────────────────────────

function formatCompactInr(value: number) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${Math.round(value)}`;
}

function RevenueAreaGradient() {
  return (
    <linearGradient id="admin-revenue-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style={{ stopColor: "var(--admin-system-blue)", stopOpacity: 0.26 }} />
      <stop offset="52%" style={{ stopColor: "var(--admin-system-indigo)", stopOpacity: 0.13 }} />
      <stop offset="100%" style={{ stopColor: "var(--admin-system-indigo)", stopOpacity: 0 }} />
    </linearGradient>
  );
}
RevenueAreaGradient.displayName = "RevenueAreaGradient";

function RevenuePeakMarker({
  seriesKey,
  metricMode,
}: {
  seriesKey: string;
  metricMode: "revenue" | "orders";
}) {
  const { data, xScale, xAccessor, innerWidth } = useChartStable();
  const yScale = useYScale();
  const shouldReduceMotion = useReducedMotion();

  const peak = useMemo<{ point: Record<string, unknown>; value: number } | null>(() => {
    let best: { point: Record<string, unknown>; value: number } | null = null;
    for (const point of data) {
      const value = Number(point[seriesKey]);
      if (!Number.isFinite(value)) continue;
      if (!best || value > best.value) best = { point, value };
    }
    return best;
  }, [data, seriesKey]);

  if (!peak || peak.value <= 0) return null;

  const x = xScale(xAccessor(peak.point));
  const y = yScale(peak.value);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  const label = metricMode === "revenue" ? formatCompactInr(peak.value) : `${peak.value}`;
  const width = Math.max(44, label.length * 6.4 + 16);
  const labelX = Math.max(width / 2 + 2, Math.min(innerWidth - width / 2 - 2, x));
  const dateLabel = String(peak.point.dateStr ?? "");

  return (
    <motion.g
      key={`${seriesKey}-${peak.value}-${dateLabel}`}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.34, delay: shouldReduceMotion ? 0 : 0.62, ease: EASE }}
      style={{ pointerEvents: "none" }}
    >
      <title>{`Peak: ${label} on ${dateLabel}`}</title>
      <line
        x1={x}
        y1={y - 5}
        x2={x}
        y2={y - 12}
        stroke="var(--admin-system-blue)"
        strokeOpacity={0.45}
        strokeWidth={1}
      />
      <circle
        cx={x}
        cy={y}
        r={4}
        fill="var(--admin-system-blue)"
        stroke="var(--admin-surface)"
        strokeWidth={2.5}
      />
      <g transform={`translate(${labelX - width / 2}, ${y - 34})`}>
        <rect
          width={width}
          height={22}
          rx={7}
          fill="var(--admin-text-primary)"
        />
        <text
          x={width / 2}
          y={14.5}
          textAnchor="middle"
          fontSize={10.5}
          fontWeight={600}
          fill="var(--admin-on-primary)"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {label}
        </text>
      </g>
    </motion.g>
  );
}
Object.assign(RevenuePeakMarker, { __isPostOverlay: true });

function RevenueOverviewChart({
  data,
  metricMode = "revenue",
  showGridlines = true,
  period,
}: {
  period: "7d" | "30d" | "90d";
  data: RevenuePoint[];
  metricMode?: "revenue" | "orders";
  showGridlines?: boolean;
}) {
  const formattedData = useMemo(() => {
    return data.map((d) => ({
      ...d,
      date: new Date(d.dateStr),
      value: metricMode === "revenue" ? d.value : d.ordersCount,
    }));
  }, [data, metricMode]);

  const revealSignature = useMemo(() => {
    const total = formattedData.reduce((sum, d) => sum + Number(d.value || 0), 0);
    return `${metricMode}-${period}-${formattedData.length}-${Math.round(total)}`;
  }, [formattedData, metricMode, period]);

  return (
    <div className="relative w-full">
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[12px]">
        <div
          className="admin-revenue-scan absolute inset-y-0 left-0 w-1/3"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--admin-system-blue-soft), transparent)",
          }}
        />
      </div>

      <AreaChart
        data={formattedData}
        aspectRatio="2.85 / 1"
        className="min-h-[168px]"
        margin={{ top: 44, right: 22, bottom: 40, left: 52 }}
        animationDuration={900}
        animationEasing="cubic-bezier(0.22, 1, 0.36, 1)"
        revealSignature={revealSignature}
      >
        <RevenueAreaGradient />
        <YAxis
          numTicks={4}
          tickFormat={(val) =>
            metricMode === "revenue"
              ? val === 0
                ? "0"
                : `₹${(val / 1000).toFixed(0)}k`
              : val === 0
                ? "0"
                : `${val}`
          }
        />
        {showGridlines && (
          <Grid
            horizontal
            strokeDasharray="3,6"
            stroke="var(--admin-chart-grid)"
            fadeHorizontal
          />
        )}
        <Area
          dataKey="value"
          fill="url(#admin-revenue-fill)"
          stroke="var(--admin-system-blue)"
          strokeWidth={2}
          curve={curveMonotoneX}
          showHighlight={false}
        />
        <XAxis />
        <RevenuePeakMarker seriesKey="value" metricMode={metricMode} />
        <ChartTooltip
          indicatorColor="var(--admin-chart-axis)"
          dotColor="var(--admin-system-blue)"
          dotSize={4.5}
          dotHaloOpacity={0.18}
          rows={(point) => [
            {
              color: "var(--admin-system-blue)",
              label: metricMode === "revenue" ? "Revenue" : "Orders",
              value:
                metricMode === "revenue"
                  ? `₹${Number(point.value).toLocaleString("en-IN")}`
                  : `${point.value} orders`,
            },
          ]}
        />
      </AreaChart>
    </div>
  );
}

// ─── FULFILMENT PIPELINE (ORDER STATUS) ──────────────────────────────────────

interface PipelineStage {
  label: string;
  value: number;
  pct: number;
  color: string;
}

function OrderStatusDonut({
  deliveredCount = 0,
  processingCount = 0,
  shippedCount = 0,
  cancelledCount = 0,
  returnedCount = 0,
  onSelectStatus,
  selectedStatus,
}: {
  deliveredCount: number;
  processingCount: number;
  shippedCount: number;
  cancelledCount: number;
  returnedCount: number;
  onSelectStatus?: (status: string | null) => void;
  selectedStatus?: string | null;
}) {
  const total = deliveredCount + processingCount + shippedCount + cancelledCount + returnedCount;
  const shouldReduceMotion = useReducedMotion();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const pipeline: PipelineStage[] = useMemo(() => {
    const raw: Omit<PipelineStage, "pct">[] = [
      { label: "Delivered", value: deliveredCount, color: "var(--admin-system-green)" },
      { label: "Processing", value: processingCount, color: "var(--admin-system-orange)" },
      { label: "Shipped", value: shippedCount, color: "var(--admin-system-blue)" },
      { label: "Cancelled", value: cancelledCount, color: "var(--admin-system-red)" },
      { label: "Returned", value: returnedCount, color: "var(--admin-system-gray)" },
    ];
    return raw.map((stage) => ({
      ...stage,
      pct: total > 0 ? (stage.value / total) * 100 : 0,
    }));
  }, [deliveredCount, processingCount, shippedCount, cancelledCount, returnedCount, total]);

  const isSelected = (label: string) =>
    Boolean(selectedStatus && selectedStatus.toLowerCase() === label.toLowerCase());

  const handleSelectItem = (idx: number) => {
    const item = pipeline[idx];
    onSelectStatus?.(isSelected(item.label) ? null : item.label);
  };

  const hoveredStage = hoveredIndex === null ? null : pipeline[hoveredIndex];

  const pastProcessing = deliveredCount + shippedCount;
  const pastProcessingPct = total > 0 ? Math.round((pastProcessing / total) * 100) : 0;

  return (
    <div className="flex w-full flex-1 flex-col">
      <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-[38px] font-heading font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--admin-text-primary)]">
            <CountUp value={total} />
          </span>
          <span className="text-[13px] font-medium text-[var(--admin-text-muted)]">
            {total === 1 ? "order" : "orders"}
          </span>
        </div>
        <div className="flex min-h-[27px] items-center justify-end text-right text-[11px] leading-tight text-[var(--admin-text-muted)]">
          {hoveredStage ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: hoveredStage.color }}
              />
              <span className="font-medium text-[var(--admin-text-primary)]">
                {hoveredStage.label}
              </span>
              <span className="font-semibold text-[var(--admin-text-primary)]">
                {hoveredStage.value}
              </span>
              <span>{Math.round(hoveredStage.pct)}%</span>
            </span>
          ) : (
            <span>
              Select a status
              <br />
              to filter recent orders
            </span>
          )}
        </div>
      </div>

      <div className="relative mt-4 h-3.5">
        <div
          className="absolute inset-x-0 top-1/2 flex h-11 -translate-y-1/2 items-center gap-[3px]"
          role="group"
          aria-label="Order status distribution"
        >
          {pipeline.map((stage, index) =>
            stage.value > 0 ? (
              <motion.button
                key={stage.label}
                type="button"
                onClick={() => handleSelectItem(index)}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.55,
                  delay: shouldReduceMotion ? 0 : 0.05 + index * 0.06,
                  ease: EASE,
                }}
                style={{
                  flexGrow: stage.value,
                  flexBasis: 0,
                  opacity: hoveredIndex === null || hoveredIndex === index ? 1 : 0.4,
                  transformOrigin: "left center",
                }}
                className="group flex h-11 min-w-0 cursor-pointer items-center transition-opacity duration-150 focus-visible:outline-none"
                aria-label={`${stage.label}: ${stage.value} ${stage.value === 1 ? "order" : "orders"} (${Math.round(stage.pct)}%)`}
              >
                <span
                  className="block h-3.5 w-full rounded-full group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[var(--admin-surface)]"
                  style={{ backgroundColor: stage.color }}
                />
              </motion.button>
            ) : null
          )}
          {total === 0 && <span className="h-3.5 flex-1 rounded-full bg-[var(--admin-surface-2)]" />}
        </div>

      </div>

      <div className="mt-4 space-y-0.5">
        {pipeline.map((stage, index) => {
          const selected = isSelected(stage.label);
          return (
            <motion.button
              key={stage.label}
              type="button"
              onClick={() => handleSelectItem(index)}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(index)}
              onBlur={() => setHoveredIndex(null)}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.3,
                delay: shouldReduceMotion ? 0 : 0.08 + index * 0.05,
                ease: EASE,
              }}
              className={`group flex w-full cursor-pointer items-center gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors ${
                selected
                  ? "bg-[var(--admin-surface-2)]"
                  : "hover:bg-[var(--admin-surface-2)]"
              }`}
              aria-pressed={selected}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: stage.color }}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={`truncate text-[13px] ${
                      selected
                        ? "font-semibold text-[var(--admin-text-primary)]"
                        : "font-medium text-[var(--admin-text-primary)]"
                    }`}
                  >
                    {stage.label}
                  </span>
                  <span className="flex shrink-0 items-baseline gap-2">
                    <span className="text-[13px] font-semibold tabular-nums text-[var(--admin-text-primary)]">
                      {stage.value}
                    </span>
                    <span className="w-8 text-right text-[11px] tabular-nums text-[var(--admin-text-muted)]">
                      {Math.round(stage.pct)}%
                    </span>
                  </span>
                </span>
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--admin-surface-2)]">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ backgroundColor: stage.color }}
                    initial={shouldReduceMotion ? false : { width: 0 }}
                    animate={{ width: `${stage.pct}%` }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.6,
                      delay: shouldReduceMotion ? 0 : 0.12 + index * 0.05,
                      ease: EASE,
                    }}
                  />
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--admin-border)] pt-3 text-[11px] text-[var(--admin-text-muted)]">
        <span>
          <strong className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
            {pastProcessing}
          </strong>{" "}
          {pastProcessing === 1 ? "order" : "orders"} delivered or shipped
        </span>
        <span className="tabular-nums">{pastProcessingPct}%</span>
      </div>
    </div>
  );
}

// AdminPortal is imported from @/components/admin/ui

// ─── ORDER ROW ACTIONS MENU ──────────────────────────────────────────────────

function OrderRowMenu({
  order,
  onUpdateStatus,
  onInspectOrder,
  onDownloadSlip,
  onCopyId,
}: {
  order: OrderRecord;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onInspectOrder?: (order: OrderRecord) => void;
  onDownloadSlip?: (order: OrderRecord) => void;
  onCopyId?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { triggerRef, menuRef, position } = useAnchoredMenu({
    isOpen: open,
    onClose: () => setOpen(false),
    offset: 6,
    viewportMargin: 8,
    closeOnScroll: true,
  });

  const placement = position?.placement ?? "bottom";
  const initialY = shouldReduceMotion ? 0 : (placement === "top" ? 4 : -4);

  return (
    <div className="relative inline-block text-left">
      <button
        ref={triggerRef}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) setOpen(true);
          }
        }}
        className="w-8 h-8 rounded-[12px] border border-transparent bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)]
          flex items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]
          transition-colors cursor-pointer focus:outline-none"
        aria-label={`Actions for order ${order.id}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal size={14} />
      </button>

      <AdminPortal>
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: initialY }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: initialY }}
              transition={{ duration: shouldReduceMotion ? 0 : DUR_FAST, ease: EASE }}
              style={{
                position: "fixed",
                top: position ? `${position.top}px` : "-9999px",
                left: position ? `${position.left}px` : "-9999px",
                maxHeight: position?.maxHeight ? `${position.maxHeight}px` : undefined,
                visibility: position ? "visible" : "hidden",
                zIndex: 9999,
              }}
              className="w-56 bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border-strong)] p-1.5 text-xs font-medium text-[var(--admin-text-primary)] shadow-[var(--admin-shadow-popover)] admin-scroll overflow-y-auto overscroll-contain space-y-0.5"
              role="menu"
              aria-label={`Actions for order ${order.id}`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  setOpen(false);
                  if (onInspectOrder) {
                    onInspectOrder(order);
                  }
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-none flex items-center gap-2.5 font-semibold text-[var(--admin-text-primary)] cursor-pointer transition-colors"
              >
                <Eye size={13} className="text-[var(--admin-primary)]" /> Deep Inspect Order
              </button>

              {onDownloadSlip && (
                <button
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setOpen(false);
                    onDownloadSlip(order);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                >
                  <Download size={13} className="text-[var(--admin-text-muted)]" /> Download Invoice Slip
                </button>
              )}

              {onCopyId && (
                <button
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setOpen(false);
                    onCopyId(order.id);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                >
                  <FileSpreadsheet size={13} className="text-[var(--admin-text-muted)]" /> Copy Order ID
                </button>
              )}

              <div className="my-1 border-t border-[var(--admin-border)]" role="separator" />
              <div className="px-2.5 py-1 text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider select-none">
                Quick Status Transition
              </div>
              <button
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  onUpdateStatus(order.id, "Delivered");
                  setOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-success-soft)] focus:bg-[var(--admin-success-soft)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-success)] cursor-pointer transition-colors"
              >
                <CheckCircle size={13} /> Mark Delivered
              </button>
              <button
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  onUpdateStatus(order.id, "Processing");
                  setOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-warning-soft)] focus:bg-[var(--admin-warning-soft)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-warning)] cursor-pointer transition-colors"
              >
                <Clock size={13} /> Mark Processing
              </button>
              <button
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  onUpdateStatus(order.id, "Shipped");
                  setOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-text-primary)] cursor-pointer transition-colors"
              >
                <RotateCcw size={13} /> Mark Shipped
              </button>
              <button
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  onUpdateStatus(order.id, "Cancelled");
                  setOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] hover:bg-[var(--admin-danger-soft)] focus:bg-[var(--admin-danger-soft)] focus:outline-none flex items-center gap-2.5 text-[var(--admin-danger)] cursor-pointer transition-colors"
              >
                <AlertTriangle size={13} /> Cancel Order
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </AdminPortal>
    </div>
  );
}

// ─── ADMIN MODALS, SEARCH PALETTE & EXPORT UTILITIES ──────────────────────────
// Modular extractions:
// - @/components/admin/modals: ReturnRequestsReviewModal, ProductPerformanceModal, AllTopProductsModal, OrderDeepInspectionModal, AllOrdersManagerModal
// - @/components/admin/search/AdminCommandPalette: AdminGlobalSearchBar
// - @/utils/adminExports: downloadProductCSV, downloadAllProductsCSV, generateInvoiceHtml, printOrDownloadOrderSlip, downloadAllOrdersCSV
// - @/types/admin: AdminNotificationItem, TopProductItem, TopProductVariant

function NotificationIconBadge({ type }: { type: AdminNotificationItem["type"] }) {
  switch (type) {
    case "return_request":
      return (
        <div
          className="w-8 h-8 rounded-[8px] bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border border-transparent flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          <RotateCcw size={15} strokeWidth={2.2} />
        </div>
      );
    case "order_delivered":
      return (
        <div
          className="w-8 h-8 rounded-[8px] bg-[var(--admin-success-soft)] text-[var(--admin-success)] border border-transparent flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          <CheckCircle2 size={15} strokeWidth={2.2} />
        </div>
      );
    case "low_stock":
      return (
        <div
          className="w-8 h-8 rounded-[8px] bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border border-transparent flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          <AlertTriangle size={15} strokeWidth={2.2} />
        </div>
      );
    case "new_order":
      return (
        <div
          className="w-8 h-8 rounded-[8px] bg-[var(--admin-info-soft)] text-[var(--admin-info)] border border-transparent flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          <ShoppingBag size={15} strokeWidth={2.2} />
        </div>
      );
    default:
      return (
        <div
          className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border-strong)] flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          <Bell size={15} strokeWidth={2} />
        </div>
      );
  }
}

// ─── MAIN ADMIN DASHBOARD COMPONENT ──────────────────────────────────────────

export default function AdminDashboard() {
  const { products } = useProducts();
  const { sections } = useCustomSections();
  const { orders, updateOrderStatus, reviewReturnRequest } = useUser();
  const router = useRouter();

  // Dynamically unified catalog combining standard and custom section products
  const unifiedProducts = useMemo(() => {
    return getUnifiedSearchableProducts(products, sections);
  }, [products, sections]);

  // Return Requests Deep Review Modal state
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  // Live count of pending return requests
  const pendingReturnsCount = useMemo(() => {
    return orders.filter(
      (o) => o.returnRequest && o.returnRequest.status === "pending"
    ).length;
  }, [orders]);

  // Top Products Deep State & Interactive Controls
  const [topProductsList, setTopProductsList] = useState<TopProductItem[]>(TOP_PRODUCTS_MASTER);
  const [selectedTopProduct, setSelectedTopProduct] = useState<TopProductItem | null>(null);
  const [isAllProductsModalOpen, setIsAllProductsModalOpen] = useState(false);
  const [topProductsTimeframe, setTopProductsTimeframe] = useState<"period" | "month" | "week" | "today" | "all">("period");
  const [topProductsMetric, setTopProductsMetric] = useState<"revenue" | "units">("revenue");
  const [topProductsCategory, setTopProductsCategory] = useState<string>("all");
  const [adminToast, setAdminToast] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Orders Deep Inspection & Management Modals State
  const [selectedOrderForModal, setSelectedOrderForModal] = useState<OrderRecord | null>(null);
  const [isAllOrdersModalOpen, setIsAllOrdersModalOpen] = useState(false);
  const [recentOrdersStatusFilter, setRecentOrdersStatusFilter] = useState<string>("All");
  const [recentOrdersPage, setRecentOrdersPage] = useState<number>(1);

  // Add Widget Slide-Over Drawer State (Phase 7: Modular Dashboard Widgets)
  const [isWidgetDrawerOpen, setIsWidgetDrawerOpen] = useState(false);
  const [activeWidgetIds, setActiveWidgetIds] = useState<string[]>([
    "dashboard_overview",
    "visitors_by_device",
    "orders_performance",
    "trend_analysis",
    "inventory_health",
  ]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veyro_admin_active_widgets");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setActiveWidgetIds(parsed);
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  // Centralized body scroll lock for admin modals
  const isAnyAdminModalOpen = Boolean(
    isReturnModalOpen ||
    isAllProductsModalOpen ||
    selectedTopProduct ||
    isAllOrdersModalOpen ||
    selectedOrderForModal ||
    isWidgetDrawerOpen
  );

  useEffect(() => {
    const mainEl = document.querySelector("main.admin-scroll-container") as HTMLElement | null;
    if (isAnyAdminModalOpen) {
      document.body.style.overflow = "hidden";
      if (mainEl) mainEl.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      if (mainEl) mainEl.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "unset";
      if (mainEl) mainEl.style.overflow = "auto";
    };
  }, [isAnyAdminModalOpen]);

  const triggerToast = (message: string, type: "success" | "info" = "success") => {
    setAdminToast({ message, type });
    setTimeout(() => {
      setAdminToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  };

  const handleUpdateStock = (productId: string, newStock: number) => {
    setTopProductsList((prev) =>
      prev.map((p) => {
        if (p.id === productId || p.sku === productId) {
          const updated: TopProductItem = {
            ...p,
            stock: newStock,
            stockStatus: newStock <= 5 ? "critical" : newStock <= 10 ? "low" : "healthy",
          };
          if (selectedTopProduct && (selectedTopProduct.id === productId || selectedTopProduct.sku === productId)) {
            setSelectedTopProduct(updated);
          }
          return updated;
        }
        return p;
      })
    );
  };

  const handleUpdatePrice = (productId: string, newPrice: number) => {
    setTopProductsList((prev) =>
      prev.map((p) => {
        if (p.id === productId || p.sku === productId) {
          const newMargin = Math.round(((newPrice - p.cogs) / newPrice) * 1000) / 10;
          const updated: TopProductItem = {
            ...p,
            unitPrice: newPrice,
            marginPercent: newMargin,
          };
          if (selectedTopProduct && (selectedTopProduct.id === productId || selectedTopProduct.sku === productId)) {
            setSelectedTopProduct(updated);
          }
          return updated;
        }
        return p;
      })
    );
  };



  // Dynamic calendar date anchors
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const yDate = new Date(now);
  yDate.setDate(now.getDate() - 1);
  const yesterdayIso = `${yDate.getFullYear()}-${String(yDate.getMonth() + 1).padStart(2, "0")}-${String(yDate.getDate()).padStart(2, "0")}`;

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Comprehensive Date Range & Day-Wise Filter State
  const [dateFilter, setDateFilter] = useState<DateFilterSelection>({
    type: "all",
    label: "All-Time to date",
    startDate: "2026-01-01",
    endDate: todayIso,
  });

  // Notifications state
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");

  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([
    {
      id: "notif-returns",
      type: "return_request",
      title: "2 return requests pending review",
      subtitle: "Sneha R and Ananya M requested return",
      timeAgo: "10m ago",
      isRead: false,
      isReturnAction: true,
    },
    {
      id: "notif-delivered-1",
      type: "order_delivered",
      title: "Order VEY-2026-29819 delivered",
      subtitle: "Signed by Boopesh in Chennai • ₹2,499",
      timeAgo: "42m ago",
      isRead: false,
      link: "/admin/orders",
    },
    {
      id: "notif-stock-1",
      type: "low_stock",
      title: "Low stock: Blanc Court Sneaker",
      subtitle: "Only 2 pairs remaining in warehouse",
      timeAgo: "2h ago",
      isRead: true,
      link: "/admin/products",
    },
    {
      id: "notif-new-1",
      type: "new_order",
      title: "Order VEY-2026-29818 confirmed",
      subtitle: "Kavita S • 2 items (₹3,798) via Card",
      timeAgo: "3h ago",
      isRead: true,
      link: "/admin/orders",
    },
  ]);

  // Keep return request notification in sync with live pending returns count
  useEffect(() => {
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.type !== "return_request") return n;
        return {
          ...n,
          title:
            pendingReturnsCount > 0
              ? `${pendingReturnsCount} return request${pendingReturnsCount === 1 ? "" : "s"} pending review`
              : "All return requests reviewed",
          subtitle:
            pendingReturnsCount > 0
              ? "Sneha R and Ananya M requested return"
              : "All customer return requests processed",
          isRead: pendingReturnsCount === 0 ? true : n.isRead,
        };
      })
    );
  }, [pendingReturnsCount]);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (notifFilter === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, notifFilter]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleToggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n))
    );
  };

  const handleDismissNotif = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleClearAllNotifs = () => {
    setNotifications([]);
  };

  const handleNotifClick = (item: AdminNotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
    );
    setIsNotifOpen(false);

    if (item.isReturnAction) {
      setIsReturnModalOpen(true);
    } else if (item.link) {
      router.push(item.link);
    }
  };



  // Chart range tab: 7d | 30d | 90d
  const [chartPeriod, setChartPeriod] = useState<"7d" | "30d" | "90d">("90d");
  const [revenueMetricMode, setRevenueMetricMode] = useState<"revenue" | "orders">("revenue");
  const [showChartGridlines, setShowChartGridlines] = useState(true);

  // Selected Order Status filter from Donut Chart
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string | null>(null);
  const [donutKey, setDonutKey] = useState(0);

  const handleRefreshDonut = () => {
    setDonutKey((prev) => prev + 1);
    triggerToast("Order status metrics refreshed", "success");
  };

  // Click outside handlers
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Orders filtered by the active date range or day-wise filter
  const dateFilteredOrders = useMemo(() => {
    if (dateFilter.type === "all") return orders;

    return orders.filter((o) => {
      const orderDay = parseOrderDateToDayString(o.date);
      return orderDay >= dateFilter.startDate && orderDay <= dateFilter.endDate;
    });
  }, [orders, dateFilter]);

  // Dynamically computed top products for current timeframe, metric, and category
  // Seamlessly respects active date range ("ethu varai / from date to date") and day-wise filters
  const activeTopProducts = useMemo(() => {
    const salesByProduct = new Map<string, { soldCount: number; revenue: number; imageUrl?: string }>();

    dateFilteredOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const key = (item.productId || item.productName || "").toLowerCase();
        const nameKey = (item.productName || "").toLowerCase();
        const matched = topProductsList.find(
          (p) =>
            p.id.toLowerCase() === key ||
            p.sku.toLowerCase() === key ||
            p.name.toLowerCase() === nameKey ||
            p.slug.toLowerCase().includes(nameKey) ||
            nameKey.includes(p.name.toLowerCase())
        );
        const targetId = matched ? matched.id : key;
        const current = salesByProduct.get(targetId) || { soldCount: 0, revenue: 0 };
        current.soldCount += item.quantity || 1;
        current.revenue += item.totalPrice || item.unitPrice || 0;
        if (!current.imageUrl && item.imageUrl) current.imageUrl = item.imageUrl;
        salesByProduct.set(targetId, current);
      });
    });

    let list = topProductsList
      .map((p) => {
        const real = salesByProduct.get(p.id);
        const soldCount = real?.soldCount ?? 0;
        const revenue = real?.revenue ?? 0;
        const metrics = { soldCount, revenue, growth: 0 };
        return {
          ...p,
          imageUrl: real?.imageUrl || p.imageUrl,
          soldCount,
          revenue,
          growth: 0,
          growthDirection: "up" as const,
          timeframeStats: {
            thisMonth: metrics,
            thisWeek: metrics,
            today: metrics,
            allTime: metrics,
          },
        };
      })
      .filter((p) => p.soldCount > 0);

    if (topProductsCategory !== "all") {
      list = list.filter((p) => p.category === topProductsCategory);
    }

    list.sort((a, b) =>
      topProductsMetric === "revenue" ? b.revenue - a.revenue : b.soldCount - a.soldCount
    );

    return list.map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [topProductsList, topProductsMetric, topProductsCategory, dateFilteredOrders]);

  // Compute stats dynamically based on the filtered date period
  const stats = useMemo(() => {
    const list = dateFilteredOrders;
    const totalRev = list.reduce((sum, o) => sum + o.total, 0);
    const totalOrd = list.length;
    const totalProd = products.length > 0 ? products.length : 35;
    const aov = totalOrd > 0 ? Math.round(totalRev / totalOrd) : 0;

    // Status breakdown
    let delivered = 0;
    let processing = 0;
    let shipped = 0;
    let cancelled = 0;
    let returned = 0;

    list.forEach((o) => {
      const isRet =
        o.status === "Returned" ||
        o.status === "Return Requested" ||
        o.returnRequest?.status === "approved" ||
        o.returnRequest?.status === "pending";

      if (isRet) returned++;
      else if (o.status === "Delivered") delivered++;
      else if (o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed") processing++;
      else if (o.status === "Shipped" || o.status === "Out for Delivery") shipped++;
      else if (o.status === "Cancelled") cancelled++;
    });

    return {
      totalRev,
      totalOrd,
      totalProd,
      aov,
      delivered,
      processing,
      shipped,
      cancelled,
      returned,
    };
  }, [dateFilteredOrders, products]);

  // Filtered orders list based on search, recent orders tab, and status filter
  const allFilteredRecentOrders = useMemo(() => {
    let list = dateFilteredOrders;

    if (recentOrdersStatusFilter !== "All") {
      list = list.filter((o) => {
        const isRet =
          o.status === "Returned" ||
          o.status === "Return Requested" ||
          o.returnRequest?.status === "approved" ||
          o.returnRequest?.status === "pending";

        if (recentOrdersStatusFilter === "Delivered") return o.status === "Delivered" && !isRet;
        if (recentOrdersStatusFilter === "Processing") return o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed";
        if (recentOrdersStatusFilter === "Shipped") return o.status === "Shipped" || o.status === "Out for Delivery";
        if (recentOrdersStatusFilter === "Cancelled") return o.status === "Cancelled";
        if (recentOrdersStatusFilter === "Returned") return isRet;
        return true;
      });
    }

    if (selectedStatusFilter) {
      list = list.filter((o) => {
        const isRet =
          o.status === "Returned" ||
          o.status === "Return Requested" ||
          o.returnRequest?.status === "approved" ||
          o.returnRequest?.status === "pending";

        if (selectedStatusFilter === "Delivered") return o.status === "Delivered" && !isRet;
        if (selectedStatusFilter === "Processing") return o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed";
        if (selectedStatusFilter === "Shipped") return o.status === "Shipped" || o.status === "Out for Delivery";
        if (selectedStatusFilter === "Cancelled") return o.status === "Cancelled";
        if (selectedStatusFilter === "Returned") return isRet;
        return true;
      });
    }

    if (searchQuery.trim()) {
      list = searchOrders(list, searchQuery);
    }

    return list;
  }, [dateFilteredOrders, recentOrdersStatusFilter, selectedStatusFilter, searchQuery]);

  const RECENT_ORDERS_PAGE_SIZE = 10;
  const TOP_PRODUCTS_VISIBLE = 10;
  const totalRecentOrdersPages = Math.max(1, Math.ceil(allFilteredRecentOrders.length / RECENT_ORDERS_PAGE_SIZE));

  // Current page displayed orders
  const displayedOrders = useMemo(() => {
    const safePage = Math.min(recentOrdersPage, totalRecentOrdersPages);
    const start = (safePage - 1) * RECENT_ORDERS_PAGE_SIZE;
    return allFilteredRecentOrders.slice(start, start + RECENT_ORDERS_PAGE_SIZE);
  }, [allFilteredRecentOrders, recentOrdersPage, totalRecentOrdersPages]);

  // Financial & operational metrics for the active orders period
  const recentOrdersMetrics = useMemo(() => {
    const totalRev = allFilteredRecentOrders.reduce((sum, o) => sum + o.total, 0);
    const deliveredOrders = allFilteredRecentOrders.filter((o) => o.status === "Delivered");
    const deliveredCount = deliveredOrders.length;
    const deliveredRev = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
    const shippedCount = allFilteredRecentOrders.filter(
      (o) => o.status === "Shipped" || o.status === "Out for Delivery"
    ).length;
    const processingCount = allFilteredRecentOrders.filter(
      (o) => o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed"
    ).length;
    const aov = allFilteredRecentOrders.length > 0 ? Math.round(totalRev / allFilteredRecentOrders.length) : 0;

    return {
      totalRev,
      deliveredCount,
      deliveredRev,
      shippedCount,
      processingCount,
      aov,
    };
  }, [allFilteredRecentOrders]);

  // Store lifetime revenue across all orders (Till Date total)
  const lifetimeStoreRevenue = useMemo(() => {
    return orders.reduce((sum, o) => sum + o.total, 0);
  }, [orders]);

  // Aggregate all unique order days chronologically with metadata for Day-Wise browsing
  const availableOrderDays = useMemo(() => {
    const dayMap = new Map<string, { date: string; label: string; count: number; totalRevenue: number }>();
    orders.forEach((o) => {
      const day = parseOrderDateToDayString(o.date);
      const existing = dayMap.get(day) || {
        date: day,
        label: formatDayDisplay(day),
        count: 0,
        totalRevenue: 0,
      };
      existing.count += 1;
      existing.totalRevenue += o.total;
      dayMap.set(day, existing);
    });
    return Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [orders]);

  // Active day index for previous/next day stepping
  const currentDayIndex = useMemo(() => {
    if (dateFilter.type !== "day") return -1;
    const activeDay = dateFilter.singleDay || dateFilter.startDate;
    return availableOrderDays.findIndex((d) => d.date === activeDay);
  }, [dateFilter, availableOrderDays]);

  const handleStepDay = (direction: "prev" | "next") => {
    if (availableOrderDays.length === 0) return;
    let newIdx = currentDayIndex;
    if (newIdx === -1) {
      newIdx = 0;
    } else if (direction === "prev") {
      newIdx = Math.min(availableOrderDays.length - 1, newIdx + 1);
    } else {
      newIdx = Math.max(0, newIdx - 1);
    }
    const targetDay = availableOrderDays[newIdx];
    if (targetDay) {
      setDateFilter({
        type: "day",
        label: targetDay.label,
        startDate: targetDay.date,
        endDate: targetDay.date,
        singleDay: targetDay.date,
      });
      triggerToast(`Switched to ${targetDay.label} (${targetDay.count} ${targetDay.count === 1 ? "order" : "orders"})`, "info");
    }
  };

  // Switch to All-Time Cumulative
  const handleSelectTillDate = () => {
    setDateFilter({
      type: "all",
      label: "All-Time to date",
      startDate: "2026-01-01",
      endDate: todayIso,
    });
    triggerToast("Switched to All-Time cumulative scope", "info");
  };

  useEffect(() => {
    setRecentOrdersPage(1);
  }, [recentOrdersStatusFilter, dateFilter, searchQuery]);

  const chartData = useMemo(() => {
    const days = chartPeriod === "7d" ? 7 : chartPeriod === "90d" ? 90 : 30;
    const bucketSize = chartPeriod === "90d" ? 7 : 1;
    const bucketCount = Math.ceil(days / bucketSize);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buckets: { start: Date; value: number; ordersCount: number }[] = [];
    for (let i = bucketCount - 1; i >= 0; i--) {
      const start = new Date(today);
      start.setDate(today.getDate() - i * bucketSize - (bucketSize - 1));
      buckets.push({ start, value: 0, ordersCount: 0 });
    }

    const bucketIndexByDay = new Map<string, number>();
    buckets.forEach((b, idx) => {
      for (let d = 0; d < bucketSize; d++) {
        const day = new Date(b.start);
        day.setDate(b.start.getDate() + d);
        const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
        bucketIndexByDay.set(key, idx);
      }
    });

    orders.forEach((order) => {
      const idx = bucketIndexByDay.get(parseOrderDateToDayString(order.date));
      if (idx === undefined) return;
      buckets[idx].value += order.total;
      buckets[idx].ordersCount += 1;
    });

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return buckets.map((b, idx) => {
      const label = `${monthNames[b.start.getMonth()]} ${b.start.getDate()}`;
      const showLabel = idx === 0 || idx === buckets.length - 1 || idx % Math.ceil(buckets.length / 5) === 0;
      const prev = idx > 0 ? buckets[idx - 1].value : b.value;
      const pct = idx === 0 || prev === 0 ? "+0.0%" : `${b.value >= prev ? "+" : ""}${(((b.value - prev) / prev) * 100).toFixed(1)}%`;
      return {
        dayLabel: showLabel ? label : "",
        dateStr: `${label}, ${b.start.getFullYear()}`,
        value: b.value,
        ordersCount: b.ordersCount,
        growthPct: pct,
      };
    });
  }, [orders, chartPeriod]);

  const revenueSummary = useMemo(() => {
    const totalRev = chartData.reduce((sum, d) => sum + d.value, 0);
    const totalOrd = chartData.reduce((sum, d) => sum + d.ordersCount, 0);
    const days = chartPeriod === "7d" ? 7 : chartPeriod === "90d" ? 90 : 30;
    const avgDaily = Math.round(totalRev / days);
    const avgDailyOrders = Math.round(totalOrd / days);
    let peakIdx = 0;
    let maxVal = -1;
    let peakOrderIdx = 0;
    let maxOrd = -1;
    chartData.forEach((d, i) => {
      if (d.value > maxVal) {
        maxVal = d.value;
        peakIdx = i;
      }
      if (d.ordersCount > maxOrd) {
        maxOrd = d.ordersCount;
        peakOrderIdx = i;
      }
    });

    const mid = Math.floor(chartData.length / 2);
    const firstHalf = chartData.slice(0, mid).reduce((sum, d) => sum + d.value, 0);
    const secondHalf = chartData.slice(mid).reduce((sum, d) => sum + d.value, 0);
    const growth = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;

    const firstHalfOrd = chartData.slice(0, mid).reduce((sum, d) => sum + d.ordersCount, 0);
    const secondHalfOrd = chartData.slice(mid).reduce((sum, d) => sum + d.ordersCount, 0);
    const growthOrd = firstHalfOrd > 0 ? ((secondHalfOrd - firstHalfOrd) / firstHalfOrd) * 100 : 0;

    return {
      totalRev,
      totalOrd,
      avgDaily,
      avgDailyOrders,
      peakIdx,
      peakDate: chartData[peakIdx]?.dateStr || "—",
      peakVal: maxVal,
      peakOrdDate: chartData[peakOrderIdx]?.dateStr || "—",
      peakOrdVal: Math.max(0, maxOrd),
      growthPct: firstHalf > 0 ? `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%` : null,
      growthPositive: growth >= 0,
      ordersGrowthPct: firstHalfOrd > 0 ? `${growthOrd >= 0 ? "+" : ""}${growthOrd.toFixed(1)}%` : null,
      ordersGrowthPositive: growthOrd >= 0,
    };
  }, [chartData, chartPeriod]);

  const activeChartMetric =
    revenueMetricMode === "revenue"
      ? {
          value: revenueSummary.totalRev,
          growthPct: revenueSummary.growthPct,
          positive: revenueSummary.growthPositive,
          avgPerDay: `₹${revenueSummary.avgDaily.toLocaleString("en-IN")}`,
          peakDate: revenueSummary.peakDate,
          peakValue: formatCompactInr(revenueSummary.peakVal),
          secondaryLabel: "Orders placed",
          secondaryValue: `${revenueSummary.totalOrd}`,
          prefix: "₹",
        }
      : {
          value: revenueSummary.totalOrd,
          growthPct: revenueSummary.ordersGrowthPct,
          positive: revenueSummary.ordersGrowthPositive,
          avgPerDay: `${revenueSummary.avgDailyOrders}`,
          peakDate: revenueSummary.peakOrdDate,
          peakValue: `${revenueSummary.peakOrdVal}`,
          secondaryLabel: "Period revenue",
          secondaryValue: `₹${revenueSummary.totalRev.toLocaleString("en-IN")}`,
          prefix: "",
        };

  return (
    <div className="space-y-6 pb-28 font-sans text-[var(--admin-text-primary)]">
      {/* ── UNIFIED OMNIPRESENT SAAS COMMAND HEADER & CONTROL STRIP ──────── */}
      <AdminHeader
        title="Dashboard"
        subtitle="Real-time revenue velocity, order fulfillment, and inventory health."
        adminName="Santhosh"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        orders={orders}
        products={unifiedProducts}
        sections={sections}
        topProducts={activeTopProducts}
        onSelectOrder={(order) => {
          setSelectedOrderForModal(order);
        }}
        pendingReturnsCount={pendingReturnsCount}
        currentFilter={dateFilter}
        onSelectFilter={(newFilter) => {
          setDateFilter(newFilter);
          triggerToast(`Applied period: ${newFilter.label}`, "info");
        }}
        showDateFilter={true}
        notifications={notifications}
        unreadNotifCount={unreadNotifCount}
        onMarkAllRead={handleMarkAllRead}
        onToggleRead={handleToggleRead}
        onDismissNotif={handleDismissNotif}
        onClearAllNotifs={handleClearAllNotifs}
        onNotifClick={handleNotifClick}
        onOpenWidgetDrawer={() => setIsWidgetDrawerOpen(true)}
        rightAction={
          <Link
            href="/admin/products/add"
            className="admin-focus inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[var(--admin-primary)] px-4 text-xs font-semibold text-white shadow-sm shadow-blue-500/20 transition-all hover:bg-[var(--admin-primary-hover)]"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>Add Product</span>
          </Link>
        }
      />

      {/* ── 4 CORE SAAS KPI METRIC CARDS (PAGE VIEWS, VISITORS, CLICKS, ORDERS) ── */}
      <AnimatePresence>
        {activeWidgetIds.includes("dashboard_overview") && (
          <motion.div
            layout
            key="widget-dashboard-overview"
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            <AdminKpiCards
              ordersCount={dateFilteredOrders.length}
              revenueSummary={revenueSummary}
              dateFilterLabel={dateFilter.label}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── LAYER 2: TOTAL PROFIT HERO ANALYTICS WORKBENCH (FULL WIDTH) ────── */}
      <section className="w-full">
        <TotalProfitChartCard
          orders={orders}
          dateFilter={dateFilter}
          activePeriod={chartPeriod as any}
          onPeriodChange={(p) => setChartPeriod(p as any)}
        />
      </section>

      {/* ── LAYER 3: DYNAMIC MODULAR WIDGETS BENTO ROW (AUTO-REFLOWING GRID) ── */}
      {(() => {
        const activeWidgets = [
          activeWidgetIds.includes("visitors_by_device") && "visitors_by_device",
          activeWidgetIds.includes("orders_performance") && "orders_performance",
          activeWidgetIds.includes("trend_analysis") && "trend_analysis",
          activeWidgetIds.includes("inventory_health") && "inventory_health",
        ].filter(Boolean) as string[];

        if (activeWidgets.length === 0) return null;

        const gridColClass =
          activeWidgets.length === 4
            ? "grid-cols-1 md:grid-cols-2 2xl:grid-cols-4"
            : activeWidgets.length === 3
            ? "grid-cols-1 md:grid-cols-3"
            : activeWidgets.length === 2
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

        return (
          <motion.section
            layout
            className={cn("grid gap-6", gridColClass)}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Modular Card A: Visitors by Device */}
            <AnimatePresence>
              {activeWidgetIds.includes("visitors_by_device") && (
                <motion.div
                  layout
                  key="widget-visitors-device"
                  initial={{ opacity: 0, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full"
                >
                  <VisitorsByDeviceCard className="h-full" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Modular Card B: Most Active Days Bar Chart */}
            <AnimatePresence>
              {activeWidgetIds.includes("orders_performance") && (
                <motion.div
                  layout
                  key="widget-orders-performance"
                  initial={{ opacity: 0, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full"
                >
                  <MostActiveDaysCard orders={orders} className="h-full" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Modular Card C: Repeat Customer Rate Radial Gauge */}
            <AnimatePresence>
              {activeWidgetIds.includes("trend_analysis") && (
                <motion.div
                  layout
                  key="widget-trend-analysis"
                  initial={{ opacity: 0, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full"
                >
                  <RepeatCustomerRateCard
                    orders={orders}
                    stats={stats}
                    selectedStatus={selectedStatusFilter}
                    onSelectStatus={(status) => setSelectedStatusFilter(status)}
                    className="h-full"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Modular Card D: Inventory Health Telemetry */}
            <AnimatePresence>
              {activeWidgetIds.includes("inventory_health") && (
                <motion.div
                  layout
                  key="widget-inventory-health"
                  initial={{ opacity: 0, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -8 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full"
                >
                  <InventoryHealthCard
                    products={unifiedProducts}
                    className="h-full"
                    onRestockProduct={(p) => {
                      const found = activeTopProducts.find((tp) => tp.id === p.id);
                      if (found) setSelectedTopProduct(found);
                      else setIsAllProductsModalOpen(true);
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        );
      })()}

      {/* ── LAYER 4: BEST SELLING PRODUCTS LEADERBOARD (FULL WIDTH) ─────────── */}
      <section className="w-full">
        <BestSellingProductsTable
          products={activeTopProducts}
          onSelectProduct={(p) => setSelectedTopProduct(p)}
          onExportCSV={() => downloadAllProductsCSV(activeTopProducts, topProductsTimeframe)}
          onViewAll={() => setIsAllProductsModalOpen(true)}
        />
      </section>

      {/* ── RECENT ORDERS MANAGER ────────────────────────────────────────────── */}
      <section className="w-full">
        {/* Recent Orders Table */}
        <div className="admin-card rounded-[20px] flex flex-col overflow-hidden">
          <div className="flex-1 flex flex-col min-h-0">
            {/* Header */}
            <div className="flex items-center justify-between p-6 sm:p-7 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <AdminIconBadge variant="section" icon={ShoppingCart} />
                <div className="min-w-0">
                  <h2 className="text-[18px] font-bold text-[var(--admin-text-primary)] leading-tight tracking-tight">
                    Recent Orders
                  </h2>
                  <p className="text-[12.5px] text-[var(--admin-text-muted)] font-normal mt-1 flex items-center gap-1.5 truncate">
                    <CalendarDays size={13} className="text-[var(--admin-text-muted)] shrink-0" />
                    <span className="truncate">
                      {dateFilter.type === "day"
                        ? `${allFilteredRecentOrders.length} ${allFilteredRecentOrders.length === 1 ? "order" : "orders"} on ${dateFilter.label}`
                        : dateFilter.type === "custom"
                        ? `${allFilteredRecentOrders.length} orders · ${dateFilter.startDate} to ${dateFilter.endDate}`
                        : `${allFilteredRecentOrders.length} latest orders`}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAllOrdersModalOpen(true)}
                  className="admin-focus group flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                >
                  <span>View All ({orders.length})</span>
                  <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </button>
                <Link
                  href="/admin/orders"
                  className="admin-focus flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                  title="Open Dedicated Full Page"
                >
                  <ExternalLink size={14} />
                </Link>
              </div>
            </div>

            {/* Recent Orders Status & Date Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-7 pb-4 border-b border-[var(--admin-border)]">
              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {["All", "Delivered", "Processing", "Shipped", "Returned"].map((status) => {
                  const isActive = recentOrdersStatusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setRecentOrdersStatusFilter(status)}
                      className={`h-9 px-4 rounded-[9px] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-bold border border-[var(--admin-border-strong)] shadow-xs"
                          : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>

              {/* Date Scope Control: Compact Date Range Picker */}
              <div className="flex items-center gap-2">
                <AdminDateRangePicker
                  currentFilter={dateFilter}
                  onSelectFilter={(newFilter) => {
                    setDateFilter(newFilter);
                    triggerToast(`Filter applied: ${newFilter.label}`, "info");
                  }}
                  orders={orders}
                  compact={true}
                  align="right"
                  customTriggerLabel={
                    dateFilter.type === "day"
                      ? `Day: ${dateFilter.singleDay || dateFilter.startDate}`
                      : dateFilter.type === "custom"
                      ? `${dateFilter.startDate.slice(5)} → ${dateFilter.endDate.slice(5)}`
                      : "All-Time to date"
                  }
                />
              </div>
            </div>

            {/* ── HIGH-DETAIL DATE SCOPE & DAY-WISE NAVIGATION HUB ── */}
            {dateFilter.type === "day" ? (
              <div className="mx-5 sm:mx-6 my-2.5 p-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col gap-2.5 animate-in fade-in duration-150">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[var(--admin-info)] shrink-0" />
                    <span className="text-xs text-[var(--admin-text-primary)] font-bold truncate">
                      Day-Wise Breakdown:{" "}
                      <span className="text-[var(--admin-text-muted)] underline decoration-white/20 font-medium">
                        {dateFilter.label}
                      </span>
                    </span>
                    <span className="text-[11px] text-[var(--admin-text-primary)] bg-[var(--admin-surface-hover)] font-bold px-2 py-0.5 rounded-full border border-[var(--admin-border-strong)] shrink-0">
                      {allFilteredRecentOrders.length} {allFilteredRecentOrders.length === 1 ? "order" : "orders"} • ₹{recentOrdersMetrics.totalRev.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Day Stepper & Till Date Reset */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStepDay("prev")}
                      disabled={currentDayIndex >= availableOrderDays.length - 1}
                      className="admin-focus flex cursor-pointer items-center gap-1 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)] disabled:pointer-events-none disabled:opacity-35"
                      title="Step to earlier date with orders"
                    >
                      <ChevronLeft size={12} />
                      <span>Earlier Day</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDay("next")}
                      disabled={currentDayIndex <= 0}
                      className="admin-focus flex cursor-pointer items-center gap-1 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)] disabled:pointer-events-none disabled:opacity-35"
                      title="Step to more recent date"
                    >
                      <span>Next Day</span>
                      <ChevronRight size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDateFilter({
                          type: "all",
                          label: "All-Time to date",
                          startDate: "2026-01-01",
                          endDate: todayIso,
                        });
                        triggerToast("Restored all-time order history", "info");
                      }}
                      className="ml-1 text-[11px] font-bold text-[var(--admin-text-primary)] hover:underline cursor-pointer"
                    >
                      View All-Time
                    </button>
                  </div>
                </div>

                {/* Quick Day Selector Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-[var(--admin-text-muted)] shrink-0 mr-1">
                    Select Day:
                  </span>
                  {availableOrderDays.map((dayItem) => {
                    const isSelected = (dateFilter.singleDay || dateFilter.startDate) === dayItem.date;
                    return (
                      <button
                        key={dayItem.date}
                        type="button"
                        onClick={() => {
                          setDateFilter({
                            type: "day",
                            label: dayItem.label,
                            startDate: dayItem.date,
                            endDate: dayItem.date,
                            singleDay: dayItem.date,
                          });
                          triggerToast(`Selected ${dayItem.label} (${dayItem.count} ${dayItem.count === 1 ? "order" : "orders"})`, "info");
                        }}
                        className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[6px] border px-2.5 py-1 text-[11px] transition-colors ${
                          isSelected
                            ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] font-bold border-[var(--admin-border-strong)]"
                            : "bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] border-[var(--admin-border)]"
                        }`}
                      >
                        <span>{dayItem.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                            isSelected ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                          }`}
                        >
                          {dayItem.count}
                        </span>
                        <span className={`text-[11px] ${isSelected ? "text-[var(--admin-text-muted)]" : "text-[var(--admin-text-muted)]"}`}>
                          ₹{Math.round(dayItem.totalRevenue).toLocaleString("en-IN")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : dateFilter.type === "custom" ? (
              <div className="mx-5 sm:mx-6 my-2 px-3.5 py-2 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)] animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <CalendarDays size={13} className="text-[var(--admin-text-primary)] shrink-0" />
                  <span>
                    <strong className="text-[var(--admin-text-primary)]">Custom Date Range:</strong> {dateFilter.startDate} → {dateFilter.endDate} ({allFilteredRecentOrders.length} orders found • ₹{recentOrdersMetrics.totalRev.toLocaleString("en-IN")})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter({
                      type: "all",
                      label: "All-Time to date",
                      startDate: "2026-01-01",
                      endDate: todayIso,
                    });
                    triggerToast("Reset to All-Time to date", "info");
                  }}
                  className="text-[var(--admin-text-primary)] hover:text-[var(--admin-text-primary)] font-bold hover:underline cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>Reset to All-Time</span>
                  <RotateCcw size={11} />
                </button>
              </div>
            ) : null}

            {/* Active Search & Filter Banner */}
            {searchQuery.trim() && (
              <div className="mx-5 sm:mx-6 my-2.5 p-2.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)] animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <Search size={13} className="text-[var(--admin-text-primary)] shrink-0" />
                  <span>
                    Showing orders matching <strong className="font-semibold text-[var(--admin-text-primary)]">&quot;{searchQuery}&quot;</strong> ({allFilteredRecentOrders.length} {allFilteredRecentOrders.length === 1 ? "order" : "orders"} found)
                  </span>
                </div>
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-[var(--admin-text-primary)] hover:text-[var(--admin-text-primary)] font-semibold flex items-center gap-1 cursor-pointer hover:underline"
                >
                  <X size={12} /> Clear search
                </button>
              </div>
            )}

            <div className="overflow-x-auto overflow-y-auto admin-scroll overscroll-x-contain flex-1 min-h-0">
              <table className="w-full table-fixed text-left border-collapse" role="table">
                <thead className="sticky top-0 z-10 bg-[var(--admin-surface-2)]">
                  <tr className="border-b border-[var(--admin-border-strong)] text-[11.5px] font-bold text-[var(--admin-text-muted)] uppercase tracking-[0.06em] select-none">
                    <th className="hidden px-4 py-3.5 text-left md:table-cell md:w-[16%] xl:w-[15%] 2xl:w-[13%]">Order ID</th>
                    <th className="hidden px-4 py-3.5 text-left 2xl:table-cell 2xl:w-[16%]">Customer</th>
                    <th className="w-[55%] px-4 py-3.5 text-left md:w-[38%] xl:w-[40%] 2xl:w-[28%]">Products</th>
                    <th className="w-[28%] px-3 py-3.5 text-right md:w-[18%] xl:w-[17%] 2xl:w-[14%]">Total</th>
                    <th className="hidden px-3 py-3.5 text-center md:table-cell md:w-[20%] md:px-4 xl:w-[19%] 2xl:w-[12%]">Status</th>
                    <th className="hidden px-4 py-3.5 text-center 2xl:table-cell 2xl:w-[10%]">Date</th>
                    <th className="w-[17%] px-2 py-3.5 text-center md:w-[8%] xl:w-[9%] 2xl:w-[7%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {displayedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-24 text-center text-xs text-[var(--admin-text-muted)]">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Package size={24} className="text-[var(--admin-text-muted)]" />
                          <span>No orders found matching the active filters.</span>
                          <button
                            type="button"
                            onClick={() => {
                              setRecentOrdersStatusFilter("All");
                              setDateFilter({
                                type: "all",
                                label: "All-Time to date",
                                startDate: "2026-01-01",
                                endDate: todayIso,
                              });
                            }}
                            className="text-[var(--admin-text-primary)] hover:underline font-semibold text-xs mt-1 cursor-pointer"
                          >
                            Reset filters to All Time
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    displayedOrders.map((order) => {
                      const customerName = order.shippingAddress?.name || "Customer";
                      const avatar = getCustomerAvatar(customerName);
                      const firstItem = order.items?.[0];
                      const primaryProductName = firstItem?.productName || order.itemNames?.[0] || "Custom Product";
                      const itemCount = order.itemsCount || order.items?.length || 1;
                      const otherCount = itemCount > 1 ? itemCount - 1 : 0;
                      const thumbUrl = firstItem?.imageUrl || "/products/shoes/veyro-shoe-01-primary.webp";
                      const variantSummary = [
                        firstItem?.selectedSize ? `Size: ${firstItem.selectedSize}` : null,
                        firstItem?.colorName || null,
                      ].filter(Boolean).join(" · ");

                      return (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrderForModal(order)}
                          className="hover:bg-[var(--admin-surface-hover)] cursor-pointer transition-colors duration-150 group border-b border-[var(--admin-border)]"
                          title="Click to deep inspect order"
                        >
                          {/* Order ID: Left-aligned for anchor clarity */}
                          <td className="hidden px-4 py-4 whitespace-nowrap text-left font-mono text-xs md:table-cell">
                            <span className="font-bold text-[13px] text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors select-all">
                              {order.id}
                            </span>
                          </td>

                          {/* Customer: full width, no awkward truncation */}
                          <td className="hidden px-4 py-4 whitespace-nowrap 2xl:table-cell">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center text-xs font-bold shrink-0 border border-[var(--admin-border-strong)]`}
                              >
                                {avatar.initial}
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-[13.5px] font-semibold text-[var(--admin-text-primary)] truncate block">
                                  {customerName}
                                </span>
                                {order.shippingAddress?.phone ? (
                                  <div className="text-[11.5px] text-[var(--admin-text-muted)] flex items-center gap-1 font-mono truncate mt-0.5">
                                    <Phone size={10} className="shrink-0 text-[var(--admin-text-muted)]" />
                                    <span className="truncate">{order.shippingAddress.phone}</span>
                                  </div>
                                ) : (
                                  <div className="text-[11.5px] text-[var(--admin-text-muted)] truncate mt-0.5">
                                    Registered Buyer
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Products: Thumbnail + Title + Variant pill */}
                          <td className="min-w-0 px-4 py-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-[9px] bg-[var(--admin-surface-2)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center">
                                <Image
                                  src={thumbUrl}
                                  alt={primaryProductName}
                                  width={36}
                                  height={36}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13.5px] font-semibold text-[var(--admin-text-primary)] truncate leading-tight group-hover:text-[var(--admin-primary)] transition-colors">
                                  {primaryProductName}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                  <span className="text-[11.5px] text-[var(--admin-text-muted)] truncate">
                                    {variantSummary || `${itemCount} item${itemCount === 1 ? "" : "s"}`}
                                  </span>
                                  {otherCount > 0 && (
                                    <span className="text-[11px] px-1.5 py-0.2 rounded-[4px] bg-[var(--admin-surface-hover)] text-[var(--admin-primary)] font-bold shrink-0">
                                      +{otherCount}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 md:hidden">
                                  <StatusPill status={order.status} />
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Total: Clear right alignment */}
                          <td className="px-3 py-4 whitespace-nowrap text-right">
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="text-sm sm:text-[14.5px] font-bold text-[var(--admin-text-primary)] font-heading tabular-nums">
                                ₹{order.total.toLocaleString("en-IN")}
                              </span>
                              <span className="inline-block px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)]">
                                {order.paymentMethod === "upi"
                                  ? "UPI • PAID"
                                  : order.paymentMethod === "card"
                                  ? "CARD • PAID"
                                  : order.paymentMethod === "cod"
                                  ? "COD • PENDING"
                                  : "PREPAID"}
                              </span>
                            </div>
                          </td>

                          {/* Status: Centered clean pill */}
                          <td className="hidden px-3 py-4 whitespace-nowrap text-center md:table-cell md:px-4">
                            <div className="flex items-center justify-center">
                              <StatusPill status={order.status} />
                            </div>
                          </td>

                          {/* Date: Centered with clock icon */}
                          <td className="hidden px-4 py-4 whitespace-nowrap text-center 2xl:table-cell">
                            <div className="flex flex-col items-center justify-center gap-0.5">
                              <div className="text-[12.5px] font-semibold text-[var(--admin-text-primary)]">
                                {order.date.includes(",") ? order.date.split(",")[0].trim() : order.date}
                              </div>
                              <div className="text-[11px] text-[var(--admin-text-muted)] flex items-center justify-center gap-1 font-mono">
                                <Clock size={10} className="text-[var(--admin-text-muted)] shrink-0" />
                                <span>{order.date.includes(",") ? order.date.split(",")[1].trim() : "Recorded"}</span>
                              </div>
                            </div>
                          </td>

                          {/* Actions: Centered 3-dots */}
                          <td className="px-2 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center">
                              <OrderRowMenu
                                order={order}
                                onUpdateStatus={(id, status) => {
                                  updateOrderStatus(id, status);
                                  triggerToast(`Order #${id} marked as ${status}`);
                                }}
                                onInspectOrder={(ord) => setSelectedOrderForModal(ord)}
                                onDownloadSlip={(ord) => printOrDownloadOrderSlip(ord)}
                                onCopyId={(id) => {
                                  navigator.clipboard.writeText(id);
                                  triggerToast(`Copied Order ID: ${id}`, "info");
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  {displayedOrders.length > 0 && displayedOrders.length < RECENT_ORDERS_PAGE_SIZE && recentOrdersStatusFilter !== "All" && (
                    <tr>
                      <td colSpan={7} className="py-3 px-4 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-2)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-primary)] shrink-0" />
                          <span>Showing all {displayedOrders.length} {recentOrdersStatusFilter} orders for this period</span>
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── CLEAN, HIGH-PRECISION ENTERPRISE FOOTER ── */}
          <div className="mt-auto px-5 py-3.5 bg-[var(--admin-surface-2)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 shrink-0">
            {/* Left: Summary text with count */}
            <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-primary)] shrink-0" />
              <span>
                Showing{" "}
                <strong className="text-[var(--admin-text-primary)] font-semibold">
                  {allFilteredRecentOrders.length === 0 ? 0 : (recentOrdersPage - 1) * RECENT_ORDERS_PAGE_SIZE + 1}
                </strong>
                –
                <strong className="text-[var(--admin-text-primary)] font-semibold">
                  {Math.min(recentOrdersPage * RECENT_ORDERS_PAGE_SIZE, allFilteredRecentOrders.length)}
                </strong>{" "}
                of <strong className="text-[var(--admin-text-primary)] font-semibold">{allFilteredRecentOrders.length}</strong> orders
              </span>
            </div>

            {/* Right: Pagination + Quick Actions */}
            <div className="flex items-center gap-3">
              {/* Pagination controls */}
              {totalRecentOrdersPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRecentOrdersPage((p) => Math.max(1, p - 1))}
                    disabled={recentOrdersPage === 1}
                    className="w-7 h-7 rounded-[8px] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
                    title="Previous Page"
                  >
                    <ChevronLeft size={13} />
                  </button>
                  {Array.from({ length: totalRecentOrdersPages }).map((_, i) => {
                    const pageNum = i + 1;
                    const isActive = recentOrdersPage === pageNum;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setRecentOrdersPage(pageNum)}
                        className={`w-7 h-7 rounded-[8px] text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                          isActive
                            ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] font-bold "
                            : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setRecentOrdersPage((p) => Math.min(totalRecentOrdersPages, p + 1))}
                    disabled={recentOrdersPage === totalRecentOrdersPages}
                    className="w-7 h-7 rounded-[8px] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
                    title="Next Page"
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              )}

              {/* Batch Actions */}
              <div className="flex items-center gap-2 border-l border-[var(--admin-border-strong)] pl-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadAllOrdersCSV(allFilteredRecentOrders);
                    triggerToast(`Exported ${allFilteredRecentOrders.length} orders to CSV`, "success");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all cursor-pointer"
                  title="Export currently filtered orders dataset as CSV"
                >
                  <Download size={12} className="text-[var(--admin-text-muted)]" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (displayedOrders[0]) {
                      printOrDownloadOrderSlip(displayedOrders[0]);
                    } else {
                      triggerToast("No orders available to print", "info");
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all cursor-pointer"
                  title="Print latest order dispatch slip"
                >
                  <Printer size={12} className="text-[var(--admin-text-muted)]" />
                  <span>Print Slip</span>
                </button>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* ── FIVE RICH MODALS (PORTALED TO ROOT BODY) ── */}
      <AdminPortal>
        {/* Return Requests Deep Review Modal */}
        <AnimatePresence>
          {isReturnModalOpen && (
            <ReturnRequestsReviewModal
              isOpen={isReturnModalOpen}
              onClose={() => setIsReturnModalOpen(false)}
              orders={orders}
              onReviewReturn={reviewReturnRequest}
            />
          )}
        </AnimatePresence>

        {/* All Top Products Catalog Leaderboard Modal (Base List: z-[100000]) */}
        <AnimatePresence>
          {isAllProductsModalOpen && (
            <AllTopProductsModal
              isOpen={isAllProductsModalOpen}
              onClose={() => setIsAllProductsModalOpen(false)}
              products={activeTopProducts}
              onSelectProduct={(p) => setSelectedTopProduct(p)}
              onExportAllCSV={() => {
                downloadAllProductsCSV(activeTopProducts, topProductsTimeframe);
                triggerToast("Full catalog leaderboard downloaded as CSV");
              }}
              timeframe={
                dateFilter.type === "day"
                  ? `Day-wise (${dateFilter.singleDay || dateFilter.startDate})`
                  : dateFilter.type === "custom"
                  ? `${dateFilter.startDate} to ${dateFilter.endDate}`
                  : "All-Time to date"
              }
              metric={topProductsMetric}
              isInspecting={Boolean(selectedTopProduct)}
            />
          )}
        </AnimatePresence>

        {/* Product Deep Performance & Retail Analytics Modal (Detail Modal: z-[100010]) */}
        <AnimatePresence>
          {selectedTopProduct && (
            <ProductPerformanceModal
              product={selectedTopProduct}
              onClose={() => setSelectedTopProduct(null)}
              orders={orders}
              onUpdateStock={handleUpdateStock}
              onUpdatePrice={handleUpdatePrice}
              showToast={(msg) => triggerToast(msg, "success")}
              isNested={isAllProductsModalOpen}
            />
          )}
        </AnimatePresence>

        {/* All Orders Manager Modal (Base List: z-[100000]) */}
        <AnimatePresence>
          {isAllOrdersModalOpen && (
            <AllOrdersManagerModal
              isOpen={isAllOrdersModalOpen}
              onClose={() => setIsAllOrdersModalOpen(false)}
              orders={orders}
              onSelectOrder={(ord) => {
                setSelectedOrderForModal(ord);
              }}
              onUpdateStatus={updateOrderStatus}
              showToast={(msg, type) => triggerToast(msg, type || "success")}
              isInspecting={Boolean(selectedOrderForModal)}
            />
          )}
        </AnimatePresence>

        {/* Order Deep Inspection Modal (Detail Modal: z-[100010]) */}
        <AnimatePresence>
          {selectedOrderForModal && (
            <OrderDeepInspectionModal
              order={selectedOrderForModal}
              onClose={() => setSelectedOrderForModal(null)}
              onUpdateStatus={updateOrderStatus}
              showToast={(msg, type) => triggerToast(msg, type || "success")}
              isNested={isAllOrdersModalOpen}
            />
          )}
        </AnimatePresence>

        {/* Add Widget Slide-Over Drawer (Phase 7: z-[100010]) */}
        <AnimatePresence>
          {isWidgetDrawerOpen && (
            <AddWidgetDrawer
              isOpen={isWidgetDrawerOpen}
              onClose={() => setIsWidgetDrawerOpen(false)}
              activeWidgetIds={activeWidgetIds}
              onToggleWidget={(id) => {
                setActiveWidgetIds((prev) => {
                  const exists = prev.includes(id);
                  const next = exists ? prev.filter((w) => w !== id) : [...prev, id];
                  const item = WIDGET_CATALOG.find((w) => w.id === id);
                  triggerToast(
                    exists
                      ? `${item?.title || "Widget"} removed from layout`
                      : `${item?.title || "Widget"} added to dashboard`,
                    exists ? "info" : "success"
                  );
                  try {
                    localStorage.setItem("veyro_admin_active_widgets", JSON.stringify(next));
                  } catch {
                    // Ignore
                  }
                  return next;
                });
              }}
              onResetWidgets={() => {
                const defaults = [
                  "dashboard_overview",
                  "visitors_by_device",
                  "orders_performance",
                  "trend_analysis",
                ];
                setActiveWidgetIds(defaults);
                try {
                  localStorage.setItem("veyro_admin_active_widgets", JSON.stringify(defaults));
                } catch {
                  // Ignore
                }
                triggerToast("Dashboard widgets reset to default layout", "info");
              }}
            />
          )}
        </AnimatePresence>

        {/* Floating System Notification Toast */}
        {adminToast && (
          <div className="fixed bottom-6 right-6 z-[100020] flex items-center gap-3 px-4 py-3 bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] text-xs sm:text-sm font-medium rounded-[8px] border border-[var(--admin-border-strong)] animate-in fade-in slide-in-from-bottom-3 duration-200">
            <CheckCircle className="text-[var(--admin-success)] shrink-0" size={18} />
            <span>{adminToast.message}</span>
            <button
              onClick={() => setAdminToast(null)}
              className="ml-2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </AdminPortal>
    </div>
  );
}
