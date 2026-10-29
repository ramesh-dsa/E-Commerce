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
import { AdminIconBadge } from "@/components/admin/AdminIconBadge";
import { StaggerGroup, StaggerItem, CountUp, DUR_FAST, EASE } from "@/components/admin/motion";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Badge } from "@/components/admin/ui";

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



// ─── AVATAR COLORS MAP ────────────────────────────────────────────────────────

const AVATAR_COLORS: Record<string, { bg: string; text: string }> = {
  B: { bg: "bg-[var(--admin-surface-hover)]", text: "text-[var(--admin-text-primary)]" },
  K: { bg: "bg-[var(--admin-warning-soft)]", text: "text-[var(--admin-warning)]" },
  P: { bg: "bg-[var(--admin-info-soft)]", text: "text-[var(--admin-info)]" },
  A: { bg: "bg-[var(--admin-success-soft)]", text: "text-[var(--admin-success)]" },
  D: { bg: "bg-[var(--admin-warning-soft)]", text: "text-[var(--admin-warning)]" },
  S: { bg: "bg-[var(--admin-info-soft)]", text: "text-[var(--admin-info)]" },
  R: { bg: "bg-[var(--admin-danger-soft)]", text: "text-[var(--admin-danger)]" },
  M: { bg: "bg-[var(--admin-surface-hover)]", text: "text-[var(--admin-text-primary)]" },
};

function getCustomerAvatar(name: string): { initial: string; bg: string; text: string } {
  const clean = name?.trim() || "Customer";
  const initial = clean.charAt(0).toUpperCase();
  if (AVATAR_COLORS[initial]) {
    return { initial, ...AVATAR_COLORS[initial] };
  }
  return { initial, bg: "bg-[var(--admin-surface-hover)]", text: "text-[var(--admin-text-primary)]" };
}

// ─── STATUS PILL STYLING ──────────────────────────────────────────────────────

function StatusPill({ status }: { status: OrderStatus | string }) {
  let display = status;
  let variant: "neutral" | "success" | "warning" | "danger" | "info" = "neutral";

  switch (status) {
    case "Delivered":
      display = "Delivered";
      variant = "success";
      break;
    case "Processing":
    case "Confirmed":
    case "Packed":
      display = "Processing";
      variant = "warning";
      break;
    case "Shipped":
    case "Out for Delivery":
      display = "Shipped";
      variant = "info";
      break;
    case "Cancelled":
      display = "Cancelled";
      variant = "danger";
      break;
    case "Return Requested":
      display = "Return Requested";
      variant = "danger";
      break;
    case "Returned":
      display = "Returned";
      variant = "neutral";
      break;
  }

  return (
    <Badge variant={variant} className="max-w-full" title={display}>
      <span className="min-w-0 truncate">{display}</span>
    </Badge>
  );
}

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

// ─── ADMIN PORTAL ROOT HELPER ────────────────────────────────────────────────

function AdminPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === "undefined") {
    return null;
  }
  return createPortal(children, document.body);
}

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

// ─── PENDING RETURN REQUESTS REVIEW MODAL ────────────────────────────────────

interface ReturnRequestData {
  orderId: string;
  orderTotal: number;
  requestedAt: string;
  reason: string;
  details?: string;
  status: "pending" | "approved" | "rejected";
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: string;
  item: {
    name: string;
    image: string;
    details: string;
    quantity: number;
    price: number;
  };
}

function ReturnRequestsReviewModal({
  isOpen,
  onClose,
  orders,
  onReviewReturn,
}: {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onReviewReturn: (orderId: string, decision: "approved" | "rejected", note?: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"pending" | "resolved">("pending");
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "reject" | "exchange" } | null>(null);

  // Keyboard Escape listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  // Extract pending return requests from live orders
  const pendingRequests = useMemo(() => {
    const list: ReturnRequestData[] = [];
    orders.forEach((o) => {
      if (o.returnRequest && o.returnRequest.status === "pending") {
        const firstItem = o.items?.[0];
        list.push({
          orderId: o.id,
          orderTotal: o.total,
          requestedAt: o.returnRequest.requestedAt,
          reason: o.returnRequest.reason,
          details: o.returnRequest.details,
          status: o.returnRequest.status,
          customerName: o.shippingAddress?.name || "Customer",
          customerPhone: o.shippingAddress?.phone || "+91 98401 23456",
          customerAddress: o.shippingAddress?.address || "Chennai, Tamil Nadu",
          paymentMethod: o.paymentMethod || "Card",
          item: {
            name: firstItem?.productName || o.itemNames?.[0] || "Blanc Court Sneaker",
            image: firstItem?.imageUrl || "/products/shoes/blanc-court-sneaker.webp",
            details: `${firstItem?.colorName || "Original"} • Size ${firstItem?.selectedSize || "UK 8"}`,
            quantity: firstItem?.quantity || 1,
            price: firstItem?.totalPrice || o.total,
          },
        });
      }
    });
    return list;
  }, [orders]);

  // Extract resolved return requests (approved or rejected)
  const resolvedRequests = useMemo(() => {
    const list: ReturnRequestData[] = [];
    orders.forEach((o) => {
      if (
        o.returnRequest &&
        (o.returnRequest.status === "approved" || o.returnRequest.status === "rejected")
      ) {
        const firstItem = o.items?.[0];
        list.push({
          orderId: o.id,
          orderTotal: o.total,
          requestedAt: o.returnRequest.requestedAt,
          reason: o.returnRequest.reason,
          details: o.returnRequest.details,
          status: o.returnRequest.status,
          customerName: o.shippingAddress?.name || "Customer",
          customerPhone: o.shippingAddress?.phone || "+91 98401 23456",
          customerAddress: o.shippingAddress?.address || "Chennai, Tamil Nadu",
          paymentMethod: o.paymentMethod || "Card",
          item: {
            name: firstItem?.productName || o.itemNames?.[0] || "Blanc Court Sneaker",
            image: firstItem?.imageUrl || "/products/shoes/blanc-court-sneaker.webp",
            details: `${firstItem?.colorName || "Original"} • Size ${firstItem?.selectedSize || "UK 8"}`,
            quantity: firstItem?.quantity || 1,
            price: firstItem?.totalPrice || o.total,
          },
        });
      }
    });
    return list;
  }, [orders]);

  const showToast = (text: string, type: "success" | "reject" | "exchange" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleApproveRefund = (orderId: string, customerName: string, amount: number) => {
    onReviewReturn(orderId, "approved", `Full refund of ₹${amount.toLocaleString("en-IN")} initiated to original payment method.`);
    showToast(`Approved refund of ₹${amount.toLocaleString("en-IN")} for ${customerName}`, "success");
  };

  const handleApproveExchange = (orderId: string, customerName: string) => {
    onReviewReturn(orderId, "approved", "Exchange approved. Replacement order queued for warehouse fulfillment.");
    showToast(`Exchange approved for ${customerName}. Replacement order initiated.`, "exchange");
  };

  const handleConfirmReject = (orderId: string, customerName: string) => {
    const finalReason = rejectReason.trim() || "Item does not meet return policy requirements (worn / tags removed).";
    onReviewReturn(orderId, "rejected", finalReason);
    setRejectingOrderId(null);
    setRejectReason("");
    showToast(`Return request for ${customerName} was rejected.`, "reject");
  };

  const totalRefundExposure = pendingRequests.reduce((sum, r) => sum + r.item.price, 0);

  return (
    <motion.div 
      key="return-review-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-6 admin-scrim overflow-hidden"
      onClick={onClose}
    >
      <motion.div
        key="return-review-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--admin-elevated)] rounded-[var(--admin-radius-card)] max-w-2xl w-full my-auto border border-[var(--admin-border-strong)] overflow-hidden flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-label="Return Requests Review Modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast Alert */}
        {toastMessage && (
          <div className="bg-[var(--admin-surface)] text-[var(--admin-text-primary)] px-4 py-2.5 text-xs font-semibold text-center flex items-center justify-center gap-2 border-b border-[var(--admin-border)] animate-in slide-in-from-top duration-200">
            {toastMessage.type === "success" ? (
              <CheckCircle2 size={14} className="text-[var(--admin-success)] shrink-0" />
            ) : toastMessage.type === "exchange" ? (
              <RefreshCw size={14} className="text-[var(--admin-warning)] shrink-0" />
            ) : (
              <XCircle size={14} className="text-[var(--admin-danger)] shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface)]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-[8px] bg-[var(--admin-warning-soft)] border border-[var(--admin-warning)]/25 flex items-center justify-center text-[var(--admin-warning)] shrink-0">
              <RotateCcw size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tracking-tight leading-tight">
                  Return Requests Review
                </h2>
                {pendingRequests.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border border-transparent">
                    {pendingRequests.length} Pending
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] font-normal mt-0.5">
                Review return reasons, approve instant refunds, or dispatch replacements
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="admin-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Sub-Header Tabs */}
        <div className="px-6 py-2.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("pending")}
              className={`flex cursor-pointer items-center gap-2 rounded-[6px] px-3.5 py-1.5 font-semibold transition-colors ${
                activeTab === "pending"
                  ? "bg-[var(--admin-primary)] text-[var(--admin-on-primary)]"
                  : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              <span>Pending Review</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                activeTab === "pending" ? "bg-black/20 text-[var(--admin-text-primary)]" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
              }`}>
                {pendingRequests.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("resolved")}
              className={`flex cursor-pointer items-center gap-2 rounded-[6px] px-3.5 py-1.5 font-semibold transition-colors ${
                activeTab === "resolved"
                  ? "bg-[var(--admin-primary)] text-[var(--admin-on-primary)]"
                  : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              }`}
            >
              <span>Resolved History</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                activeTab === "resolved" ? "bg-black/20 text-[var(--admin-text-primary)]" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
              }`}>
                {resolvedRequests.length}
              </span>
            </button>
          </div>

          {activeTab === "pending" && pendingRequests.length > 0 && (
            <div className="text-[11px] text-[var(--admin-text-muted)] hidden sm:block">
              Refund Exposure: <strong className="text-[var(--admin-text-primary)] font-heading font-bold tabular-nums">₹{totalRefundExposure.toLocaleString("en-IN")}</strong>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto admin-scroll space-y-4 flex-1 bg-[var(--admin-surface-2)]">
          {activeTab === "pending" ? (
            pendingRequests.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--admin-success-soft)] border border-transparent text-[var(--admin-success)] flex items-center justify-center mx-auto mb-3 text-2xl">
                  ✓
                </div>
                <h3 className="text-base font-heading font-bold text-[var(--admin-text-primary)]">
                  All Return Requests Resolved!
                </h3>
                <p className="text-xs text-[var(--admin-text-muted)] max-w-sm mx-auto mt-1 mb-5">
                  You have reviewed and processed every customer return request. Your customer service queue is 100% up to date.
                </p>
                <div className="flex items-center justify-center gap-3">
                  {resolvedRequests.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("resolved")}
                      className="admin-focus cursor-pointer rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-4 py-2 text-[13px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                    >
                      View Resolved History ({resolvedRequests.length})
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="admin-focus cursor-pointer rounded-[8px] bg-[var(--admin-primary)] px-4 py-2 text-[13px] font-medium text-[var(--admin-on-primary)] transition-colors hover:bg-[var(--admin-primary-hover)]"
                  >
                    Done & Return to Dashboard
                  </button>
                </div>
              </div>
            ) : (
              pendingRequests.map((req) => {
                const isRejecting = rejectingOrderId === req.orderId;
                const avatar = getCustomerAvatar(req.customerName);

                return (
                  <div
                    key={req.orderId}
                    className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] transition-colors overflow-hidden"
                  >
                    {/* Item Top Header */}
                    <div className="px-5 py-3.5 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[var(--admin-text-primary)] bg-[var(--admin-surface-hover)] px-2.5 py-1 rounded-[8px] border border-[var(--admin-border-strong)]">
                          {req.orderId}
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)]">
                          Requested: <strong className="text-[var(--admin-text-muted)] font-medium">{req.requestedAt}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border border-transparent">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-warning)]" />
                          Pending Review
                        </span>
                        <span className="text-sm font-heading font-bold text-[var(--admin-text-primary)] tabular-nums">
                          ₹{req.item.price.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      {/* Customer Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center font-bold text-xs shrink-0`}>
                            {avatar.initial}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[var(--admin-text-primary)]">
                              {req.customerName}
                            </div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] truncate max-w-xs">
                              {req.customerAddress}
                            </div>
                          </div>
                        </div>

                        {/* Contact Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={`tel:${req.customerPhone.replace(/\s+/g, "")}`}
                            className="admin-focus flex cursor-pointer items-center gap-1 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3 py-1 text-[11px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                          >
                            <Phone size={11} className="text-[var(--admin-text-muted)]" />
                            <span>Call</span>
                          </a>
                          <a
                            href={`https://wa.me/${req.customerPhone.replace(/[^0-9]/g, "")}?text=Hi%20${encodeURIComponent(req.customerName)},%20this%20is%20VEYRO%20Support%20regarding%20your%20return%20request%20for%20order%20${req.orderId}.`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-focus flex cursor-pointer items-center gap-1 rounded-[6px] border border-transparent bg-[var(--admin-success-soft)] px-3 py-1 text-[11px] font-medium text-[var(--admin-success)] transition-colors hover:opacity-90"
                          >
                            <MessageSquare size={11} className="text-[var(--admin-success)]" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      {/* Product Card Row */}
                      <div className="flex items-center gap-3.5 bg-[var(--admin-surface-2)] p-3 rounded-[8px] border border-[var(--admin-border)]">
                        <div className="relative w-12 h-12 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0">
                          <Image
                            src={req.item.image}
                            alt={req.item.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--admin-text-primary)] truncate">
                            {req.item.name}
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                            {req.item.details} • Qty: {req.item.quantity}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-heading font-bold text-[var(--admin-text-primary)] tabular-nums">
                            ₹{req.item.price.toLocaleString("en-IN")}
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] capitalize">
                            {req.paymentMethod}
                          </div>
                        </div>
                      </div>

                      {/* Customer Return Reason Box */}
                      <div className="bg-[var(--admin-warning)]/10 border border-[var(--admin-warning)]/20 rounded-[8px] p-3.5 text-xs text-[var(--admin-warning)]">
                        <div className="flex items-center gap-1.5 font-bold text-[var(--admin-warning)] mb-1">
                          <AlertTriangle size={13} className="text-[var(--admin-warning)] shrink-0" />
                          <span>Return Reason: {req.reason}</span>
                        </div>
                        {req.details && (
                          <p className="text-[11px] text-[var(--admin-text-muted)] leading-relaxed pl-4 border-l-2 border-[var(--admin-warning)]/60 ml-1 italic mt-1.5">
                            &quot;{req.details}&quot;
                          </p>
                        )}
                      </div>

                      {/* Reject Dialog Form */}
                      {isRejecting ? (
                        <div className="bg-[var(--admin-danger)]/10 border border-[var(--admin-danger)]/20 rounded-[8px] p-3.5 space-y-3 animate-in fade-in duration-150">
                          <div className="text-xs font-bold text-[var(--admin-danger)]">
                            Specify Rejection Reason:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              "Item tags removed / worn",
                              "Exceeded 7-day return window",
                              "Item damaged by customer",
                              "Defect not found upon verification",
                            ].map((pre) => (
                              <button
                                key={pre}
                                type="button"
                                onClick={() => setRejectReason(pre)}
                                className={`px-2.5 py-1 rounded-[8px] text-[11px] font-medium transition-colors cursor-pointer ${
                                  rejectReason === pre
                                    ? "bg-[var(--admin-danger)] text-[var(--admin-on-primary)] font-bold"
                                    : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] border border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
                                }`}
                              >
                                {pre}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Or type a custom rejection note for customer..."
                            className="w-full text-xs px-3 py-2 bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] placeholder-[var(--admin-text-muted)] rounded-[8px] border border-[var(--admin-border-strong)] focus:outline-none focus:border-[var(--admin-danger)]"
                          />
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingOrderId(null);
                                setRejectReason("");
                              }}
                              className="px-3 py-1.5 text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmReject(req.orderId, req.customerName)}
                              className="admin-focus cursor-pointer rounded-[8px] bg-[var(--admin-danger)] px-4 py-1.5 text-[13px] font-medium text-[var(--admin-on-primary)] transition-colors hover:opacity-90"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Action Buttons */
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleApproveRefund(req.orderId, req.customerName, req.item.price)}
                            className="admin-focus flex min-w-[170px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-[var(--admin-success)] px-4 py-2.5 text-[13px] font-medium text-[var(--admin-on-primary)] transition-colors hover:opacity-90"
                          >
                            <CheckCircle2 size={14} />
                            <span>Approve & Refund ₹{req.item.price.toLocaleString("en-IN")}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleApproveExchange(req.orderId, req.customerName)}
                            className="admin-focus flex cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                          >
                            <RotateCcw size={13} />
                            <span>Approve Exchange</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRejectingOrderId(req.orderId);
                              setRejectReason("Item tags removed / worn");
                            }}
                            className="admin-focus cursor-pointer rounded-[8px] border border-transparent bg-[var(--admin-danger-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--admin-danger)] transition-colors hover:opacity-90"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )
          ) : (
            /* Resolved History Tab */
            resolvedRequests.length === 0 ? (
              <div className="py-12 text-center text-[var(--admin-text-muted)] text-xs">
                No processed returns in history yet. Review pending requests to populate audit log.
              </div>
            ) : (
              resolvedRequests.map((req) => {
                const avatar = getCustomerAvatar(req.customerName);
                const isApproved = req.status === "approved";

                return (
                  <div
                    key={req.orderId}
                    className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[var(--admin-text-primary)] bg-[var(--admin-surface-hover)] px-2 py-0.5 rounded-[8px] border border-[var(--admin-border-strong)]">
                          {req.orderId}
                        </span>
                        <span className="text-xs font-semibold text-[var(--admin-text-primary)]">
                          {req.customerName}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isApproved
                            ? "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border border-transparent"
                            : "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border border-transparent"
                        }`}
                      >
                        {isApproved ? (
                          <>
                            <CheckCircle2 size={12} className="text-[var(--admin-success)]" />
                            <span>Approved</span>
                          </>
                        ) : (
                          <>
                            <XCircle size={12} className="text-[var(--admin-danger)]" />
                            <span>Rejected</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-[8px] overflow-hidden bg-[var(--admin-surface-2)] shrink-0 border border-[var(--admin-border-strong)]">
                        <Image src={req.item.image} alt={req.item.name} fill className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="font-bold text-[var(--admin-text-primary)] truncate">{req.item.name}</div>
                        <div className="text-[var(--admin-text-muted)] text-[11px]">{req.item.details} • ₹{req.item.price.toLocaleString("en-IN")}</div>
                      </div>
                    </div>

                    <div className="text-[11px] bg-[var(--admin-surface-2)] p-2.5 rounded-[8px] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                      <span className="font-semibold text-[var(--admin-text-primary)]">Resolution Note: </span>
                      {req.details || "Processed by administrator"}
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-[var(--admin-text-muted)]">
            {pendingRequests.length > 0 ? (
              <>
                Total pending refund exposure:{" "}
                <strong className="text-[var(--admin-text-primary)] font-heading font-bold tabular-nums">
                  ₹{totalRefundExposure.toLocaleString("en-IN")}
                </strong>{" "}
                across {pendingRequests.length} item{pendingRequests.length === 1 ? "" : "s"}
              </>
            ) : (
              <span className="text-[var(--admin-success)] font-semibold">
                ✓ All customer returns processed &amp; synchronized.
              </span>
            )}
          </div>
          <Link
            href="/admin/orders"
            onClick={onClose}
            className="text-[var(--admin-primary)] hover:underline font-bold flex items-center gap-1"
          >
            <span>View Full Orders Manager</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── TOP PRODUCTS CSV EXPORT UTILITIES ───────────────────────────────────────

function downloadProductCSV(product: TopProductItem) {
  const rows = [
    ["VEYRO LUXURY RETAIL - PRODUCT SALES & PERFORMANCE REPORT"],
    ["Report Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["Product Overview"],
    ["Product Name", product.name],
    ["SKU", product.sku],
    ["Category", product.category],
    ["Rank", product.rank.toString()],
    ["Retail Price (INR)", product.unitPrice.toString()],
    ["Unit Cost / COGS (INR)", product.cogs.toString()],
    ["Gross Margin %", `${product.marginPercent}%`],
    ["Total Units Sold", product.soldCount.toString()],
    ["Gross Revenue (INR)", product.revenue.toString()],
    ["Current Stock Remaining", product.stock.toString()],
    ["Stock Health Status", product.stockStatus.toUpperCase()],
    ["Return Rate %", `${product.returnRate}%`],
    ["Customer Rating", `${product.rating} / 5.0 (${product.reviewCount} reviews)`],
    [],
    ["Variant / Size Velocity Breakdown"],
    ["Size / Variant", "Units Sold", "Revenue (INR)", "Current Stock", "Bestseller"],
    ...product.variants.map((v) => [
      v.size,
      v.sold.toString(),
      v.revenue.toString(),
      v.stock.toString(),
      v.isBestseller ? "YES (Top Volume)" : "Normal",
    ]),
  ];

  const csvContent = rows
    .map((r) => r.map((cell) => `"${(cell || "").toString().replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `VEYRO_${product.sku}_Performance_Report.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadAllProductsCSV(items: TopProductItem[], timeframeLabel: string = "Month") {
  const headers = [
    "Rank",
    "Product Name",
    "SKU",
    "Category",
    "Units Sold",
    "Retail Price (INR)",
    "Unit Cost (INR)",
    "Gross Margin %",
    "Gross Revenue (INR)",
    "Current Stock",
    "Stock Status",
    "Growth %",
    "Return Rate %",
    "Rating",
  ];

  const rows = items.map((p) => [
    p.rank.toString(),
    p.name,
    p.sku,
    p.category,
    p.soldCount.toString(),
    p.unitPrice.toString(),
    p.cogs.toString(),
    `${p.marginPercent}%`,
    p.revenue.toString(),
    p.stock.toString(),
    p.stockStatus.toUpperCase(),
    `+${p.growth}%`,
    `${p.returnRate}%`,
    `${p.rating}/5.0`,
  ]);

  const allRows = [
    [`VEYRO CATALOG SALES LEADERBOARD - ${timeframeLabel.toUpperCase()}`],
    ["Generated At", new Date().toLocaleString("en-IN")],
    [],
    headers,
    ...rows,
  ];

  const csvContent = allRows
    .map((r) => r.map((cell) => `"${(cell || "").toString().replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `VEYRO_Top_Products_Leaderboard_${timeframeLabel.toLowerCase()}_2026.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ─── DEEP PRODUCT PERFORMANCE & RETAIL INSIGHTS MODAL ─────────────────────────

function ProductPerformanceModal({
  product,
  onClose,
  orders,
  onUpdateStock,
  onUpdatePrice,
  showToast,
  isNested = false,
}: {
  product: TopProductItem | null;
  onClose: () => void;
  orders: OrderRecord[];
  onUpdateStock: (productId: string, newStock: number) => void;
  onUpdatePrice: (productId: string, newPrice: number) => void;
  showToast: (msg: string) => void;
  isNested?: boolean;
}) {
  const { products: catalogProducts } = useProducts();
  const [activeTab, setActiveTab] = useState<"variants" | "orders" | "actions">("variants");
  const [stockInput, setStockInput] = useState<number>(product ? product.stock : 0);
  const [priceInput, setPriceInput] = useState<number>(product ? product.unitPrice : 0);

  // Dynamic resilient resolution so Live Store never 404s or shows the wrong product
  const liveStoreSlug = useMemo(() => {
    if (!product) return "";
    // 1. Direct slug match in live catalog
    if (product.slug && catalogProducts.some((p) => p.slug === product.slug)) {
      return product.slug;
    }
    // 2. Match by SKU
    if (product.sku) {
      const matchBySku = catalogProducts.find(
        (p) => p.sku && p.sku.toUpperCase() === product.sku.toUpperCase()
      );
      if (matchBySku) return matchBySku.slug;
    }
    // 3. Match by ID
    if (product.id) {
      const matchById = catalogProducts.find((p) => p.id === product.id);
      if (matchById) return matchById.slug;
    }
    // 4. Match by primary image URL
    if (product.imageUrl) {
      const matchByImg = catalogProducts.find(
        (p) => p.imageUrl === product.imageUrl || p.secondaryImageUrl === product.imageUrl
      );
      if (matchByImg) return matchByImg.slug;
    }
    // 5. Match by exact or partial name
    const targetName = product.name.trim().toLowerCase();
    const matchByName = catalogProducts.find(
      (p) =>
        p.name.trim().toLowerCase() === targetName ||
        p.name.toLowerCase().includes(targetName) ||
        targetName.includes(p.name.toLowerCase())
    );
    if (matchByName) return matchByName.slug;

    return product.slug || "";
  }, [product, catalogProducts]);

  // Sync inputs whenever selected product changes
  useEffect(() => {
    if (product) {
      setStockInput(product.stock);
      setPriceInput(product.unitPrice);
      setActiveTab("variants");
    }
  }, [product]);

  // Keyboard Escape listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    if (product) {
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [product, onClose]);

  if (!product) return null;

  // Filter orders containing this item or similar category
  const matchingOrders = orders.filter((o) =>
    o.items?.some(
      (it) =>
        it.productName.toLowerCase().includes(product.name.toLowerCase()) ||
        product.name.toLowerCase().includes(it.productName.toLowerCase()) ||
        it.productSlug === product.slug ||
        (liveStoreSlug && it.productSlug === liveStoreSlug) ||
        it.productId === product.id
    )
  );

  // Dynamically scale/derive variant performance so it 100% matches active hero card volume
  const activeVariants = useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return [
        {
          size: "Standard",
          sold: product.soldCount,
          revenue: product.revenue,
          stock: product.stock,
          isBestseller: true,
        },
      ];
    }

    if (product.variants.length === 1) {
      return [
        {
          ...product.variants[0],
          sold: product.soldCount,
          revenue: product.revenue,
          stock: product.stock,
        },
      ];
    }

    const baseSum = product.variants.reduce((acc, v) => acc + (v.sold || 1), 0) || 1;
    let runningSold = 0;
    let runningRev = 0;

    return product.variants.map((v, idx) => {
      const isLast = idx === product.variants.length - 1;
      const weight = (v.sold || 1) / baseSum;
      const vSold = isLast ? Math.max(0, product.soldCount - runningSold) : Math.round(product.soldCount * weight);
      const vRev = isLast ? Math.max(0, product.revenue - runningRev) : Math.round(product.revenue * weight);
      runningSold += vSold;
      runningRev += vRev;

      return {
        ...v,
        sold: vSold,
        revenue: vRev,
      };
    });
  }, [product]);

  // Calculated live gross margin based on priceInput
  const simulatedMargin = priceInput > 0
    ? Math.round(((priceInput - product.cogs) / priceInput) * 1000) / 10
    : 0;

  const handleStockSave = () => {
    onUpdateStock(product.id, stockInput);
    showToast(`Stock updated to ${stockInput} units for ${product.name}`);
  };

  const handlePriceSave = () => {
    onUpdatePrice(product.id, priceInput);
    showToast(`Retail price set to ₹${priceInput.toLocaleString("en-IN")} (${simulatedMargin}% margin)`);
  };

  const handleDownloadCSV = () => {
    downloadProductCSV(product);
    showToast(`Performance report downloaded for ${product.name}`);
  };

  return (
    <motion.div
      key="product-performance-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`fixed inset-0 z-[100010] flex items-center justify-center p-3 sm:p-5 overflow-hidden ${
        isNested ? "bg-transparent" : "admin-scrim"
      }`}
      onClick={onClose}
    >
      <motion.div
        key="product-performance-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--admin-elevated)] rounded-[12px] border border-[var(--admin-border-strong)] max-w-3xl w-full overflow-hidden flex flex-col my-auto max-h-[88vh] shadow-[var(--admin-shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-4 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0 relative ">
              <Image
                src={product.imageUrl}
                alt={product.name}
                width={48}
                height={48}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 min-w-0">
                <h2 className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] leading-tight break-words">
                  {product.name}
                </h2>
                {product.rank && (
                  <span className="shrink-0 text-[12px] font-medium bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border border-transparent px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Star size={10} className="fill-amber-400 text-[var(--admin-warning)]" />
                    <span>#{product.rank} Bestseller</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)] flex-wrap">
                <span className="font-medium text-[var(--admin-text-muted)]">{product.category}</span>
                <span className="text-[var(--admin-text-primary)]/20">•</span>
                <span className="font-mono text-[11px]">SKU: {product.sku}</span>
                <span className="text-[var(--admin-text-primary)]/20 hidden sm:inline">•</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--admin-text-muted)]">
                  <Star size={11} className="fill-amber-400 text-[var(--admin-warning)]" />
                  <strong className="text-[var(--admin-text-primary)]">{Number(product.rating).toFixed(1)}</strong> ({product.reviewCount} reviews)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCSV}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] text-xs font-medium transition-all cursor-pointer"
              title="Export product performance data to CSV"
            >
              <Download size={13} />
              <span className="hidden md:inline">Export CSV</span>
            </button>

            <a
              href={`/product/${liveStoreSlug || product.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] text-xs font-medium transition-all cursor-pointer"
              title="Open customer view in store"
            >
              <ExternalLink size={13} />
              <span className="hidden md:inline">Live Store</span>
            </a>

            <button
              onClick={onClose}
              className="admin-focus ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
              title="Close (Esc)"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* 4-Card Hero Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 sm:px-6 sm:py-3.5 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)]">
          {/* Revenue */}
          <div className="bg-[var(--admin-surface)] p-3 rounded-[8px] border border-[var(--admin-border)] flex flex-col justify-between min-h-[86px]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider">
              <span>Gross Revenue</span>
              <IndianRupee size={13} className="text-[var(--admin-text-primary)]/35" />
            </div>
            <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums tracking-tight">
              ₹{product.revenue.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-[var(--admin-success)] font-semibold flex items-center gap-1">
              <TrendingUp size={11} />
              <span>+{product.growth}% vs prev</span>
            </div>
          </div>

          {/* Units Sold */}
          <div className="bg-[var(--admin-surface)] p-3 rounded-[8px] border border-[var(--admin-border)] flex flex-col justify-between min-h-[86px]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider">
              <span>Units Sold</span>
              <Package size={13} className="text-[var(--admin-text-primary)]/35" />
            </div>
            <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums tracking-tight">
              {product.soldCount} units
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] font-medium">
              ~{(product.soldCount / 30).toFixed(1)} units / day
            </div>
          </div>

          {/* Unit Margin */}
          <div className="bg-[var(--admin-surface)] p-3 rounded-[8px] border border-[var(--admin-border)] flex flex-col justify-between min-h-[86px]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider">
              <span>Unit Margin</span>
              <Percent size={13} className="text-[var(--admin-text-primary)]/35" />
            </div>
            <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums tracking-tight">
              {product.marginPercent}%
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] font-medium leading-none">
              ₹{Math.max(0, product.unitPrice - product.cogs)} profit / unit
            </div>
          </div>

          {/* Warehouse Stock */}
          <div className="bg-[var(--admin-surface)] p-3 rounded-[8px] border border-[var(--admin-border)] flex flex-col justify-between min-h-[86px]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider">
              <span>Warehouse Stock</span>
              <Boxes size={13} className="text-[var(--admin-text-primary)]/35" />
            </div>
            <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums tracking-tight">
              {product.stock} units
            </div>
            <div className="text-[11px] font-medium flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${product.stock <= 10 ? "bg-[var(--admin-accent)]" : "bg-[var(--admin-success)]"}`} />
              <span className={product.stock <= 10 ? "text-[var(--admin-warning)] font-semibold" : "text-[var(--admin-text-muted)]"}>
                {product.stock <= 10 ? `Low (${product.stock} left)` : "Healthy inventory"}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation - Clean Segmented Pill Bar */}
        <div className="flex items-center gap-1.5 px-5 sm:px-6 py-2.5 bg-[var(--admin-surface)] border-b border-[var(--admin-border)]">
          <button
            onClick={() => setActiveTab("variants")}
            className={`py-1.5 px-3 text-xs font-semibold rounded-[8px] transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "variants"
                ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]  border border-[var(--admin-border-strong)]"
                : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent"
            }`}
          >
            <Layers size={13} />
            <span>Variants &amp; Sizes</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`py-1.5 px-3 text-xs font-semibold rounded-[8px] transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "orders"
                ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]  border border-[var(--admin-border-strong)]"
                : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent"
            }`}
          >
            <ShoppingCart size={13} />
            <span>Customer Orders ({matchingOrders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("actions")}
            className={`py-1.5 px-3 text-xs font-semibold rounded-[8px] transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "actions"
                ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]  border border-[var(--admin-border-strong)]"
                : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent"
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>Restock &amp; Pricing</span>
          </button>
        </div>

        {/* Tab Content - Clean Natural Hugging (Matches Image 1, Zero Artificial Fillers) */}
        <div className="p-4 sm:p-5 overflow-y-auto admin-scroll bg-[var(--admin-surface-2)] space-y-3.5 overscroll-contain max-h-[380px]">
          {activeTab === "variants" && (
            <div className="space-y-3">
              <div className="border border-[var(--admin-border)] rounded-[12px] overflow-hidden bg-[var(--admin-surface)] ">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] font-semibold border-b border-[var(--admin-border)] select-none">
                    <tr>
                      <th className="py-2.5 px-4 text-left font-semibold">Variant / Size</th>
                      <th className="py-2.5 px-4 text-right font-semibold">Share of Sales</th>
                      <th className="py-2.5 px-4 text-right font-semibold">Units Sold</th>
                      <th className="py-2.5 px-4 text-right font-semibold">Revenue</th>
                      <th className="py-2.5 px-4 text-right font-semibold">Available Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {(() => {
                      const totalVariantUnits = activeVariants.reduce((acc, curr) => acc + curr.sold, 0);
                      return activeVariants.map((v) => {
                        const sharePct = totalVariantUnits > 0 ? Math.round((v.sold / totalVariantUnits) * 100) : 0;
                        const isLow = v.stock <= 3;
                        const isMedium = v.stock <= 6;
                        return (
                          <tr key={v.size} className="hover:bg-[var(--admin-surface-2)] transition-colors">
                            <td className="py-3 px-4 font-semibold text-[var(--admin-text-primary)]">
                              <div className="flex items-center gap-2">
                                <span>{v.size}</span>
                                {v.isBestseller && (
                                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--admin-warning)] bg-[var(--admin-warning-soft)] border border-transparent px-2 py-0.5 rounded-full">
                                    <Star size={9} className="fill-amber-400 text-[var(--admin-warning)]" />
                                    <span>Bestseller</span>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="text-[11px] text-[var(--admin-text-muted)] font-medium tabular-nums">{sharePct}%</span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[var(--admin-text-primary)] tabular-nums">
                              {v.sold}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-[var(--admin-text-primary)] tabular-nums">
                              ₹{v.revenue.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums">
                                <span className={`w-1.5 h-1.5 rounded-full ${isLow ? "bg-[var(--admin-danger)]" : isMedium ? "bg-[var(--admin-accent)]" : "bg-[var(--admin-success)]"}`} />
                                <span className={isLow ? "text-red-300 font-semibold" : "text-[var(--admin-text-muted)]"}>
                                  {v.stock} in stock
                                </span>
                              </span>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Clean Operational Summary Bar - 100% Mathematically Unified */}
              <div className="px-4 py-2.5 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <div className="flex items-center gap-3">
                  <span>Active Variants: <strong className="text-[var(--admin-text-primary)] font-semibold">{activeVariants.length}</strong></span>
                  <span className="text-[var(--admin-text-primary)]/20">•</span>
                  <span>Warehouse Stock: <strong className="text-[var(--admin-text-primary)] font-semibold">{product.stock} units</strong></span>
                </div>
                <div>
                  Total Units Sold: <strong className="text-[var(--admin-text-primary)] tabular-nums font-semibold">{product.soldCount}</strong>
                </div>
              </div>
            </div>
          )}

          {activeTab === "orders" && (
            <div className="space-y-2.5">
              {matchingOrders.length > 0 ? (
                matchingOrders.map((order) => {
                  const customerCity = order.shippingAddress?.address?.split(",")?.slice(-2)?.[0]?.trim() || "Chennai";
                  return (
                    <div
                      key={order.id}
                      className="p-3 px-4 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-border-strong)] transition-colors flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[var(--admin-text-primary)]">
                              {order.id}
                            </span>
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {order.date}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                order.status === "Delivered"
                                  ? "bg-emerald-500/15 text-[var(--admin-success)] border border-emerald-500/25"
                                  : order.status === "Shipped"
                                  ? "bg-sky-500/15 text-[var(--admin-info)] border border-sky-500/25"
                                  : order.status === "Cancelled"
                                  ? "bg-amber-500/15 text-[var(--admin-warning)] border border-amber-500/25"
                                  : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] border border-[var(--admin-border-strong)]"
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate">
                            Customer: <strong className="text-[var(--admin-text-primary)] font-medium">{order.shippingAddress?.name || "Verified Customer"}</strong> ({customerCity})
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="font-heading font-bold text-[var(--admin-text-primary)] tabular-nums block">
                            ₹{order.total.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[11px] text-[var(--admin-text-muted)]">
                            {order.itemsCount} {order.itemsCount === 1 ? "item" : "items"}
                          </span>
                        </div>
                        <Link
                          href={`/orders/${order.id}`}
                          target="_blank"
                          className="px-3 py-1.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] text-xs font-semibold transition-colors"
                        >
                          Inspect
                        </Link>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 px-6 text-center bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] flex flex-col items-center justify-center">
                  <div className="w-10 h-10 rounded-[8px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] flex items-center justify-center mb-2.5 text-[var(--admin-text-muted)]">
                    <Package size={18} />
                  </div>
                  <p className="text-xs font-semibold text-[var(--admin-text-primary)]">
                    No active orders in current live batch
                  </p>
                  <p className="text-[11px] text-[var(--admin-text-muted)] max-w-sm mx-auto mt-1 leading-relaxed">
                    Lifetime fulfilled volume: <strong className="text-[var(--admin-text-primary)]">{product.soldCount} units</strong>. Storefront checkout orders link here automatically in real-time.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "actions" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Card 1: Warehouse Restock */}
              <div className="p-4 sm:p-5 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col justify-between space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-heading font-bold text-xs text-[var(--admin-text-primary)] flex items-center gap-1.5">
                      <Boxes size={14} className="text-[var(--admin-text-faint)]" />
                      <span>Warehouse Restock</span>
                    </div>
                    <span className="text-[11px] text-[var(--admin-text-muted)]">
                      Current: <strong className="text-[var(--admin-text-primary)] font-semibold">{product.stock} units</strong>
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Adjust on-hand inventory levels for this SKU.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[8px] px-3.5 py-2">
                    <span className="text-xs text-[var(--admin-text-muted)] font-medium">New Stock:</span>
                    <input
                      type="number"
                      min={0}
                      value={stockInput}
                      onChange={(e) => setStockInput(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-24 text-right text-xs font-bold text-[var(--admin-text-primary)] bg-transparent outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[10, 25, 50, 100].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => setStockInput((s) => s + inc)}
                        className="flex-1 py-1 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text-primary)] cursor-pointer transition-colors text-center"
                      >
                        +{inc}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleStockSave}
                    className="w-full py-2.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all cursor-pointer  flex items-center justify-center gap-1.5"
                  >
                    Save Stock Update
                  </button>
                </div>
              </div>

              {/* Card 2: Price & Margin */}
              <div className="p-4 sm:p-5 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col justify-between space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-heading font-bold text-xs text-[var(--admin-text-primary)] flex items-center gap-1.5">
                      <Tag size={14} className="text-[var(--admin-text-faint)]" />
                      <span>Price &amp; Margin Optimizer</span>
                    </div>
                    <span className="text-[11px] text-[var(--admin-text-muted)]">
                      Unit Cost: <strong className="text-[var(--admin-text-primary)] font-semibold">₹{product.cogs}</strong>
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Tune retail price and simulate profit margins live.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[8px] px-3.5 py-2">
                    <span className="text-xs text-[var(--admin-text-muted)] font-medium">Retail Price:</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-[var(--admin-text-primary)]/60">₹</span>
                      <input
                        type="number"
                        min={product.cogs}
                        step={50}
                        value={priceInput}
                        onChange={(e) => setPriceInput(Math.max(1, parseInt(e.target.value) || 0))}
                        className="w-24 text-right text-xs font-bold text-[var(--admin-text-primary)] bg-transparent outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  </div>

                  <div className="px-3 py-1.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center justify-between text-[11px]">
                    <span className="text-[var(--admin-text-muted)]">Gross Margin:</span>
                    <span className="font-bold tabular-nums text-[var(--admin-text-primary)]">
                      <span
                        className={
                          simulatedMargin >= 50
                            ? "text-[var(--admin-success)]"
                            : simulatedMargin >= 30
                            ? "text-[var(--admin-warning)]"
                            : "text-[var(--admin-danger)]"
                        }
                      >
                        {simulatedMargin}%
                      </span>
                      <span className="text-[var(--admin-text-muted)] font-normal ml-1">
                        (₹{Math.max(0, priceInput - product.cogs)} profit)
                      </span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handlePriceSave}
                    className="w-full py-2.5 rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-[var(--admin-on-primary)] text-xs font-semibold transition-all cursor-pointer  border border-transparent flex items-center justify-center gap-1.5"
                  >
                    Apply New Price
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>


        {/* Footer */}
        <div className="px-5 py-2.5 sm:px-6 sm:py-2.5 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
          <div className="text-[var(--admin-text-muted)] text-[11px] flex items-center gap-2">
            <span className="font-mono text-[var(--admin-text-muted)]">SKU: {product.sku}</span>
            <span className="text-[var(--admin-text-primary)]/20">•</span>
            <span>{product.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-medium text-xs border border-[var(--admin-border-strong)] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── COMPREHENSIVE ALL TOP PRODUCTS LEADERBOARD MODAL ─────────────────────────

function AllTopProductsModal({
  isOpen,
  onClose,
  products,
  onSelectProduct,
  onExportAllCSV,
  timeframe,
  metric,
  isInspecting = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  products: TopProductItem[];
  onSelectProduct: (product: TopProductItem) => void;
  onExportAllCSV: () => void;
  timeframe: string;
  metric: "revenue" | "units";
  isInspecting?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock">("all");
  const [sortBy, setSortBy] = useState<"revenue" | "units" | "margin" | "growth">("revenue");

  // Keyboard Escape listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Filter & sort with smart search & synonym normalization
  const searchMatched = useMemo(() => {
    return search ? searchTopProducts(products, search) : products;
  }, [products, search]);

  const filtered = searchMatched
    .filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (stockFilter === "low_stock" && p.stock > 10) return false;
      if (stockFilter === "in_stock" && p.stock <= 10) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "revenue") return b.revenue - a.revenue;
      if (sortBy === "units") return b.soldCount - a.soldCount;
      if (sortBy === "margin") return b.marginPercent - a.marginPercent;
      if (sortBy === "growth") return b.growth - a.growth;
      return 0;
    });

  const totalRev = filtered.reduce((acc, p) => acc + p.revenue, 0);
  const totalUnits = filtered.reduce((acc, p) => acc + p.soldCount, 0);
  const avgMargin = filtered.length > 0
    ? Math.round((filtered.reduce((acc, p) => acc + p.marginPercent, 0) / filtered.length) * 10) / 10
    : 0;
  const maxRevenue = Math.max(...products.map((p) => p.revenue), 1);

  return (
    <motion.div
      key="all-products-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      style={{ pointerEvents: isInspecting ? "none" : "auto" }}
      className="fixed inset-0 z-[100000] admin-scrim flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      onClick={onClose}
    >
      <motion.div
        key="all-products-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{
          opacity: isInspecting ? 0 : 1,
          scale: isInspecting ? 0.94 : 1,
          y: isInspecting ? -10 : 0,
        }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--admin-elevated)] rounded-[12px] border border-[var(--admin-border-strong)] max-w-6xl xl:max-w-7xl w-full overflow-hidden flex flex-col my-auto h-[88vh] min-h-[580px] max-h-[880px] shadow-[var(--admin-shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <AdminIconBadge variant="section" icon={Sparkles} />
            <div>
              <h2 className="text-[20px] sm:text-2xl font-heading font-bold text-[var(--admin-text-primary)] leading-tight tracking-tight">
                Top Products Leaderboard
              </h2>
              <p className="text-xs sm:text-[13px] text-[var(--admin-text-muted)] mt-1">
                Complete retail performance, units moved, gross margin analysis, and stock health
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExportAllCSV}
              className="flex items-center gap-2 h-9 px-4 rounded-[12px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={15} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-[12px] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] flex items-center justify-center transition-colors cursor-pointer outline-none"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* Search */}
          <div className="relative flex-1 min-w-[280px] max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name, SKU, category..."
              className="w-full h-10 pl-10 pr-3 bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border-strong)] text-xs sm:text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-primary)] transition-colors"
            />
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            {["all", "T-Shirts", "Shoes", "Watches"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-9 px-4 rounded-[8px] text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center justify-center ${
                  categoryFilter === cat
                    ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)] "
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                }`}
              >
                {cat === "all" ? "All Categories" : cat}
              </button>
            ))}
          </div>

          {/* Stock Filter & Sort */}
          <div className="flex items-center gap-2.5">
            <AdminSelect
              value={stockFilter}
              onValueChange={(val) => setStockFilter(val as "all" | "in_stock" | "low_stock")}
              options={STOCK_FILTER_OPTIONS}
              className="w-44"
              triggerClassName="h-10 text-xs sm:text-[13px] font-medium rounded-[12px]"
              aria-label="Filter leaderboard inventory by stock status"
            />

            <AdminSelect
              value={sortBy}
              onValueChange={(val) => setSortBy(val as "revenue" | "units" | "margin" | "growth")}
              options={TOP_PRODUCTS_SORT_OPTIONS}
              className="w-56"
              triggerClassName="h-10 text-xs sm:text-[13px] font-medium rounded-[12px]"
              aria-label="Sort leaderboard products"
            />
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="overflow-y-auto admin-scroll flex-1 min-h-0 overscroll-contain bg-[var(--admin-surface-2)]">
          <table className="w-full text-left text-xs sm:text-[13px] [border-collapse:separate] [border-spacing:0]" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
            <thead className="text-[var(--admin-text-muted)] font-bold text-[11px] sm:text-xs uppercase tracking-wider select-none">
              <tr>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 pl-6 pr-3 w-16 text-center">Rank</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 min-w-[280px]">Product</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-28">Category</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-center w-28">Units Sold</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-right w-28">Price</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 text-right w-36">Total Revenue</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-center w-24">Margin</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 text-center w-32">Stock</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 pl-3 pr-6 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filtered.map((item, idx) => {
                return (
                  <tr
                    key={item.id}
                    onClick={() => {
                      onSelectProduct(item);
                    }}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors group cursor-pointer border-b border-[var(--admin-border)]"
                  >
                    <td className="py-4.5 pl-6 pr-3 text-center">
                      <div className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] font-heading font-bold text-[13px] flex items-center justify-center mx-auto tabular-nums group-hover:border-[var(--admin-border-strong)] group-hover:bg-black/[0.08] transition-colors">
                        {idx + 1}
                      </div>
                    </td>

                    <td className="py-4.5 px-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-[12px] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            width={48}
                            height={48}
                            className="w-full h-full object-cover rounded-[8px]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--admin-text-primary)] text-[14px] leading-snug tracking-tight truncate group-hover:text-[var(--admin-text-primary)] transition-colors">
                            {item.name}
                          </div>
                          <div className="text-[12px] text-[var(--admin-text-muted)] font-mono tracking-wide mt-0.5 select-all">
                            {item.sku}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4.5 px-3">
                      <span className="text-[13px] text-[var(--admin-text-muted)] font-medium">
                        {item.category}
                      </span>
                    </td>

                    <td className="py-4.5 px-3 text-center">
                      <span className="font-heading font-semibold text-[14px] text-[var(--admin-text-primary)] tabular-nums">
                        {item.soldCount.toLocaleString("en-IN")}
                      </span>
                    </td>

                    <td className="py-4.5 px-3 text-right">
                      <span className="font-heading font-semibold text-[14px] text-[var(--admin-text-primary)] tabular-nums">
                        ₹{item.unitPrice.toLocaleString("en-IN")}
                      </span>
                    </td>

                    <td className="py-4.5 px-4 text-right">
                      <div className="font-heading font-bold text-[16px] text-[var(--admin-text-primary)] tabular-nums">
                        ₹{item.revenue.toLocaleString("en-IN")}
                      </div>
                      <div className="text-xs text-[var(--admin-success)] font-semibold tabular-nums mt-0.5">
                        +{item.growth}%
                      </div>
                    </td>

                    <td className="py-4.5 px-3 text-center">
                      <span className="font-heading font-bold text-[14px] text-[var(--admin-success)] tabular-nums">
                        {item.marginPercent}%
                      </span>
                    </td>

                    <td className="py-4.5 px-4 text-center">
                      {item.stock <= 10 ? (
                        <span className="text-[13px] font-bold text-[var(--admin-warning)] tabular-nums">
                          {item.stock} left
                        </span>
                      ) : (
                        <span className="text-[13px] font-medium text-[var(--admin-text-muted)] tabular-nums">
                          {item.stock} in stock
                        </span>
                      )}
                    </td>

                    <td className="py-4.5 pl-3 pr-6 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProduct(item);
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] text-xs font-semibold border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] transition-all cursor-pointer"
                      >
                        <span>Inspect</span>
                        <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5 text-[var(--admin-text-faint)] group-hover:text-[var(--admin-text-primary)]" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer KPI Summary Bar */}
        <div className="p-4 sm:p-5 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-6 sm:gap-8">
            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Filtered Revenue</div>
              <div className="text-[16px] sm:text-[20px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                ₹{totalRev.toLocaleString("en-IN")}
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Total Volume</div>
              <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                {totalUnits.toLocaleString("en-IN")} <span className="text-xs font-normal text-[var(--admin-text-muted)] font-sans">items</span>
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Average Margin</div>
              <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-success)] tabular-nums mt-0.5">
                {avgMargin}%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExportAllCSV}
              className="h-10 px-4 rounded-[12px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center gap-2"
            >
              <Download size={14} />
              <span>Export All ({filtered.length})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-[12px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-[var(--admin-on-primary)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer  shadow-[var(--admin-primary)]/20"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── ADMIN GLOBAL SEARCH BAR COMPONENT ───────────────────────────────────────

const getSearchStatusBadge = (status: string) => {
  switch (status) {
    case "Delivered":
      return "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border-[var(--admin-border-strong)]";
    case "Processing":
    case "Confirmed":
    case "Packed":
      return "bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border-[var(--admin-border-strong)]";
    case "Shipped":
    case "Out for Delivery":
      return "bg-[var(--admin-info)]/15 text-[var(--admin-info)] border-[var(--admin-border-strong)]";
    case "Cancelled":
      return "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border-[var(--admin-border-strong)]";
    case "Returned":
    case "Return Requested":
      return "bg-[var(--admin-surface-hover)] text-[var(--admin-primary)] border-[var(--admin-border-strong)]";
    default:
      return "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] border-[var(--admin-border-strong)]";
  }
};

const OrderResultRow = React.memo(function OrderResultRow({
  order,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  order: OrderRecord;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  const customer = order.shippingAddress?.name || "Customer";
  const firstItem = order.items?.[0]?.productName || "Items";
  const extraItems = order.items && order.items.length > 1 ? ` +${order.items.length - 1} more` : "";

  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`p-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/60 text-[var(--admin-text-primary)] transition-none"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-75"
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-xs text-[var(--admin-text-primary)]">
            {order.id}
          </span>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getSearchStatusBadge(
              order.status
            )}`}
          >
            {order.status}
          </span>
        </div>
        <div className="text-xs text-[var(--admin-text-muted)] truncate mt-0.5">
          <strong className="font-semibold text-[var(--admin-text-primary)]">{customer}</strong> • {firstItem}
          {extraItems}
        </div>
        <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
          {order.date} • {order.shippingAddress?.address ? order.shippingAddress.address.split(",").slice(-2).join(",").trim() : "India"}
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-2">
        <span className="text-xs font-bold text-[var(--admin-text-primary)]">
          ₹{order.total.toLocaleString("en-IN")}
        </span>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]" />
      </div>
    </div>
  );
});

const SectionResultRow = React.memo(function SectionResultRow({
  sec,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  sec: CustomSection;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`p-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/60 text-[var(--admin-text-primary)] transition-none"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-75"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] font-bold text-xs flex items-center justify-center shrink-0">
          #
        </span>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {sec.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {sec.products?.length || 0} product{sec.products?.length === 1 ? "" : "s"} · /section/{sec.slug}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 flex items-center gap-1.5 text-xs text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] font-medium">
        <span>Manage</span>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]" />
      </div>
    </div>
  );
});

const ProductResultRow = React.memo(function ProductResultRow({
  product,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  product: Product;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`p-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/60 text-[var(--admin-text-primary)] transition-none"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-75"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-[8px] bg-[var(--admin-surface-2)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          ) : (
            <Package size={16} className="text-[var(--admin-text-muted)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {product.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {product.category} • SKU: {product.sku || product.id}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-2">
        <div>
          <div className="text-xs font-bold text-[var(--admin-text-primary)]">
            ₹{product.price.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[var(--admin-success)] font-medium">In Stock</div>
        </div>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]" />
      </div>
    </div>
  );
});

const CustomerResultRow = React.memo(function CustomerResultRow({
  cust,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  cust: { name: string; phone: string; address: string; ordersCount: number; totalSpent: number };
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`p-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/60 text-[var(--admin-text-primary)] transition-none"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-75"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] font-bold text-xs flex items-center justify-center shrink-0">
          {cust.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {cust.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {cust.phone || "Verified Customer"} • {cust.address ? cust.address.split(",").slice(-2).join(",").trim() : "India"}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-xs font-semibold text-[var(--admin-text-primary)]">
          {cust.ordersCount} {cust.ordersCount === 1 ? "order" : "orders"}
        </div>
        <div className="text-[11px] text-[var(--admin-text-muted)] font-medium">
          ₹{cust.totalSpent.toLocaleString("en-IN")} total
        </div>
      </div>
    </div>
  );
});

function AdminGlobalSearchBar({
  searchQuery,
  setSearchQuery,
  orders,
  products,
  sections,
  onSelectOrder,
  pendingReturnsCount = 0,
}: {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  orders: OrderRecord[];
  products: Product[];
  sections?: CustomSection[];
  onSelectOrder?: (order: OrderRecord) => void;
  pendingReturnsCount?: number;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "orders" | "products" | "customers">("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchDraft, setSearchDraft] = useState(searchQuery);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Sync draft state if parent searchQuery changes externally
  useEffect(() => {
    setSearchDraft(searchQuery);
  }, [searchQuery]);

  const deferredQuery = useDeferredValue(searchDraft);

  // Keyboard shortcut '/' or 'Cmd+K' / 'Ctrl+K'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) &&
        document.activeElement !== inputRef.current
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter Matching Orders with Smart Normalization & Synonyms
  const matchingOrders = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchOrders(orders, deferredQuery);
  }, [orders, deferredQuery]);

  // Filter Matching Products with Normalization, Synonyms & Typo Tolerance
  const matchingProducts = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchProducts(products, deferredQuery);
  }, [products, deferredQuery]);

  // Filter Matching Custom Sections
  const matchingSections = useMemo(() => {
    if (!deferredQuery.trim() || !sections) return [];
    return searchSections(sections, deferredQuery);
  }, [sections, deferredQuery]);

  // Filter Matching Customers
  const matchingCustomers = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    const q = deferredQuery.toLowerCase().trim();
    const strippedQ = stripToAlphaNumeric(deferredQuery);
    const customerMap = new Map<
      string,
      { name: string; phone: string; address: string; ordersCount: number; totalSpent: number }
    >();

    orders.forEach((o) => {
      const name = o.shippingAddress?.name?.trim();
      if (!name) return;
      const key = name.toLowerCase();
      const strippedKey = stripToAlphaNumeric(name);
      if (
        key.includes(q) ||
        strippedKey.includes(strippedQ) ||
        o.shippingAddress.phone?.includes(q) ||
        o.shippingAddress.address?.toLowerCase().includes(q)
      ) {
        const existing = customerMap.get(key) || {
          name,
          phone: o.shippingAddress.phone || "",
          address: o.shippingAddress.address || "",
          ordersCount: 0,
          totalSpent: 0,
        };
        existing.ordersCount += 1;
        existing.totalSpent += o.total;
        customerMap.set(key, existing);
      }
    });

    return Array.from(customerMap.values());
  }, [orders, deferredQuery]);

  const totalResults =
    matchingOrders.length +
    matchingProducts.length +
    matchingCustomers.length +
    matchingSections.length;

  // Visible slices matching what is displayed in the DOM
  const visibleOrders = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "orders") return [];
    return matchingOrders.slice(0, activeTab === "orders" ? 20 : 4);
  }, [matchingOrders, activeTab]);

  const visibleSections = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "products") return [];
    return matchingSections;
  }, [matchingSections, activeTab]);

  const visibleProducts = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "products") return [];
    return matchingProducts.slice(0, activeTab === "products" ? 20 : 4);
  }, [matchingProducts, activeTab]);

  const visibleCustomers = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "customers") return [];
    return matchingCustomers.slice(0, activeTab === "customers" ? 20 : 3);
  }, [matchingCustomers, activeTab]);

  // Flattened results for keyboard navigation (1:1 with rendered items)
  const flattenedItems = useMemo(() => {
    const list: Array<{ type: "order" | "product" | "customer" | "section"; data: any }> = [];
    visibleOrders.forEach((o) => list.push({ type: "order", data: o }));
    visibleSections.forEach((s) => list.push({ type: "section", data: s }));
    visibleProducts.forEach((p) => list.push({ type: "product", data: p }));
    visibleCustomers.forEach((c) => list.push({ type: "customer", data: c }));
    return list;
  }, [visibleOrders, visibleSections, visibleProducts, visibleCustomers]);

  // Reset selected index when query or tab changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [deferredQuery, activeTab]);

  // Scroll active item into view only if out of viewport (block: "nearest", behavior: "auto")
  useEffect(() => {
    if (!isOpen) return;
    const container = resultsContainerRef.current;
    if (!container) return;
    const selectedEl = container.querySelector<HTMLElement>('[data-selected="true"]');
    if (!selectedEl) return;
    const containerRect = container.getBoundingClientRect();
    const elRect = selectedEl.getBoundingClientRect();
    if (elRect.top < containerRect.top || elRect.bottom > containerRect.bottom) {
      selectedEl.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }, [selectedIndex, isOpen]);

  const handleKeyDownInInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, flattenedItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + flattenedItems.length) % Math.max(1, flattenedItems.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const currentItem = flattenedItems[selectedIndex];
      if (currentItem) {
        if (currentItem.type === "order") {
          setIsOpen(false);
          inputRef.current?.blur();
          setSearchQuery(searchDraft);
          onSelectOrder?.(currentItem.data);
        } else if (currentItem.type === "section") {
          router.push(`/admin/custom-sections`);
          setIsOpen(false);
          setSearchQuery(searchDraft);
        } else if (currentItem.type === "product") {
          router.push(currentItem.data.slug ? `/product/${currentItem.data.slug}` : "/admin/products");
          setIsOpen(false);
          setSearchQuery(searchDraft);
        } else if (currentItem.type === "customer") {
          setSearchDraft(currentItem.data.name);
          setSearchQuery(currentItem.data.name);
          setIsOpen(false);
        }
      }
    }
  };

  return (
    <div className="w-full md:w-80 lg:w-96 relative" ref={containerRef}>
      {/* Search Input Box Matching Target Design */}
      <div className="relative">
        <Search
          size={16}
          className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-150 ${
            isOpen ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"
          } pointer-events-none`}
        />
        <input
          ref={inputRef}
          type="text"
          value={searchDraft}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setSearchDraft(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDownInInput}
          placeholder="Search orders, products, customers..."
          className={`w-full text-xs sm:text-sm pl-10 pr-9 py-2 rounded-[12px] touch-manipulation transition-colors ${
            isOpen
              ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border-[var(--admin-border-strong)] ring-1 ring-black/10"
              : "bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border-[var(--admin-border-strong)] placeholder-[var(--admin-text-muted)]"
          } border focus:outline-none`}
        />
        {searchDraft ? (
          <button
            onClick={() => {
              setSearchDraft("");
              setSearchQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer p-0.5"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        ) : (
          <kbd className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[var(--admin-text-muted)] bg-[var(--admin-surface-hover)] px-1.5 py-0.5 rounded pointer-events-none">
            /
          </kbd>
        )}
      </div>

      {/* Live Search Results Dropdown Palette */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-full md:w-[480px] lg:w-[540px] bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border-strong)] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Top Filter Tabs when searching */}
          {searchDraft.trim() ? (
            <div className="flex items-center gap-1 p-2 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)] text-xs">
              {(
                [
                  { id: "all", label: "All", count: totalResults },
                  { id: "orders", label: "Orders", count: matchingOrders.length },
                  { id: "products", label: "Products", count: matchingProducts.length },
                  { id: "customers", label: "Customers", count: matchingCustomers.length },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-[8px] font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                      activeTab === tab.id ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-2.5 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider flex items-center justify-between">
              <span>Quick Actions & Suggested Searches</span>
              <span className="text-[11px] font-normal normal-case text-[var(--admin-text-muted)]">Press / to focus anytime</span>
            </div>
          )}

          {/* Results Scrollable Area */}
          <div
            ref={resultsContainerRef}
            className="max-h-[380px] overflow-y-auto admin-scroll divide-y divide-[var(--admin-border)] p-2 space-y-2 touch-manipulation"
          >
            {/* Case A: Query is empty -> Quick Actions & Filter Pills */}
            {!searchDraft.trim() ? (
              <div className="space-y-4 py-1">
                {/* Quick Navigation Links */}
                <div>
                  <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 mb-1.5">
                    Quick Navigation
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        router.push("/admin/products/add");
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left hover:bg-[var(--admin-surface-hover)] transition-colors text-xs text-[var(--admin-text-primary)] cursor-pointer group"
                    >
                      <div className="w-7 h-7 rounded-[8px] bg-[var(--admin-surface-2)] text-[var(--admin-warning)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                        <Plus size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text-primary)]">Add New Product</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] truncate">Create catalog item</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        router.push("/admin/orders");
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left hover:bg-[var(--admin-surface-hover)] transition-colors text-xs text-[var(--admin-text-primary)] cursor-pointer group"
                    >
                      <div className="w-7 h-7 rounded-[8px] bg-[var(--admin-surface-2)] text-blue-400 border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                        <ShoppingCart size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text-primary)]">All Orders ({orders.length})</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] truncate">Review fulfillment list</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        router.push("/admin/products");
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left hover:bg-[var(--admin-surface-hover)] transition-colors text-xs text-[var(--admin-text-primary)] cursor-pointer group"
                    >
                      <div className="w-7 h-7 rounded-[8px] bg-[var(--admin-surface-2)] text-[var(--admin-success)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                        <Package size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text-primary)]">Manage Catalog ({products.length})</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] truncate">Inventory and pricing</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        router.push("/admin/returns");
                        setIsOpen(false);
                      }}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] text-left hover:bg-[var(--admin-surface-hover)] transition-colors text-xs text-[var(--admin-text-primary)] cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AdminIconBadge variant="section" icon={RotateCcw} />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--admin-text-primary)]">Pending Returns</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                            {pendingReturnsCount === 0
                              ? "No pending returns"
                              : pendingReturnsCount === 1
                              ? "1 item awaiting review"
                              : `${pendingReturnsCount} items awaiting review`}
                          </div>
                        </div>
                      </div>
                      {pendingReturnsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border border-transparent shrink-0 tabular-nums">
                          {pendingReturnsCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Popular Search Suggestions */}
                <div className="pt-2 border-t border-[var(--admin-border)]">
                  <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 mb-2">
                    Popular Searches
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {[
                      "Delivered",
                      "Processing",
                      "Boopesh",
                      "Royal Steel",
                      "Sneaker",
                      "Oversized",
                      "Watches",
                    ].map((chip) => (
                      <button
                        key={chip}
                        onClick={() => {
                          setSearchDraft(chip);
                          setSearchQuery(chip);
                          inputRef.current?.focus();
                        }}
                        className="px-2.5 py-1 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Search size={11} className="text-[var(--admin-text-muted)]" />
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : totalResults === 0 ? (
              /* Case B: Query entered but no matches */
              <div className="py-10 text-center px-4">
                <div className="w-12 h-12 rounded-[8px] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] flex items-center justify-center mx-auto mb-3 border border-[var(--admin-border)]">
                  <Search size={22} />
                </div>
                <div className="text-sm font-semibold text-[var(--admin-text-primary)] mb-1">
                  No matches found for &quot;{searchDraft}&quot;
                </div>
                <p className="text-xs text-[var(--admin-text-muted)] max-w-xs mx-auto mb-4">
                  Check the spelling or try searching by Order ID (e.g. VEY-2026), product name, customer name, or status.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {["Delivered", "Processing", "Boopesh", "Shoes", "Watches"].map((chip) => (
                    <button
                      key={chip}
                      onClick={() => {
                        setSearchDraft(chip);
                        setSearchQuery(chip);
                      }}
                      className="px-2.5 py-1 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Case C: Matches found */
              <div className="space-y-4 py-1">
                {/* Orders Section */}
                {visibleOrders.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <ShoppingCart size={12} className="text-[var(--admin-text-muted)]" /> Orders
                      </span>
                      <span>{matchingOrders.length}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {visibleOrders.map((order, idx) => {
                        const flatIndex = idx;
                        const isSelected = selectedIndex === flatIndex;

                        return (
                          <OrderResultRow
                            key={order.id}
                            order={order}
                            isSelected={isSelected}
                            onMouseMove={() => {
                              if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                            }}
                            onSelect={() => {
                              setIsOpen(false);
                              inputRef.current?.blur();
                              setSearchQuery(searchDraft);
                              onSelectOrder?.(order);
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Custom Sections Group */}
                {visibleSections.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Layers size={12} className="text-[var(--admin-text-muted)]" /> Custom Sections
                      </span>
                      <span>{matchingSections.length}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {visibleSections.map((sec, idx) => {
                        const flatIndex = visibleOrders.length + idx;
                        const isSelected = selectedIndex === flatIndex;

                        return (
                          <SectionResultRow
                            key={sec.id}
                            sec={sec}
                            isSelected={isSelected}
                            onMouseMove={() => {
                              if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                            }}
                            onSelect={() => {
                              router.push(`/admin/custom-sections`);
                              setIsOpen(false);
                              setSearchQuery(searchDraft);
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Products Section */}
                {visibleProducts.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Package size={12} className="text-[var(--admin-text-muted)]" /> Products
                      </span>
                      <span>{matchingProducts.length}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {visibleProducts.map((product, idx) => {
                        const flatIndex = visibleOrders.length + visibleSections.length + idx;
                        const isSelected = selectedIndex === flatIndex;

                        return (
                          <ProductResultRow
                            key={product.id}
                            product={product}
                            isSelected={isSelected}
                            onMouseMove={() => {
                              if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                            }}
                            onSelect={() => {
                              router.push(product.slug ? `/product/${product.slug}` : "/admin/products");
                              setIsOpen(false);
                              setSearchQuery(searchDraft);
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Customers Section */}
                {visibleCustomers.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <User size={12} className="text-[var(--admin-text-muted)]" /> Customers
                      </span>
                      <span>{matchingCustomers.length}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {visibleCustomers.map((cust, idx) => {
                        const flatIndex = visibleOrders.length + visibleSections.length + visibleProducts.length + idx;
                        const isSelected = selectedIndex === flatIndex;

                        return (
                          <CustomerResultRow
                            key={cust.name}
                            cust={cust}
                            isSelected={isSelected}
                            onMouseMove={() => {
                              if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                            }}
                            onSelect={() => {
                              setSearchDraft(cust.name);
                              setSearchQuery(cust.name);
                              setIsOpen(false);
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Palette Footer Bar with Keyboard Hints */}
          <div className="px-4 py-2 bg-[var(--admin-surface-2)] border-t border-[var(--admin-border)] flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] rounded-md text-[11px] text-[var(--admin-text-primary)] font-mono">↑↓</kbd> navigate
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] rounded-md text-[11px] text-[var(--admin-text-primary)] font-mono">↵</kbd> select
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] rounded-md text-[11px] text-[var(--admin-text-primary)] font-mono">esc</kbd> close
              </span>
            </div>
            {searchDraft.trim() && (
              <button
                onClick={() => {
                  setSearchDraft("");
                  setSearchQuery("");
                }}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ORDER MANAGEMENT & DEEP INSPECTION HELPERS ──────────────────────────────

function generateInvoiceHtml(order: OrderRecord): string {
  const customerName = order.shippingAddress?.name || "Valued Customer";
  const customerPhone = order.shippingAddress?.phone || "N/A";
  const address = order.shippingAddress?.address || "Address not provided";
  const pincode = order.shippingAddress?.pincode || "";
  const items = order.items && order.items.length > 0 ? order.items : [];
  const subtotal = order.subtotal || order.total;
  const discount = (order.couponDiscount || 0) + (order.bundleDiscount || 0);
  const shipping = order.shippingCost || 0;
  const grandTotal = order.total;

  const itemRows = items
    .map(
      (item, idx) => `
    <tr style="border-bottom: 1px solid #78716C;">
      <td style="padding: 12px 8px; font-size: 13px; color: #111; font-weight: 500;">
        ${idx + 1}. ${item.productName}
        <div style="font-size: 11px; color: #777; margin-top: 2px;">
          ${item.colorName ? `Color: ${item.colorName} • ` : ""}${item.selectedSize ? `Size: ${item.selectedSize}` : ""}
        </div>
      </td>
      <td style="padding: 12px 8px; font-size: 13px; color: #444; text-align: center;">${item.quantity}</td>
      <td style="padding: 12px 8px; font-size: 13px; color: #444; text-align: right;">₹${item.unitPrice.toLocaleString("en-IN")}</td>
      <td style="padding: 12px 8px; font-size: 13px; color: #111; font-weight: 600; text-align: right;">₹${(item.totalPrice || item.unitPrice * item.quantity).toLocaleString("en-IN")}</td>
    </tr>
  `
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${order.id} | VEYRO Atelier</title>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 32px;
      color: #171717;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
    }
    .invoice-card {
      max-width: 780px;
      margin: 0 auto;
      border: 1px solid #e5e5e5;
      border-radius: 16px;
      padding: 36px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 20px; margin-bottom: 24px;">
      <div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 2px;">VEYRO</h1>
        <p style="margin: 3px 0 0 0; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 1px;">Luxury Streetwear & Horology Atelier</p>
        <p style="margin: 2px 0 0 0; font-size: 11px; color: #888;">GSTIN: 33AAACV9821R1Z8 • Official Tax Invoice</p>
      </div>
      <div style="text-align: right;">
        <span class="badge" style="background: #fff8e7; color: #d97706; border: 1px solid #fde68a;">Official Invoice</span>
        <h2 style="margin: 8px 0 0 0; font-size: 16px; font-weight: 700; color: #111;">#${order.id}</h2>
        <p style="margin: 3px 0 0 0; font-size: 11px; color: #666;">Date: ${order.date}</p>
        <p style="margin: 1px 0 0 0; font-size: 11px; color: #666;">Status: <strong>${order.status}</strong></p>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 28px;">
      <div style="background: #fafafa; padding: 16px; border-radius: 12px; border: 1px solid #eee;">
        <h3 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #777; letter-spacing: 0.5px;">Billed & Shipped To:</h3>
        <p style="margin: 0; font-size: 14px; font-weight: 700; color: #111;">${customerName}</p>
        <p style="margin: 3px 0 0 0; font-size: 12px; color: #555;">${address}${pincode ? `, ${pincode}` : ""}</p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #555;">Phone: <strong>${customerPhone}</strong></p>
      </div>
      <div style="background: #fafafa; padding: 16px; border-radius: 12px; border: 1px solid #eee;">
        <h3 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #777; letter-spacing: 0.5px;">Payment & Shipment:</h3>
        <p style="margin: 0; font-size: 12px; color: #444;">Payment Mode: <strong style="text-transform: uppercase; color: #111;">${order.paymentMethod || "Prepaid"}</strong></p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #444;">Fulfillment Status: <strong style="color: #15803D;">${order.status}</strong></p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #444;">Est. Delivery: ${order.estimatedDelivery || "Standard 2-4 Business Days"}</p>
      </div>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <thead>
        <tr style="background: #111; color: #fff;">
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: left; border-top-left-radius: 8px; border-bottom-left-radius: 8px;">Product Description</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">Qty</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">Unit Price</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: right; border-top-right-radius: 8px; border-bottom-right-radius: 8px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows || `<tr><td colspan="4" style="padding: 16px; text-align: center; color: #888;">Items data</td></tr>`}
      </tbody>
    </table>

    <div style="display: flex; justify-content: flex-end; margin-bottom: 28px;">
      <div style="width: 260px;">
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #666; font-size: 12px;">
          <span>Items Subtotal:</span>
          <span>₹${subtotal.toLocaleString("en-IN")}</span>
        </div>
        ${
          discount > 0
            ? `<div style="display: flex; justify-content: space-between; padding: 4px 0; color: #15803D; font-size: 12px;">
                <span>Discounts ${order.couponCode ? `(${order.couponCode})` : ""}:</span>
                <span>-₹${discount.toLocaleString("en-IN")}</span>
              </div>`
            : ""
        }
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #666; font-size: 12px;">
          <span>Shipping / Handling:</span>
          <span>${shipping === 0 ? "FREE" : `₹${shipping}`}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; margin-top: 6px; border-top: 2px solid #111; font-size: 16px; font-weight: 800; color: #111;">
          <span>Total Paid:</span>
          <span>₹${grandTotal.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </div>

    <div style="border-top: 1px dashed #ddd; padding-top: 16px; display: flex; justify-content: space-between; align-items: center; color: #888; font-size: 11px;">
      <div>
        <p style="margin: 0;">Authorized Signature for <strong>VEYRO E-Commerce Pvt Ltd</strong></p>
        <p style="margin: 2px 0 0 0;">Customer Support: concierge@veyro.com • 1800-839-7600</p>
      </div>
      <div style="text-align: right;">
        <p style="margin: 0; font-family: monospace; letter-spacing: 2px; font-weight: 700; color: #333;">*${order.id}*</p>
        <p style="margin: 2px 0 0 0;">7-Day Easy Return Policy Valid</p>
      </div>
    </div>

    <div class="no-print" style="margin-top: 24px; text-align: center;">
      <button onclick="window.print()" style="padding: 10px 24px; background: #111; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
        Print Invoice Now
      </button>
    </div>
  </div>
</body>
</html>`;
}

function printOrDownloadOrderSlip(order: OrderRecord) {
  const html = generateInvoiceHtml(order);
  try {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        try {
          printWindow.print();
        } catch {
          // ignore print failure if popup blocked
        }
      }, 500);
      return;
    }
  } catch (err) {
    console.warn("Could not open print window", err);
  }

  // Fallback to downloading HTML file
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `INVOICE_${order.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadAllOrdersCSV(ordersToExport: OrderRecord[]) {
  const headers = [
    "Order ID",
    "Customer Name",
    "Phone",
    "Delivery Address",
    "Pincode",
    "Items Count",
    "Items Summary",
    "Subtotal (INR)",
    "Coupon Discount (INR)",
    "Shipping (INR)",
    "Total (INR)",
    "Payment Method",
    "Order Status",
    "Order Date",
    "Estimated Delivery",
  ];

  const rows = ordersToExport.map((o) => {
    const itemsSummary = (o.items || [])
      .map(
        (it) =>
          `${it.productName} (${it.colorName || "Default"}, ${it.selectedSize || "Standard"} x${it.quantity})`
      )
      .join(" | ");
    return [
      `"${o.id}"`,
      `"${(o.shippingAddress?.name || "Customer").replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.phone || ""}"`,
      `"${(o.shippingAddress?.address || "").replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.pincode || ""}"`,
      o.itemsCount || o.items?.length || 1,
      `"${itemsSummary.replace(/"/g, '""')}"`,
      o.subtotal || o.total,
      o.couponDiscount || 0,
      o.shippingCost || 0,
      o.total,
      `"${o.paymentMethod || "UPI"}"`,
      `"${o.status}"`,
      `"${o.date}"`,
      `"${o.estimatedDelivery || ""}"`,
    ].join(",");
  });

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Orders_Report_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ─── ORDER DEEP INSPECTION MODAL COMPONENT ───────────────────────────────────

interface OrderDeepInspectionModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  showToast: (msg: string, type?: "success" | "info") => void;
  isNested?: boolean;
}

function OrderDeepInspectionModal({
  order,
  onClose,
  onUpdateStatus,
  showToast,
  isNested = false,
}: OrderDeepInspectionModalProps) {
  const [currentOrder, setCurrentOrder] = useState<OrderRecord | null>(order);
  const [adminNote, setAdminNote] = useState<string>("");
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    setCurrentOrder(order);
    if (order) {
      const savedNote = localStorage.getItem(`veyro_order_note_${order.id}`) || "";
      setAdminNote(savedNote);
    }
  }, [order]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    if (order) {
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [order, onClose]);

  if (!order || !currentOrder) return null;

  const customerName = currentOrder.shippingAddress?.name || "Customer";
  const avatar = getCustomerAvatar(customerName);
  const cleanPhone = (currentOrder.shippingAddress?.phone || "").replace(/[^0-9]/g, "");
  const totalUnits = (currentOrder.items || []).reduce((acc, it) => acc + (it.quantity || 1), 0);

  const formatPaymentMethod = (pm?: string) => {
    if (!pm) return "Prepaid";
    const clean = pm.trim();
    if (clean.toLowerCase() === "upi") return "UPI";
    if (clean.toLowerCase() === "cod") return "Cash on Delivery";
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  };

  const handleStatusChange = (newStatus: OrderStatus) => {
    onUpdateStatus(currentOrder.id, newStatus);
    const newTimelineItem = {
      status: newStatus,
      timestamp: "Just now",
      description: `Status updated to ${newStatus} via Admin Panel`,
    };
    setCurrentOrder((prev) =>
      prev
        ? {
            ...prev,
            status: newStatus,
            timeline: [...(prev.timeline || []), newTimelineItem],
          }
        : prev
    );
    showToast(`Order #${currentOrder.id} status changed to ${newStatus}`, "success");
  };

  const handleSaveNote = () => {
    try {
      localStorage.setItem(`veyro_order_note_${currentOrder.id}`, adminNote);
      showToast(`Operational staff note saved for #${currentOrder.id}`, "success");
    } catch {
      showToast("Unable to save note to local storage", "info");
    }
  };

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(currentOrder.id);
    setIsCopied(true);
    showToast(`Copied ${currentOrder.id} to clipboard!`, "info");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const quickTags = [
    { label: "Address Verified", icon: CheckCircle2, text: "[Address Verified]" },
    { label: "Priority Packing", icon: PackageCheck, text: "[Priority Packing]" },
    { label: "VIP Customer", icon: Sparkles, text: "[VIP Customer]" },
    { label: "Phone Confirmed", icon: PhoneCall, text: "[Phone Confirmed]" },
    { label: "Return/Swap Req", icon: RefreshCw, text: "[Return/Swap Req]" },
  ];

  return (
    <motion.div
      key="order-inspection-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`fixed inset-0 z-[100010] flex items-center justify-center p-3 sm:p-5 overflow-hidden ${
        isNested ? "bg-transparent" : "admin-scrim"
      }`}
      onClick={onClose}
    >
      <motion.div
        key="order-inspection-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--admin-elevated)] rounded-[12px] max-w-4xl w-full h-[88vh] min-h-[580px] max-h-[880px] flex flex-col border border-[var(--admin-border-strong)] overflow-hidden shadow-[var(--admin-shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-5 bg-[var(--admin-surface)] text-[var(--admin-text-primary)] flex items-center justify-between border-b border-[var(--admin-border)] shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-[8px] bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] flex items-center justify-center border border-[var(--admin-border-strong)] shrink-0">
              <Eye size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-[var(--admin-text-muted)] font-semibold font-heading">
                  Order Deep Inspection
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-mono">
                  #{currentOrder.id}
                </span>
              </div>
              <h2 className="text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tracking-tight flex items-center gap-2">
                {customerName}&apos;s Order
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="admin-focus flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
              title="Return to Orders (Esc)"
            >
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <button
              onClick={handleCopyOrderId}
              className="admin-focus flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
              title="Copy Order ID"
            >
              {isCopied ? <Check size={13} className="text-[var(--admin-success)]" /> : <Copy size={13} />}
              <span>{isCopied ? "Copied" : "Copy ID"}</span>
            </button>

            <button
              onClick={() => printOrDownloadOrderSlip(currentOrder)}
              className="admin-focus flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
              title="Print official tax invoice slip"
            >
              <Printer size={13} />
              <span>Print Slip</span>
            </button>

            <button
              onClick={onClose}
              className="admin-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 4 Hero KPI Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-5 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)] shrink-0">
          <div className="bg-[var(--admin-surface)] p-3.5 rounded-[8px] border border-[var(--admin-border)]">
            <div className="flex items-center justify-between text-[var(--admin-text-muted)] mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Gross Total</span>
              <IndianRupee size={13} className="text-[var(--admin-text-primary)]/60" />
            </div>
            <div className="h-7 flex items-center text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
              ₹{currentOrder.total.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 tracking-wide font-medium">
              Payment: <strong className="text-[var(--admin-text-primary)] font-semibold">{formatPaymentMethod(currentOrder.paymentMethod)}</strong>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-3.5 rounded-[8px] border border-[var(--admin-border)]">
            <div className="flex items-center justify-between text-[var(--admin-text-muted)] mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Fulfillment</span>
              <Package size={13} className="text-[var(--admin-text-primary)]/60" />
            </div>
            <div className="h-7 flex items-center">
              <StatusPill status={currentOrder.status} />
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 tracking-wide font-medium">
              Est: <strong className="text-[var(--admin-text-primary)] font-semibold">{currentOrder.estimatedDelivery || "Standard"}</strong>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-3.5 rounded-[8px] border border-[var(--admin-border)]">
            <div className="flex items-center justify-between text-[var(--admin-text-muted)] mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Package Items</span>
              <Boxes size={13} className="text-[var(--admin-text-primary)]/60" />
            </div>
            <div className="h-7 flex items-center text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tracking-tight tabular-nums">
              {(() => {
                const count = currentOrder.itemsCount || currentOrder.items?.length || 1;
                return `${count} ${count === 1 ? "Product" : "Products"}`;
              })()}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 tracking-wide font-medium">
              Total <strong className="text-[var(--admin-text-primary)] font-semibold">{totalUnits}</strong> physical units
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-3.5 rounded-[8px] border border-[var(--admin-border)]">
            <div className="flex items-center justify-between text-[var(--admin-text-muted)] mb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider">Order Date</span>
              <Clock size={13} className="text-[var(--admin-text-primary)]/60" />
            </div>
            <div className="h-7 flex items-center text-xs sm:text-sm font-heading font-bold text-[var(--admin-text-primary)] tracking-tight truncate tabular-nums">
              {currentOrder.date}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 font-medium flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-[var(--admin-success)]" />
              <span>Verified order</span>
            </div>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto admin-scroll flex-1 min-h-0 p-5 sm:p-6 space-y-6 overscroll-contain bg-[var(--admin-surface-2)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column (7 cols): Items List + Financials + Staff Notes */}
            <div className="lg:col-span-7 space-y-5">
              {/* Ordered Items List */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <ShoppingCart size={15} className="text-[var(--admin-text-primary)]/60" />
                    <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                      Ordered Line Items ({currentOrder.items?.length || 0})
                    </h3>
                  </div>
                  <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                    Live Stock Allocation
                  </span>
                </div>

                <div className="space-y-3">
                  {currentOrder.items && currentOrder.items.length > 0 ? (
                    currentOrder.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3.5 p-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] transition-colors"
                      >
                        <div className="w-14 h-14 rounded-[8px] bg-[var(--admin-surface)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center p-1">
                          <Image
                            src={it.imageUrl || "/products/shoes/veyro-shoe-01-primary.webp"}
                            alt={it.productName}
                            width={56}
                            height={56}
                            className="w-full h-full object-cover rounded-[8px]"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs sm:text-sm font-heading font-bold text-[var(--admin-text-primary)] truncate">
                              {it.productName}
                            </h4>
                            <span className="text-xs font-heading font-bold text-[var(--admin-text-primary)] shrink-0 tabular-nums">
                              ₹{(it.totalPrice || it.unitPrice * it.quantity).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--admin-text-muted)] flex-wrap">
                            {it.colorName && (
                              <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] font-medium text-[var(--admin-text-primary)]">
                                {it.colorName}
                              </span>
                            )}
                            {it.selectedSize && (
                              <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] font-medium text-[var(--admin-text-primary)]">
                                Size: {it.selectedSize}
                              </span>
                            )}
                            <span className="text-[var(--admin-text-muted)]">
                              Qty: <strong className="text-[var(--admin-text-primary)]">{it.quantity}</strong> × ₹{it.unitPrice.toLocaleString("en-IN")}
                            </span>
                          </div>
                          {it.productSlug && (
                            <div className="mt-1">
                              <Link
                                href={`/product/${it.productSlug}`}
                                target="_blank"
                                className="text-[11px] text-[var(--admin-text-primary)]/60 hover:text-[var(--admin-text-primary)] font-semibold inline-flex items-center gap-1 transition-colors"
                              >
                                <span>Inspect product page</span>
                                <ExternalLink size={10} />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-[var(--admin-text-muted)]">
                      No item data available for this order.
                    </div>
                  )}
                </div>
              </div>

              {/* Financial Bill Breakdown */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--admin-border)]">
                  <CreditCard size={15} className="text-[var(--admin-text-primary)]/60" />
                  <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                    Financial Summary & Taxation
                  </h3>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                    <span>Items Subtotal</span>
                    <span className="font-heading font-semibold text-[var(--admin-text-primary)] tabular-nums">
                      ₹{(currentOrder.subtotal || currentOrder.total).toLocaleString("en-IN")}
                    </span>
                  </div>

                  {currentOrder.bundleDiscount > 0 && (
                    <div className="flex items-center justify-between text-[var(--admin-success)]">
                      <span>Bundle Savings</span>
                      <span className="font-heading font-semibold tabular-nums">-₹{currentOrder.bundleDiscount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  {currentOrder.couponDiscount > 0 && (
                    <div className="flex items-center justify-between text-[var(--admin-success)]">
                      <span>
                        Coupon Discount {currentOrder.couponCode ? `(${currentOrder.couponCode})` : ""}
                      </span>
                      <span className="font-heading font-semibold tabular-nums">-₹{currentOrder.couponDiscount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                    <span>Express Shipping & Handling</span>
                    <span className="font-semibold text-[var(--admin-success)]">
                      {currentOrder.shippingCost === 0 ? "FREE (Atelier Complimentary)" : `₹${currentOrder.shippingCost}`}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-sm font-heading font-bold text-[var(--admin-text-primary)]">
                    <span>Grand Total Paid</span>
                    <span className="text-base font-heading font-bold text-[var(--admin-text-primary)] tabular-nums">
                      ₹{currentOrder.total.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Operational Staff Internal Note Box */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-[var(--admin-text-primary)]/60" />
                    <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                      Internal Staff Notes
                    </h3>
                  </div>
                  <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">Private to Admin Staff</span>
                </div>

                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Record customer preferences, delivery instructions, packaging notes or escalation info..."
                  rows={3}
                  className="w-full text-xs p-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-black/30 resize-none transition-all"
                />

                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  {quickTags.map((tag) => {
                    const TagIcon = tag.icon;
                    return (
                      <button
                        key={tag.label}
                        type="button"
                        onClick={() => {
                          const noteWithTag = adminNote ? `${adminNote} • ${tag.text}` : tag.text;
                          setAdminNote(noteWithTag);
                        }}
                        className="admin-focus inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                      >
                        <TagIcon size={12} className="text-[var(--admin-text-primary)]/60 shrink-0" />
                        <span>{tag.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--admin-border)]">
                  <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                    Private operational note
                  </span>
                  <button
                    onClick={handleSaveNote}
                    className="admin-focus cursor-pointer rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-4 py-1.5 text-[13px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                  >
                    Save Operational Note
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Customer Info + Timeline + Quick Actions */}
            <div className="lg:col-span-5 space-y-5">
              {/* Customer Dossier Card */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--admin-border)]">
                  <User size={15} className="text-[var(--admin-text-primary)]/60" />
                  <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                    Customer Profile & Contact
                  </h3>
                </div>

                <div className="flex items-start gap-3 mb-4">
                  <div
                    className={`w-11 h-11 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center text-sm font-bold shrink-0`}
                  >
                    {avatar.initial}
                  </div>
                  <div>
                    <h4 className="text-sm font-heading font-bold text-[var(--admin-text-primary)]">{customerName}</h4>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      {currentOrder.shippingAddress?.phone || "No phone provided"}
                    </p>
                    <span className="inline-block mt-1 text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--admin-success-soft)] text-[var(--admin-success)] font-semibold border border-transparent">
                      Verified Buyer
                    </span>
                  </div>
                </div>

                {cleanPhone && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <a
                      href={`tel:${cleanPhone}`}
                      className="admin-focus flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3 py-2 text-[12px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                    >
                      <Phone size={13} className="text-[var(--admin-text-primary)]/60" />
                      <span>Call Client</span>
                    </a>
                    <a
                      href={`https://wa.me/91${cleanPhone.replace(/^91/, "")}?text=${encodeURIComponent(
                        `Hi ${customerName}, regarding your VEYRO order #${currentOrder.id}...`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-focus flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-transparent bg-[var(--admin-success-soft)] px-3 py-2 text-[12px] font-medium text-[var(--admin-success)] transition-colors hover:opacity-90"
                    >
                      <MessageSquare size={13} className="text-[var(--admin-success)]" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                )}

                <div className="p-3.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[var(--admin-text-primary)] mb-1">
                    <MapPin size={13} className="text-[var(--admin-text-primary)]/60" />
                    <span>Shipping Destination</span>
                  </div>
                  <p className="text-[var(--admin-text-muted)] leading-relaxed font-medium">
                    {currentOrder.shippingAddress?.address || "Address not provided"}
                  </p>
                  {currentOrder.shippingAddress?.pincode && (
                    <p className="text-[var(--admin-text-muted)] text-[11px]">
                      PIN / Postal Code: <strong className="text-[var(--admin-text-primary)] font-mono">{currentOrder.shippingAddress.pincode}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Chronological Tracking Audit Timeline with Milestone Stepper */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <Truck size={15} className="text-[var(--admin-text-primary)]/60" />
                    <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                      Fulfillment Journey
                    </h3>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] font-mono">
                    {currentOrder.status}
                  </span>
                </div>

                {/* Horizontal Milestone Stepper */}
                {currentOrder.status === "Cancelled" ? (
                  <div className="p-3 rounded-[12px] bg-[var(--admin-danger-soft)] border border-transparent flex items-center justify-between text-xs text-[var(--admin-danger)] mb-3.5">
                    <div className="flex items-center gap-2 font-semibold">
                      <XCircle size={15} />
                      <span>Order Cancelled</span>
                    </div>
                    <span className="text-[11px] text-[var(--admin-text-faint)]">Fulfillment Terminated</span>
                  </div>
                ) : (
                  <div className="mb-4 pb-3.5 border-b border-[var(--admin-border)]">
                    {(() => {
                      const statusLower = currentOrder.status.toLowerCase();
                      let activeIdx = 0;
                      if (statusLower.includes("deliver") || statusLower.includes("return")) activeIdx = 3;
                      else if (statusLower.includes("ship") || statusLower.includes("out for")) activeIdx = 2;
                      else if (statusLower.includes("process") || statusLower.includes("pack")) activeIdx = 1;
                      else activeIdx = 0;

                      return (
                        <div className="grid grid-cols-4 gap-1 relative items-start">
                          {/* Continuous Background Track */}
                          <div className="absolute top-[10px] left-[12.5%] right-[12.5%] h-0.5 bg-[var(--admin-surface-hover)]" />
                          {/* Continuous Active Progress Track */}
                          <div
                            className="absolute top-[10px] left-[12.5%] h-0.5 bg-emerald-500/60 transition-all duration-300"
                            style={{
                              width: `${(Math.min(activeIdx, 3) / 3) * 75}%`,
                            }}
                          />

                          {(["Confirmed", "Processing", "Shipped", "Delivered"] as const).map((stage, sIdx) => {
                            const isCompleted = sIdx < activeIdx;
                            const isCurrent = sIdx === activeIdx;

                            return (
                              <div key={stage} className="flex flex-col items-center text-center relative z-10">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                                    isCompleted
                                      ? "bg-emerald-500/20 text-[var(--admin-success)] border border-emerald-500/40"
                                      : isCurrent
                                      ? "bg-white text-black ring-4 ring-black/15 "
                                      : "bg-[var(--admin-surface)] text-[var(--admin-text-primary)]/30 border border-[var(--admin-border-strong)]"
                                  }`}
                                >
                                  {isCompleted ? <Check size={10} strokeWidth={3} /> : sIdx + 1}
                                </div>
                                <span
                                  className={`text-[11px] mt-1.5 font-medium tracking-tight ${
                                    isCurrent
                                      ? "text-[var(--admin-text-primary)] font-bold"
                                      : isCompleted
                                      ? "text-[var(--admin-text-muted)]"
                                      : "text-[var(--admin-text-primary)]/30"
                                  }`}
                                >
                                  {stage}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Audit Log Header */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--admin-text-muted)]">
                    Audit Log History
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-primary)]/40 font-mono">
                    {currentOrder.timeline?.length || 0} events
                  </span>
                </div>

                {/* Audit Log Timeline (Contained with Scrollbar) */}
                <div className="max-h-48 overflow-y-auto admin-scroll space-y-2.5 pr-1 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--admin-surface-hover)]">
                  {currentOrder.timeline && currentOrder.timeline.length > 0 ? (
                    currentOrder.timeline.map((item, idx) => {
                      const stLower = item.status.toLowerCase();
                      const isCancel = stLower.includes("cancel");
                      const isDeliv = stLower.includes("deliver");
                      const isShip = stLower.includes("ship") || stLower.includes("out for");
                      const isProc = stLower.includes("process") || stLower.includes("pack");

                      let nodeColor = "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] border-[var(--admin-border-strong)]";
                      let IconComp = Clock;
                      if (isCancel) {
                        nodeColor = "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border-transparent";
                        IconComp = X;
                      } else if (isDeliv) {
                        nodeColor = "bg-emerald-500/15 text-[var(--admin-success)] border-emerald-500/30";
                        IconComp = Check;
                      } else if (isShip) {
                        nodeColor = "bg-sky-500/15 text-[var(--admin-info)] border-sky-500/30";
                        IconComp = Truck;
                      } else if (isProc) {
                        nodeColor = "bg-amber-500/15 text-[var(--admin-warning)] border-amber-500/30";
                        IconComp = Package;
                      }

                      return (
                        <div key={idx} className="flex items-start gap-3 relative z-10">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ring-4 ring-[var(--admin-surface)] border ${nodeColor}`}
                          >
                            <IconComp size={11} strokeWidth={isCancel || isDeliv ? 2.5 : 2} />
                          </div>
                          <div className="flex-1 text-xs min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`font-heading font-bold truncate ${
                                  isCancel ? "text-[var(--admin-danger)]" : "text-[var(--admin-text-primary)]"
                                }`}
                              >
                                {item.status}
                              </span>
                              <span className="text-[11px] text-[var(--admin-text-muted)] shrink-0 font-mono">
                                {item.timestamp}
                              </span>
                            </div>
                            <p className="text-[var(--admin-text-muted)] text-[11px] mt-0.5 leading-snug">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex items-start gap-3 relative z-10">
                      <div className="w-6 h-6 rounded-full bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] flex items-center justify-center shrink-0 ring-4 ring-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                        <Clock size={11} />
                      </div>
                      <div className="flex-1 text-xs">
                        <span className="font-heading font-bold text-[var(--admin-text-primary)]">{currentOrder.status}</span>
                        <p className="text-[var(--admin-text-muted)] text-[11px] mt-0.5">Order placed on {currentOrder.date}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Fast Quick Status Actions Bar */}
              <div className="bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border)] p-4.5">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <RotateCw size={15} className="text-[var(--admin-text-primary)]/60" />
                    <h3 className="text-xs font-heading font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                      Quick Status Actions
                    </h3>
                  </div>
                  <span className="text-[11px] text-[var(--admin-text-muted)] font-medium font-mono">
                    State Transitions
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      status: "Processing" as OrderStatus,
                      label: "Mark Processing",
                      activeLabel: "Processing (Active)",
                      icon: Package,
                      hoverBorder: "hover:border-amber-500/30",
                      hoverBg: "hover:bg-amber-500/10",
                      hoverText: "hover:text-[var(--admin-warning)]",
                      iconColor: "text-[var(--admin-warning)]/80",
                    },
                    {
                      status: "Shipped" as OrderStatus,
                      label: "Mark Shipped",
                      activeLabel: "Shipped (Active)",
                      icon: Truck,
                      hoverBorder: "hover:border-sky-500/30",
                      hoverBg: "hover:bg-sky-500/10",
                      hoverText: "hover:text-[var(--admin-info)]",
                      iconColor: "text-[var(--admin-info)]/80",
                    },
                    {
                      status: "Delivered" as OrderStatus,
                      label: "Mark Delivered",
                      activeLabel: "Delivered (Active)",
                      icon: CheckCircle2,
                      hoverBorder: "hover:border-emerald-500/30",
                      hoverBg: "hover:bg-[var(--admin-success-soft)]",
                      hoverText: "hover:text-[var(--admin-success)]",
                      iconColor: "text-[var(--admin-success)]/80",
                    },
                    {
                      status: "Cancelled" as OrderStatus,
                      label: "Cancel Order",
                      activeLabel: "Cancelled (Active)",
                      icon: XCircle,
                      hoverBorder: "hover:border-transparent",
                      hoverBg: "hover:bg-[var(--admin-danger-soft)]",
                      hoverText: "hover:text-[var(--admin-danger)]",
                      iconColor: "text-[var(--admin-danger)]/80",
                    },
                  ].map((action) => {
                    const isCurrent = currentOrder.status === action.status;
                    const ActionIcon = action.icon;
                    return (
                      <button
                        key={action.status}
                        onClick={() => handleStatusChange(action.status)}
                        disabled={isCurrent}
                        className={`h-9.5 px-3 rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                          isCurrent
                            ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]/40 border border-[var(--admin-border)] cursor-not-allowed"
                            : `bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-[var(--admin-text-primary)] ${action.hoverBorder} ${action.hoverBg} ${action.hoverText} cursor-pointer`
                        }`}
                      >
                        <ActionIcon
                          size={13}
                          className={isCurrent ? "text-[var(--admin-text-primary)]/30" : action.iconColor}
                        />
                        <span className="truncate">
                          {isCurrent ? action.activeLabel : action.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)] shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--admin-success)]" />
            <span>Real-time Order State Synchronization Active</span>
          </div>
          <button
            onClick={onClose}
            className="admin-focus cursor-pointer rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-5 py-2 text-[13px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
          >
            Close Window
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── ALL ORDERS MANAGER MODAL COMPONENT ───────────────────────────────────────

interface AllOrdersManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onSelectOrder: (order: OrderRecord) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  showToast: (msg: string, type?: "success" | "info") => void;
  isInspecting?: boolean;
}

function AllOrdersManagerModal({
  isOpen,
  onClose,
  orders,
  onSelectOrder,
  onUpdateStatus,
  showToast,
  isInspecting = false,
}: AllOrdersManagerModalProps) {
  const [modalSearch, setModalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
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

  const counts = useMemo(() => {
    return {
      all: orders.length,
      delivered: orders.filter((o) => {
        const isRet = o.status === "Returned" || o.status === "Return Requested" || o.returnRequest?.status === "approved" || o.returnRequest?.status === "pending";
        return o.status === "Delivered" && !isRet;
      }).length,
      processing: orders.filter((o) => o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed").length,
      shipped: orders.filter((o) => o.status === "Shipped" || o.status === "Out for Delivery").length,
      cancelled: orders.filter((o) => o.status === "Cancelled").length,
      returned: orders.filter((o) => o.status === "Returned" || o.status === "Return Requested" || o.returnRequest?.status === "approved" || o.returnRequest?.status === "pending").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = [...orders];

    if (statusFilter !== "All") {
      list = list.filter((o) => {
        const isRet = o.status === "Returned" || o.status === "Return Requested" || o.returnRequest?.status === "approved" || o.returnRequest?.status === "pending";
        if (statusFilter === "Delivered") return o.status === "Delivered" && !isRet;
        if (statusFilter === "Processing") return o.status === "Processing" || o.status === "Confirmed" || o.status === "Packed";
        if (statusFilter === "Shipped") return o.status === "Shipped" || o.status === "Out for Delivery";
        if (statusFilter === "Cancelled") return o.status === "Cancelled";
        if (statusFilter === "Returned") return isRet;
        return true;
      });
    }

    if (modalSearch.trim()) {
      list = searchOrders(list, modalSearch);
    }

    if (sortBy === "highest") {
      list.sort((a, b) => b.total - a.total);
    } else if (sortBy === "lowest") {
      list.sort((a, b) => a.total - b.total);
    } else if (sortBy === "oldest") {
      list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }

    return list;
  }, [orders, statusFilter, modalSearch, sortBy]);

  const totalGrossRevenue = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + o.total, 0);
  }, [filteredOrders]);

  return (
    <motion.div
      key="all-orders-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      style={{ pointerEvents: isInspecting ? "none" : "auto" }}
      className="fixed inset-0 z-[100000] admin-scrim flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      onClick={onClose}
    >
      <motion.div
        key="all-orders-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{
          opacity: isInspecting ? 0 : 1,
          scale: isInspecting ? 0.94 : 1,
          y: isInspecting ? -10 : 0,
        }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--admin-elevated)] rounded-[12px] max-w-6xl xl:max-w-7xl w-full h-[88vh] min-h-[580px] max-h-[880px] flex flex-col border border-[var(--admin-border-strong)] overflow-hidden shadow-[var(--admin-shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <AdminIconBadge variant="section" icon={ShoppingCart} />
            <div>
              <h2 className="text-[20px] sm:text-2xl font-heading font-bold text-[var(--admin-text-primary)] leading-tight tracking-tight">
                All Orders &amp; Shipments Management
              </h2>
              <p className="text-xs sm:text-[13px] text-[var(--admin-text-muted)] mt-1">
                Real-time fulfillment pipeline, customer tracking, and dispatch operations ({orders.length} total orders)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadAllOrdersCSV(filteredOrders);
                showToast(`Exported ${filteredOrders.length} orders to CSV`, "success");
              }}
              className="flex items-center gap-2 h-9 px-4 rounded-[12px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={15} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-[12px] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] flex items-center justify-center transition-colors cursor-pointer outline-none"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* Search */}
          <div className="relative flex-1 min-w-[240px] lg:min-w-[300px] max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              placeholder="Search Order ID, customer, product..."
              className="w-full h-10 pl-10 pr-8 bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border-strong)] text-xs sm:text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-primary)] transition-colors"
            />
            {modalSearch && (
              <button
                type="button"
                onClick={() => setModalSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: "All", label: "All", count: counts.all },
              { id: "Delivered", label: "Delivered", count: counts.delivered },
              { id: "Processing", label: "Processing", count: counts.processing },
              { id: "Shipped", label: "Shipped", count: counts.shipped },
              { id: "Cancelled", label: "Cancelled", count: counts.cancelled },
              { id: "Returned", label: "Returned", count: counts.returned },
            ].map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`h-9 px-3.5 rounded-[8px] text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 ${
                    isActive
                      ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)] "
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-[6px] font-mono ${
                      isActive ? "bg-black/20 text-[var(--admin-text-primary)] font-bold" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <AdminSelect
              value={sortBy}
              onValueChange={(val) => setSortBy(val as "newest" | "oldest" | "highest" | "lowest")}
              options={RECENT_ORDERS_SORT_OPTIONS}
              className="w-52"
              triggerClassName="h-10 text-xs sm:text-[13px] font-medium rounded-[12px]"
              aria-label="Sort orders"
            />
          </div>
        </div>

        {/* Orders Table Container */}
        <div className="overflow-y-auto admin-scroll flex-1 min-h-0 overscroll-contain bg-[var(--admin-surface-2)]">
          <table className="w-full text-left text-xs sm:text-[13px] [border-collapse:separate] [border-spacing:0]" style={{ borderCollapse: "separate", borderSpacing: 0 }} role="table">
            <thead className="text-[var(--admin-text-muted)] font-bold text-[11px] sm:text-xs uppercase tracking-wider select-none">
              <tr>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-38 text-center">Order ID</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-56 min-w-[200px] text-left">Customer</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 min-w-[280px] text-left">Products</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-32 text-right">Total</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-32 text-center">Status</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-44 text-center">Date</th>
                <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-28 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 px-6 text-center text-sm text-[var(--admin-text-muted)]">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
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
                      onClick={() => onSelectOrder(order)}
                      className="hover:bg-[var(--admin-surface-hover)] cursor-pointer transition-colors group border-b border-[var(--admin-border)]"
                      title="Click to deep inspect order"
                    >
                      {/* ID */}
                      <td className="px-4 py-4.5 whitespace-nowrap text-center text-[13px] sm:text-sm font-mono font-bold text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors select-all">
                        {order.id}
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-4.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center text-xs font-bold shrink-0 border border-transparent`}
                          >
                            {avatar.initial}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[14px] sm:text-[14px] font-semibold text-[var(--admin-text-primary)] block truncate leading-snug">
                              {customerName}
                            </span>
                            <span className="text-[12px] text-[var(--admin-text-muted)] font-mono mt-0.5 block select-all">
                              {order.shippingAddress?.phone || "Prepaid"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Products */}
                      <td className="px-4 py-4.5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-[8px] bg-[var(--admin-surface)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center p-0.5 group-hover:border-[var(--admin-border-strong)] transition-colors">
                            <Image
                              src={thumbUrl}
                              alt={primaryProductName}
                              width={44}
                              height={44}
                              className="w-full h-full object-cover rounded-[8px]"
                            />
                          </div>
                          <div className="min-w-0 max-w-[240px] sm:max-w-[280px] xl:max-w-[340px]">
                            <div className="text-[14px] sm:text-[14px] font-semibold text-[var(--admin-text-primary)] truncate leading-snug group-hover:text-[var(--admin-text-primary)] transition-colors">
                              {primaryProductName}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              {variantSummary ? (
                                <span className="text-[12px] text-[var(--admin-text-muted)] truncate">
                                  {variantSummary}
                                </span>
                              ) : (
                                <span className="text-[12px] text-[var(--admin-text-muted)]">
                                  Standard Order
                                </span>
                              )}
                              {otherCount > 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] text-[11px] font-semibold bg-black/[0.08] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] shrink-0">
                                  +{otherCount} more
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Total */}
                      <td className="px-3 py-4.5 whitespace-nowrap text-right">
                        <span className="text-[14px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums">
                          ₹{order.total.toLocaleString("en-IN")}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-3 py-4.5 whitespace-nowrap text-center">
                        <StatusPill status={order.status} />
                      </td>

                      {/* Date */}
                      <td className="px-4 py-4.5 whitespace-nowrap text-center text-[13px] text-[var(--admin-text-muted)] tabular-nums">
                        {order.date}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-4.5 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectOrder(order);
                          }}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] text-xs font-semibold border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] transition-all cursor-pointer mx-auto"
                        >
                          <span>Inspect</span>
                          <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5 text-[var(--admin-text-faint)] group-hover:text-[var(--admin-text-primary)]" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer KPI Summary Bar */}
        <div className="p-4 sm:p-5 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-6 sm:gap-8">
            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Filtered Orders</div>
              <div className="text-[16px] sm:text-[20px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                {filteredOrders.length} <span className="text-xs font-normal text-[var(--admin-text-muted)] font-sans">orders</span>
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Gross Value</div>
              <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                ₹{totalGrossRevenue.toLocaleString("en-IN")}
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Delivered Rate</div>
              <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-success)] tabular-nums mt-0.5">
                {orders.length > 0 ? Math.round((counts.delivered / orders.length) * 100) : 0}%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadAllOrdersCSV(filteredOrders);
                showToast(`Exported ${filteredOrders.length} orders to CSV`, "success");
              }}
              className="h-10 px-4 rounded-[12px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center gap-2"
            >
              <Download size={14} />
              <span>Export All ({filteredOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-[12px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-[var(--admin-on-primary)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer  shadow-[var(--admin-primary)]/20"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── ADMIN NOTIFICATION ITEM MODEL ──────────────────────────────────────────

interface AdminNotificationItem {
  id: string;
  type: "return_request" | "order_delivered" | "low_stock" | "new_order";
  icon?: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  isRead: boolean;
  link?: string;
  isReturnAction?: boolean;
}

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

  // Centralized body scroll lock for admin modals
  const isAnyAdminModalOpen = Boolean(
    isReturnModalOpen ||
    isAllProductsModalOpen ||
    selectedTopProduct ||
    isAllOrdersModalOpen ||
    selectedOrderForModal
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
    label: "All Time (Till Date)",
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

  // Switch to Till Date (All Time Cumulative)
  const handleSelectTillDate = () => {
    setDateFilter({
      type: "all",
      label: "All Time (Till Date)",
      startDate: "2026-01-01",
      endDate: todayIso,
    });
    triggerToast("Switched to All Time (Till Date) cumulative scope", "info");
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
    <div className="space-y-6 pb-16 font-sans text-[var(--admin-text-primary)]">
      {/* ── TOP BAR: SEARCH, DATE RANGE, NOTIFICATIONS, PROFILE ──────────────── */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input with / shortcut and instant live results palette */}
        <AdminGlobalSearchBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          orders={orders}
          products={unifiedProducts}
          sections={sections}
          onSelectOrder={(order) => {
            setSelectedOrderForModal(order);
          }}
          pendingReturnsCount={pendingReturnsCount}
        />

        {/* Right header controls */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {/* Comprehensive Date Range & Day-Wise Picker */}
          <AdminDateRangePicker
            currentFilter={dateFilter}
            onSelectFilter={(newFilter) => {
              setDateFilter(newFilter);
              triggerToast(`Applied period: ${newFilter.label}`, "info");
            }}
            orders={orders}
          />

          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="admin-focus relative cursor-pointer rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2.5 text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
              aria-label="View notifications"
            >
              <Bell size={16} />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[var(--admin-danger)] text-[var(--admin-on-primary)] rounded-full text-[11px] font-bold flex items-center justify-center ring-2 ring-[var(--admin-canvas)] animate-in zoom-in-50">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div
                className="admin-popover absolute right-0 top-full z-40 mt-2 w-80 p-3 text-[13px] text-[var(--admin-text-primary)] sm:w-96"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--admin-text-primary)] text-sm font-heading">Notifications</span>
                    {unreadNotifCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border border-transparent">
                        {unreadNotifCount} new
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--admin-success-soft)] text-[var(--admin-success)] border border-transparent">
                        All read
                      </span>
                    )}
                  </div>
                  {unreadNotifCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-[var(--admin-primary)] hover:underline font-semibold cursor-pointer"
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
                    className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      notifFilter === "all"
                        ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    }`}
                  >
                    All ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter("unread")}
                    className={`flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      notifFilter === "unread"
                        ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    }`}
                  >
                    <span>Unread</span>
                    {unreadNotifCount > 0 && (
                      <span className={`px-1 py-0.2 rounded-full text-[11px] font-bold ${
                        notifFilter === "unread" ? "bg-[var(--admin-warning)] text-[var(--admin-on-primary)]" : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]"
                      }`}>
                        {unreadNotifCount}
                      </span>
                    )}
                  </button>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllNotifs}
                      className="ml-auto text-[11px] text-[var(--admin-text-muted)] hover:text-[var(--admin-danger)] font-medium cursor-pointer transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Notification List */}
                <div className="space-y-2 max-h-[320px] overflow-y-auto admin-scroll pr-1">
                  {filteredNotifications.length === 0 ? (
                    <div className="py-8 text-center">
                      <div className="w-10 h-10 rounded-full bg-[var(--admin-success-soft)] text-[var(--admin-success)] flex items-center justify-center mx-auto mb-2 text-base border border-transparent">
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
                        onClick={() => handleNotifClick(n)}
                        className={`group relative p-2.5 rounded-[12px] border flex items-start gap-2.5 cursor-pointer transition-all ${
                          n.isRead
                            ? "bg-[var(--admin-surface-2)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                            : "bg-[var(--admin-surface-2)] border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]"
                        }`}
                      >
                        <NotificationIconBadge type={n.type} />

                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-1.5">
                            <p className={`font-semibold truncate leading-snug ${
                              n.isRead
                                ? "text-[var(--admin-text-muted)]"
                                : "text-[var(--admin-text-primary)] font-bold"
                            }`}>
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-warning)] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] mt-0.5 leading-tight truncate text-[var(--admin-text-muted)]">
                            {n.subtitle}
                          </p>
                          <span className="text-[11px] text-[var(--admin-text-muted)] mt-1 block">
                            {n.timeAgo}
                          </span>
                        </div>

                        {/* Quick Action & Dismiss */}
                        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleRead(n.id);
                            }}
                            title={n.isRead ? "Mark as unread" : "Mark as read"}
                            className="p-1 hover:bg-[var(--admin-surface-hover)] rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                          >
                            <span className="text-[11px] block font-mono">
                              {n.isRead ? "○" : "●"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDismissNotif(n.id);
                            }}
                            title="Dismiss notification"
                            className="p-1 hover:bg-[var(--admin-danger-soft)] rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-danger)] cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Popover Footer */}
                <div className="pt-2 mt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-[11px]">
                  <Link
                    href="/admin/orders"
                    onClick={() => setIsNotifOpen(false)}
                    className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-semibold flex items-center gap-1 hover:underline"
                  >
                    <span>View all orders</span>
                    <ChevronRight size={12} />
                  </Link>
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    VEYRO Admin
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 pl-1.5 cursor-pointer">
            <div className="w-9 h-9 rounded-full bg-[var(--admin-elevated)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] flex items-center justify-center font-bold text-sm tracking-wide shrink-0">
              S
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-[var(--admin-text-primary)] leading-tight font-heading">
                Santhosh S
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-medium leading-tight">
                Admin
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── GREETING & PAGE HEADER (TARGET UI DESIGN) ────────────────────── */}
      <AdminHeader
        adminName="Santhosh"
        subtitle="Sales, orders, and inventory at a glance."
        currentFilter={dateFilter}
        onSelectFilter={(newFilter) => {
          setDateFilter(newFilter);
          triggerToast(`Applied period: ${newFilter.label}`, "info");
        }}
        orders={orders}
        showDateFilter={false}
        rightAction={
          <Link
            href="/admin/products/add"
            className="admin-focus inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[var(--admin-primary)] px-4 py-2 text-[13px] font-medium text-[var(--admin-on-primary)] transition-colors hover:bg-[var(--admin-primary-hover)]"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>Add Product</span>
          </Link>
        }
      />

      {/* ── ATELIER MONOLITHIC KPI STRIP (Swiss-grid, 0% Pastel AI Slop) ── */}
      <div className="w-full rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] overflow-hidden shadow-none mb-6">
        <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:grid-cols-4 sm:divide-x divide-[var(--admin-border)]">
          {/* 01: Net Revenue */}
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium uppercase tracking-[0.05em] text-[var(--admin-text-muted)]">
                Net Revenue
              </span>
              <span className="text-[10px] font-mono text-[var(--admin-text-faint)]">[INR/LOC]</span>
            </div>
            <div className="my-3 text-[28px] font-heading font-semibold tracking-[-0.02em] text-[var(--admin-text-primary)] tabular-nums leading-none">
              <CountUp value={stats.totalRev} prefix="₹" />
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              {dateFilter.type === "day" ? `for ${dateFilter.label}` : dateFilter.type === "all" ? "store inception to date" : "in this period"}
            </div>
          </div>

          {/* 02: Total Orders */}
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium uppercase tracking-[0.05em] text-[var(--admin-text-muted)]">
                Order Volume
              </span>
              <span className="text-[10px] font-mono text-[var(--admin-text-faint)]">[FULFILLED]</span>
            </div>
            <div className="my-3 text-[28px] font-heading font-semibold tracking-[-0.02em] text-[var(--admin-text-primary)] tabular-nums leading-none">
              <CountUp value={stats.totalOrd} />
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              {dateFilter.type === "day" ? `orders on ${dateFilter.label}` : dateFilter.type === "all" ? "lifetime purchases" : "in this period"}
            </div>
          </div>

          {/* 03: Active SKUs */}
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium uppercase tracking-[0.05em] text-[var(--admin-text-muted)]">
                Active Catalog
              </span>
              <span className="text-[10px] font-mono text-[var(--admin-text-faint)]">[240GSM]</span>
            </div>
            <div className="my-3 text-[28px] font-heading font-semibold tracking-[-0.02em] text-[var(--admin-text-primary)] tabular-nums leading-none">
              <CountUp value={stats.totalProd} />
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              active archive SKUs
            </div>
          </div>

          {/* 04: Avg Basket Value */}
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium uppercase tracking-[0.05em] text-[var(--admin-text-muted)]">
                Average Basket
              </span>
              <span className="text-[10px] font-mono text-[var(--admin-text-faint)]">[AOV]</span>
            </div>
            <div className="my-3 text-[28px] font-heading font-semibold tracking-[-0.02em] text-[var(--admin-text-primary)] tabular-nums leading-none">
              <CountUp value={stats.aov} prefix="₹" />
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              {dateFilter.type === "day" ? `basket avg on ${dateFilter.label}` : dateFilter.type === "all" ? "lifetime basket avg" : "in this period"}
            </div>
          </div>
        </div>
      </div>

      {/* ── ATELIER TEXTILE & PRODUCTION BATCH MONITOR ── */}
      <div className="mb-6 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-2.5">
            <div className="h-2 w-2 rounded-full bg-[var(--admin-accent)] ring-4 ring-[var(--admin-accent-soft)]" />
            <span className="text-[12px] font-mono uppercase tracking-[0.08em] text-[var(--admin-text-primary)] font-semibold">
              Tirupur Mill Archive Batch Tracker
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--admin-text-muted)]">
            <span>SPEC: 240+ GSM COMBED COTTON</span>
            <span className="text-[var(--admin-border-strong)]">|</span>
            <span>MILL QC: 98.4% PASS</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-[12px]">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--admin-text-muted)] uppercase">Active Loom Batch</span>
            <span className="font-medium text-[var(--admin-text-primary)]">BATCH-TYR-2026-08 (Oversized Boxy Silhouette)</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--admin-text-muted)] uppercase">Knit Density & Weight</span>
            <span className="font-medium text-[var(--admin-text-primary)]">240 GSM Single Jersey Combed Cotton</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--admin-text-muted)] uppercase">Direct-to-Consumer Efficiency</span>
            <span className="font-medium text-[var(--admin-text-primary)]">Zero Middlemen Markup (Direct Atelier)</span>
          </div>
        </div>
      </div>

      {/* ── MIDDLE ROW: STORE PERFORMANCE (REVENUE + FULFILMENT) ───────────── */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left: Revenue pulse (7 cols) */}
        <div className="admin-card flex h-full flex-col p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <AdminIconBadge variant="section" icon={BarChart3} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--admin-text-faint)]">
                  Sales
                </span>
              </div>
              <h2 className="mt-1.5 text-[17px] font-semibold leading-tight tracking-[-0.01em] text-[var(--admin-text-primary)]">
                Revenue pulse
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Net sales and order volume over time
              </p>
            </div>
            <RevenueChartMenu
              period={chartPeriod}
              data={chartData}
              metricMode={revenueMetricMode}
              setMetricMode={setRevenueMetricMode}
              showGridlines={showChartGridlines}
              setShowGridlines={setShowChartGridlines}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {/* Metric mode toggle: Revenue vs Orders */}
            <div
              className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-[3px] text-[12px]"
              role="group"
              aria-label="Revenue metric"
            >
              <button
                type="button"
                onClick={() => setRevenueMetricMode("revenue")}
                className={`cursor-pointer rounded-[7px] px-3 py-1.5 transition-colors ${
                  revenueMetricMode === "revenue"
                    ? "bg-[var(--admin-surface)] font-semibold text-[var(--admin-text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
                    : "font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                }`}
                aria-pressed={revenueMetricMode === "revenue"}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setRevenueMetricMode("orders")}
                className={`cursor-pointer rounded-[7px] px-3 py-1.5 transition-colors ${
                  revenueMetricMode === "orders"
                    ? "bg-[var(--admin-surface)] font-semibold text-[var(--admin-text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
                    : "font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                }`}
                aria-pressed={revenueMetricMode === "orders"}
              >
                Orders
              </button>
            </div>

            {/* Period selector */}
            <div
              className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-[3px] text-[12px]"
              role="group"
              aria-label="Chart period"
            >
              {(["7d", "30d", "90d"] as const).map((p) => {
                const label = p === "7d" ? "7D" : p === "30d" ? "30D" : "90D";
                const ariaLabel = p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : "90 Days";
                const isActive = chartPeriod === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setChartPeriod(p)}
                    aria-label={ariaLabel}
                    aria-pressed={isActive}
                    className={`cursor-pointer rounded-[7px] px-2.5 py-1.5 transition-colors ${
                      isActive
                        ? "bg-[var(--admin-surface)] font-semibold text-[var(--admin-text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
                        : "font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[36px] font-heading font-semibold leading-none tracking-[-0.03em] tabular-nums text-[var(--admin-text-primary)] sm:text-[40px]">
                <CountUp value={activeChartMetric.value} prefix={activeChartMetric.prefix} />
              </span>
              {activeChartMetric.growthPct && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    activeChartMetric.positive
                      ? "bg-[var(--admin-success-soft)] text-[var(--admin-success)]"
                      : "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)]"
                  }`}
                  title="Second half of this period vs the first half"
                >
                  {activeChartMetric.positive ? <TrendingUp size={11} /> : <ArrowDownRight size={11} />}
                  {activeChartMetric.growthPct}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-[var(--admin-text-muted)]">
              {revenueMetricMode === "revenue" ? "Net revenue" : "Orders placed"} · {dateFilter.type === "day" ? dateFilter.label : "selected period"}
            </p>
          </div>

          <div className="mt-2">
            <RevenueOverviewChart
              period={chartPeriod}
              data={chartData}
              metricMode={revenueMetricMode}
              showGridlines={showChartGridlines}
            />
          </div>

          <div className="mt-auto grid grid-cols-3 gap-3 border-t border-[var(--admin-border)] pt-3.5">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-faint)]">
                Avg / day
              </div>
              <div className="mt-1 truncate text-[12px] font-semibold tabular-nums text-[var(--admin-text-primary)]">
                {activeChartMetric.avgPerDay}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-faint)]">
                Best day
              </div>
              <div
                className="mt-1 truncate text-[12px] font-semibold tabular-nums text-[var(--admin-text-primary)]"
                title={activeChartMetric.peakDate}
              >
                {activeChartMetric.peakValue}
                <span className="ml-1 font-normal text-[var(--admin-text-muted)]">
                  {activeChartMetric.peakDate.split(",")[0]}
                </span>
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-faint)]">
                {activeChartMetric.secondaryLabel}
              </div>
              <div className="mt-1 truncate text-[12px] font-semibold tabular-nums text-[var(--admin-text-primary)]">
                {activeChartMetric.secondaryValue}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Fulfilment pipeline (5 cols) */}
        <div className="admin-card flex h-full flex-col p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <AdminIconBadge variant="section" icon={Clock} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--admin-text-faint)]">
                  Operations
                </span>
              </div>
              <h2 className="mt-1.5 text-[17px] font-semibold leading-tight tracking-[-0.01em] text-[var(--admin-text-primary)]">
                Fulfilment pipeline
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Where this period&apos;s orders stand
              </p>
            </div>
            <OrderStatusMenu
              title="Order Status Breakdown"
              selectedStatus={selectedStatusFilter}
              onSelectStatus={(status) => setSelectedStatusFilter(status)}
              onRefresh={handleRefreshDonut}
              stats={stats}
            />
          </div>

          <div className="mt-2 flex flex-1 flex-col">
            <OrderStatusDonut
              key={donutKey}
              deliveredCount={stats.delivered}
              processingCount={stats.processing}
              shippedCount={stats.shipped}
              cancelledCount={stats.cancelled}
              returnedCount={stats.returned}
              onSelectStatus={(status) => setSelectedStatusFilter(status)}
              selectedStatus={selectedStatusFilter}
            />
          </div>

          {selectedStatusFilter && (
            <div className="mt-3 flex items-center justify-between border-t border-[var(--admin-border)] pt-2.5 text-xs text-[var(--admin-text-muted)] animate-in fade-in duration-200">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--admin-system-blue)]" />
                Filtered by{" "}
                <strong className="font-semibold text-[var(--admin-text-primary)]">
                  {selectedStatusFilter}
                </strong>
              </span>
              <button
                onClick={() => setSelectedStatusFilter(null)}
                className="cursor-pointer font-semibold text-[var(--admin-text-primary)] hover:underline"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── BOTTOM ROW: RECENT ORDERS & TOP PRODUCTS ─────────────────────────── */}
      <section className="grid grid-cols-1 gap-5 items-stretch xl:grid-cols-12">
        {/* Left: Recent Orders Table (8 cols) */}
        <div className="admin-card flex flex-col overflow-hidden xl:col-span-8 xl:h-[700px]">
          <div className="flex-1 flex flex-col min-h-0">
            {/* Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <AdminIconBadge variant="section" icon={ShoppingCart} />
                <div className="min-w-0">
                  <h2 className="text-[17px] font-semibold text-[var(--admin-text-primary)] leading-tight tracking-[-0.01em]">
                    Recent Orders
                  </h2>
                  <p className="text-xs text-[var(--admin-text-muted)] font-normal mt-1 flex items-center gap-1.5 truncate">
                    <CalendarDays size={12} className="text-[var(--admin-text-muted)] shrink-0" />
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

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAllOrdersModalOpen(true)}
                  className="admin-focus group flex cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-3 py-1.5 text-[12px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-hover)]"
                >
                  <span>View All ({orders.length})</span>
                  <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </button>
                <Link
                  href="/admin/orders"
                  className="admin-focus flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                  title="Open Dedicated Full Page"
                >
                  <ExternalLink size={13} />
                </Link>
              </div>
            </div>

            {/* Recent Orders Status & Date Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-6 pb-3.5 border-b border-[var(--admin-border)]">
              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {["All", "Delivered", "Processing", "Shipped", "Returned"].map((status) => {
                  const isActive = recentOrdersStatusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setRecentOrdersStatusFilter(status)}
                      className={`h-8 px-3.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)] "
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
                      : "Till Date (03 Oct)"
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
                          label: "All Time (Till Date)",
                          startDate: "2026-01-01",
                          endDate: todayIso,
                        });
                        triggerToast("Restored store orders accumulated Till Date", "info");
                      }}
                      className="ml-1 text-[11px] font-bold text-[var(--admin-text-primary)] hover:underline cursor-pointer"
                    >
                      View All (Till Date)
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
                      label: "All Time (Till Date)",
                      startDate: "2026-01-01",
                      endDate: todayIso,
                    });
                    triggerToast("Reset to All Time (Till Date)", "info");
                  }}
                  className="text-[var(--admin-text-primary)] hover:text-[var(--admin-text-primary)] font-bold hover:underline cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>Reset to Till Date</span>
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
                  <tr className="border-b border-[var(--admin-border-strong)] text-[11px] font-bold text-[var(--admin-text-primary)]/80 uppercase tracking-[0.06em] select-none">
                    <th className="hidden px-3 py-3.5 text-left md:table-cell md:w-[16%] xl:w-[15%] 2xl:w-[13%]">Order ID</th>
                    <th className="hidden px-3 py-3.5 text-left 2xl:table-cell 2xl:w-[16%]">Customer</th>
                    <th className="w-[55%] px-3 py-3.5 text-left md:w-[38%] xl:w-[40%] 2xl:w-[28%]">Products</th>
                    <th className="w-[28%] px-2 py-3.5 text-right md:w-[18%] xl:w-[17%] 2xl:w-[14%]">Total</th>
                    <th className="hidden px-2 py-3.5 text-center md:table-cell md:w-[20%] md:px-3 xl:w-[19%] 2xl:w-[12%]">Status</th>
                    <th className="hidden px-3 py-3.5 text-center 2xl:table-cell 2xl:w-[10%]">Date</th>
                    <th className="w-[17%] px-1.5 py-3.5 text-center md:w-[8%] xl:w-[9%] 2xl:w-[7%]">Actions</th>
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
                                label: "All Time (Till Date)",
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
                          <td className="hidden px-3 py-3.5 whitespace-nowrap text-left font-mono text-xs md:table-cell">
                            <span className="font-bold text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors select-all">
                              {order.id}
                            </span>
                          </td>

                          {/* Customer: full width, no awkward truncation */}
                          <td className="hidden px-3 py-3.5 whitespace-nowrap 2xl:table-cell">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center text-xs font-bold shrink-0 border border-[var(--admin-border-strong)]`}
                              >
                                {avatar.initial}
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs sm:text-[13px] font-semibold text-[var(--admin-text-primary)] truncate block">
                                  {customerName}
                                </span>
                                {order.shippingAddress?.phone ? (
                                  <div className="text-[11px] text-[var(--admin-text-muted)] flex items-center gap-1 truncate mt-0.5">
                                    <Phone size={10} className="shrink-0 text-[var(--admin-text-muted)]" />
                                    <span className="truncate">{order.shippingAddress.phone}</span>
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
                                    Registered Buyer
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Products: Thumbnail + Title + Variant pill */}
                          <td className="min-w-0 px-3 py-3.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface-2)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center">
                                <Image
                                  src={thumbUrl}
                                  alt={primaryProductName}
                                  width={32}
                                  height={32}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs sm:text-[13px] font-semibold text-[var(--admin-text-primary)] truncate leading-tight group-hover:text-[var(--admin-text-primary)] transition-colors">
                                  {primaryProductName}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                  <span className="text-[11px] text-[var(--admin-text-muted)] truncate">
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
                          <td className="px-2 py-3.5 whitespace-nowrap text-right">
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="text-xs sm:text-sm font-bold text-[var(--admin-text-primary)] font-heading tabular-nums">
                                ₹{order.total.toLocaleString("en-IN")}
                              </span>
                              <span className="inline-block px-1.5 py-0.2 rounded text-[12px] font-medium bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)]">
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
                          <td className="hidden px-2 py-3.5 whitespace-nowrap text-center md:table-cell md:px-3">
                            <div className="flex items-center justify-center">
                              <StatusPill status={order.status} />
                            </div>
                          </td>

                          {/* Date: Centered with clock icon */}
                          <td className="hidden px-3 py-3.5 whitespace-nowrap text-center 2xl:table-cell">
                            <div className="flex flex-col items-center justify-center gap-0.5">
                              <div className="text-xs font-semibold text-[var(--admin-text-primary)]">
                                {order.date.includes(",") ? order.date.split(",")[0].trim() : order.date}
                              </div>
                              <div className="text-[11px] text-[var(--admin-text-muted)] flex items-center justify-center gap-1">
                                <Clock size={10} className="text-[var(--admin-text-muted)] shrink-0" />
                                <span>{order.date.includes(",") ? order.date.split(",")[1].trim() : "Recorded"}</span>
                              </div>
                            </div>
                          </td>

                          {/* Actions: Centered 3-dots */}
                          <td className="px-2 py-3.5 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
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

        {/* Right: Top Products (4 cols) */}
        <div className="admin-card flex flex-col overflow-hidden p-5 xl:col-span-4 xl:h-[700px]">
          {/* a) Header + date/metric toggle + category chips (shrink-0) */}
          <div className="shrink-0">
            {/* Header */}
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <AdminIconBadge variant="section" icon={Award} />
                <div className="min-w-0">
                  <h2 className="text-[17px] font-semibold text-[var(--admin-text-primary)] leading-tight tracking-[-0.01em]">
                    Top Products
                  </h2>
                  <p className="text-xs text-[var(--admin-text-muted)] font-normal mt-1 flex items-center gap-1.5 truncate">
                    <CalendarDays size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                    <span className="truncate">
                      {dateFilter.type === "day"
                        ? `Top sellers on ${dateFilter.label}`
                        : dateFilter.type === "custom"
                        ? `${dateFilter.startDate} to ${dateFilter.endDate}`
                        : `All-time best sellers`}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAllProductsModalOpen(true)}
                className="flex items-center gap-1 text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors group cursor-pointer shrink-0"
              >
                <span>View All</span>
                <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            {/* Filter & Metric Bar: Exactly 2 Clean, Balanced Rows */}
            <div className="flex flex-col gap-2.5 mb-3 pb-3 border-b border-[var(--admin-border)]">
              {/* Row 1: Compact Date Range Picker & Metric Segmented Pill */}
              <div className="flex items-center justify-between gap-2">
                <AdminDateRangePicker
                  currentFilter={dateFilter}
                  onSelectFilter={(newFilter) => {
                    setDateFilter(newFilter);
                    setTopProductsTimeframe("period");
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
                      : "Till Date (All Time)"
                  }
                  className="flex-1 min-w-0"
                />

                {/* Unified Segmented Metric Toggle Pill */}
                <div className="flex items-center bg-[var(--admin-surface-2)] p-0.5 rounded-[8px] border border-[var(--admin-border)] shrink-0">
                  <button
                    type="button"
                    onClick={() => setTopProductsMetric("revenue")}
                    className={`flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      topProductsMetric === "revenue"
                        ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] font-bold"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    }`}
                    title="Sort products by gross revenue"
                  >
                    <IndianRupee
                      size={10}
                      strokeWidth={2.6}
                      className={topProductsMetric === "revenue" ? "text-[var(--admin-text-primary)]" : "text-[var(--admin-text-muted)]"}
                    />
                    <span>Rev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopProductsMetric("units")}
                    className={`flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      topProductsMetric === "units"
                        ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] font-bold"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    }`}
                    title="Sort products by total units sold"
                  >
                    <ShoppingBag
                      size={10}
                      strokeWidth={2.4}
                      className={topProductsMetric === "units" ? "text-[var(--admin-text-primary)]" : "text-[var(--admin-text-muted)]"}
                    />
                    <span>Units</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Category Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                {[
                  { key: "all", label: "All" },
                  { key: "T-Shirts", label: "Tees" },
                  { key: "Shoes", label: "Shoes" },
                  { key: "Watches", label: "Watches" },
                ].map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setTopProductsCategory(c.key)}
                    className={`h-7 px-3 rounded-[8px] text-xs transition-colors cursor-pointer shrink-0 flex items-center justify-center ${
                      topProductsCategory === c.key
                        ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* b) The product list (flex-1 min-h-0, admin-scroll with overflow-y-auto, px-1.5) */}
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden admin-scroll space-y-1 px-1.5">
            {activeTopProducts.slice(0, TOP_PRODUCTS_VISIBLE).map((item, idx) => {
              return (
                <div
                  key={`${item.id || item.name || "prod"}-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedTopProduct(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedTopProduct(item);
                    }
                  }}
                  className="grid grid-cols-[24px_40px_1fr_auto] gap-3 items-center py-2 px-2.5 rounded-[8px] hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer border border-transparent hover:border-[var(--admin-border)] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[var(--admin-border-hover)] group"
                  title={`Click to view deep analytics & stock actions for ${item.name}`}
                >
                  {/* Rank Badge (24px) */}
                  <div className="w-6 h-6 rounded-[8px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] flex items-center justify-center shrink-0 text-[var(--admin-text-muted)] font-heading font-semibold text-[11px] tabular-nums group-hover:border-[var(--admin-border-strong)] group-hover:bg-[var(--admin-surface-hover)] transition-colors">
                    {idx + 1}
                  </div>

                  {/* Thumb (40px) */}
                  <div className="w-10 h-10 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0 flex items-center justify-center">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Text column */}
                  <div className="min-w-0">
                    <div className="font-medium text-[13px] text-[var(--admin-text-primary)] truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-faint)] truncate mt-0.5">
                      {item.soldCount} sold · ₹{item.unitPrice.toLocaleString("en-IN")} ·{" "}
                      <span className={item.stock <= 10 ? "text-[var(--admin-warning)] font-medium" : ""}>
                        {item.stock <= 10 ? `${item.stock} left` : `${item.stock} in stock`}
                      </span>
                    </div>
                  </div>

                  {/* Metric column (right) */}
                  <div className="text-right shrink-0">
                    <div className="font-heading font-bold text-[13px] text-[var(--admin-text-primary)] tabular-nums">
                      {topProductsMetric === "units"
                        ? `${item.soldCount.toLocaleString("en-IN")} sold`
                        : `₹${item.revenue.toLocaleString("en-IN")}`}
                    </div>
                    <div className="text-[11px] tabular-nums mt-0.5">
                      {topProductsMetric === "units" ? (
                        <span className="text-[var(--admin-text-faint)]">₹{item.revenue.toLocaleString("en-IN")}</span>
                      ) : item.growth !== 0 ? (
                        <span className={item.growth > 0 ? "text-[var(--admin-success)]" : "text-[var(--admin-danger)]"}>
                          {item.growth > 0 ? "+" : ""}{item.growth}%
                        </span>
                      ) : (
                        <span className="text-[var(--admin-text-faint)]">—</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {activeTopProducts.length > 0 && activeTopProducts.length <= 4 && topProductsCategory !== "all" && (
              <div className="text-center py-2.5 px-3 text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-2)] rounded-[8px] border border-[var(--admin-border)] mt-2 flex items-center justify-center gap-1.5">
                <span>Showing all {activeTopProducts.length} items in &quot;{topProductsCategory}&quot;</span>
              </div>
            )}
          </div>

          {/* c) Footer ("Top N of M catalog items" and "View Full Leaderboard") pinned with mt-auto, border-t white/5 */}
          <div className="mt-auto pt-3 border-t border-[var(--admin-border)] flex items-center justify-between shrink-0">
            <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">
              Top {Math.min(TOP_PRODUCTS_VISIBLE, activeTopProducts.length)} of {activeTopProducts.length} catalog items
            </span>
            <button
              type="button"
              onClick={() => setIsAllProductsModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--admin-text-primary)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer group"
            >
              <span>View Full Leaderboard</span>
              <ChevronRight size={11} className="transition-transform group-hover:translate-x-0.5" />
            </button>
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
                  : `Till Date (${dateFilter.endDate})`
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
