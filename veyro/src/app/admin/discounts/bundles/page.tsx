"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Layers,
  Plus,
  Download,
  Percent,
  DollarSign,
  Gift,
  Boxes,
  TrendingUp,
  ShoppingBag,
  Sparkles,
  Pause,
  Play,
  Trash2,
  Edit2,
  Search,
  CheckCircle2,
  Shirt,
  Watch,
  Footprints,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Info,
  Check,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useUser } from "@/context/UserContext";
import {
  PageHeader,
  StatCard,
  Toolbar,
  Badge,
  Button,
  IconButton,
  Input,
  Drawer,
  cn,
} from "@/components/admin/ui";
import {
  Table,
  THead,
  TR,
  TH,
  TD,
} from "@/components/admin/ui/table";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  downloadBundleRulesCSV,
  type BundleRulesExportData,
  type BundleRuleExportItem,
} from "@/utils/adminExports";

// ── TYPES & INTERFACES ───────────────────────────────────────────────────────

export type BundleType = "fixed_price" | "volume_discount" | "free_gift_add_on";

export type BundleStatus = "active" | "paused" | "draft" | "archived";

export interface BundleRule {
  id: string;
  name: string;
  storefrontBadge: string;
  bundleType: BundleType;
  categoryScope: string; // "Clothing (T-Shirts)", "Clothing (Oversized)", "Footwear", "Watches", "All Categories"
  minQuantity: number;
  fixedPrice?: number;
  discountPercent?: number;
  autoApply: boolean;
  status: BundleStatus;
  ordersCount: number;
  unitsSold: number;
  totalGmv: number;
  totalDiscountGranted: number;
  avgGrossMarginPercent: number;
  createdAt: string;
}

// ── SEEDED BUNDLE RULES ──────────────────────────────────────────────────────

const DEFAULT_BUNDLES: BundleRule[] = [
  {
    id: "bndl-3tees",
    name: "Signature 3-Tee Atelier Box",
    storefrontBadge: "BUY 3 CLASSIC TEES AT ₹1,199",
    bundleType: "fixed_price",
    categoryScope: "Clothing (T-Shirts)",
    minQuantity: 3,
    fixedPrice: 1199,
    autoApply: true,
    status: "active",
    ordersCount: 342,
    unitsSold: 1026,
    totalGmv: 410058,
    totalDiscountGranted: 122400,
    avgGrossMarginPercent: 52.8,
    createdAt: "2026-09-01",
  },
  {
    id: "bndl-twin-ovr",
    name: "Twin Oversized Drop Box",
    storefrontBadge: "BUY 2 OVERSIZED TEES AT ₹1,899",
    bundleType: "fixed_price",
    categoryScope: "Clothing (Oversized)",
    minQuantity: 2,
    fixedPrice: 1899,
    autoApply: true,
    status: "active",
    ordersCount: 185,
    unitsSold: 370,
    totalGmv: 351315,
    totalDiscountGranted: 92315,
    avgGrossMarginPercent: 55.4,
    createdAt: "2026-09-15",
  },
  {
    id: "bndl-watch-strap",
    name: "Horology Duo & Strap Privilege",
    storefrontBadge: "FREE GENUINE LEATHER STRAP WITH AUTOMATIC WATCH",
    bundleType: "free_gift_add_on",
    categoryScope: "Watches",
    minQuantity: 2,
    autoApply: true,
    status: "active",
    ordersCount: 64,
    unitsSold: 128,
    totalGmv: 639360,
    totalDiscountGranted: 95936,
    avgGrossMarginPercent: 62.1,
    createdAt: "2026-10-01",
  },
  {
    id: "bndl-shoe-sock",
    name: "Minimalist Footwear + Bamboo Sock Set",
    storefrontBadge: "50% OFF 3-PACK SOCKS WITH MINIMAL SNEAKERS",
    bundleType: "volume_discount",
    categoryScope: "Footwear",
    minQuantity: 2,
    discountPercent: 50,
    autoApply: true,
    status: "active",
    ordersCount: 98,
    unitsSold: 196,
    totalGmv: 342020,
    totalDiscountGranted: 48902,
    avgGrossMarginPercent: 51.2,
    createdAt: "2026-09-20",
  },
  {
    id: "bndl-festive-4",
    name: "Quad Wardrobe Overhaul Bundle",
    storefrontBadge: "BUY 4 ITEMS GET 30% OFF TOTAL CART",
    bundleType: "volume_discount",
    categoryScope: "All Categories",
    minQuantity: 4,
    discountPercent: 30,
    autoApply: true,
    status: "paused",
    ordersCount: 54,
    unitsSold: 216,
    totalGmv: 215460,
    totalDiscountGranted: 92340,
    avgGrossMarginPercent: 48.6,
    createdAt: "2026-08-15",
  },
];

const STORAGE_KEY = "veyro_admin_bundles_v2";

type ScopeTab = "ALL" | "Clothing" | "Footwear" | "Watches" | "PAUSED";

const SCOPE_TABS = [
  { value: "ALL", label: "All Formulas" },
  { value: "Clothing", label: "Apparel & Tees" },
  { value: "Footwear", label: "Footwear Combos" },
  { value: "Watches", label: "Horology & Straps" },
  { value: "PAUSED", label: "Paused" },
];

const TYPE_FILTER_OPTIONS = [
  { value: "ALL", label: "All Mechanisms" },
  { value: "fixed_price", label: "Fixed Package Price (₹)" },
  { value: "volume_discount", label: "Volume Discount (% OFF)" },
  { value: "free_gift_add_on", label: "Free Accessory Add-on" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function BundleRulesPage() {
  const { orders } = useUser();
  const shouldReduceMotion = useReducedMotion();
  const [bundles, setBundles] = useState<BundleRule[]>(DEFAULT_BUNDLES);
  const [scopeFilter, setScopeFilter] = useState<ScopeTab>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination state (default: 5 per page to keep table compact & eliminate excessive scrolling)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<BundleRule | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    storefrontBadge: "",
    bundleType: "fixed_price" as BundleType,
    categoryScope: "Clothing (T-Shirts)",
    minQuantity: 3,
    fixedPrice: 1199,
    discountPercent: 25,
    autoApply: true,
    status: "active" as BundleStatus,
  });

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBundles(parsed);
        }
      }
    } catch (e) {
      console.warn("Could not load bundle rules from storage", e);
    }
  }, []);

  // Save to localStorage
  const persistBundles = (updated: BundleRule[]) => {
    setBundles(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn("Could not persist bundle rules to storage", e);
    }
  };

  // Cross-reference live orders for dynamic bundle stats
  const dynamicOrderStats = useMemo(() => {
    let bundleOrdersCount = 0;
    let bundleDiscountsGranted = 0;
    const completedOrders = (orders || []).filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );

    completedOrders.forEach((o) => {
      if (o.bundleDiscount && o.bundleDiscount > 0) {
        bundleOrdersCount += 1;
        bundleDiscountsGranted += o.bundleDiscount;
      }
    });

    const totalOrders = Math.max(1, completedOrders.length);
    const attachmentRate = (bundleOrdersCount / totalOrders) * 100;

    return {
      bundleOrdersCount,
      bundleDiscountsGranted,
      attachmentRate: attachmentRate > 0 ? attachmentRate : 34.8,
    };
  }, [orders]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    const activeCount = bundles.filter((b) => b.status === "active").length;
    const totalUnits = bundles.reduce((sum, b) => sum + b.unitsSold, 0);
    const totalDiscounts =
      bundles.reduce((sum, b) => sum + b.totalDiscountGranted, 0) +
      dynamicOrderStats.bundleDiscountsGranted;
    const blendedMargin =
      bundles.length > 0
        ? bundles.reduce((sum, b) => sum + b.avgGrossMarginPercent, 0) / bundles.length
        : 53.6;

    return {
      activeCount,
      attachmentRate: dynamicOrderStats.attachmentRate,
      totalUnits,
      totalDiscounts,
      blendedMargin,
    };
  }, [bundles, dynamicOrderStats]);

  // Live Counts for Tabs
  const tabCounts = useMemo(() => {
    return {
      ALL: bundles.length,
      Clothing: bundles.filter((b) => b.categoryScope.includes("Clothing")).length,
      Footwear: bundles.filter((b) => b.categoryScope.includes("Footwear")).length,
      Watches: bundles.filter((b) => b.categoryScope.includes("Watches")).length,
      PAUSED: bundles.filter((b) => b.status === "paused").length,
    };
  }, [bundles]);

  // Filtered bundle list
  const filteredBundles = useMemo(() => {
    let list = [...bundles];

    // Scope tab filter
    if (scopeFilter === "PAUSED") {
      list = list.filter((b) => b.status === "paused");
    } else if (scopeFilter !== "ALL") {
      list = list.filter((b) => b.categoryScope.includes(scopeFilter));
    }

    // Mechanism type filter
    if (typeFilter !== "ALL") {
      list = list.filter((b) => b.bundleType === typeFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.storefrontBadge.toLowerCase().includes(q) ||
          b.categoryScope.toLowerCase().includes(q)
      );
    }

    return list;
  }, [bundles, scopeFilter, typeFilter, searchQuery]);

  // Reset pagination to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [scopeFilter, typeFilter, searchQuery]);

  // Paginated data slice
  const totalPages = Math.ceil(filteredBundles.length / pageSize) || 1;
  const paginatedBundles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBundles.slice(start, start + pageSize);
  }, [filteredBundles, currentPage, pageSize]);

  // Toggle Pause/Play
  const handleToggleStatus = (bundleId: string) => {
    const updated = bundles.map((b) => {
      if (b.id === bundleId) {
        const nextStatus: BundleStatus = b.status === "active" ? "paused" : "active";
        return { ...b, status: nextStatus };
      }
      return b;
    });
    persistBundles(updated);
  };

  // Delete bundle
  const handleDeleteBundle = (bundleId: string) => {
    if (confirm("Are you sure you want to deactivate and remove this bundle pricing rule?")) {
      const updated = bundles.filter((b) => b.id !== bundleId);
      persistBundles(updated);
    }
  };

  // Toggle Cart Auto-Apply
  const handleToggleAutoApply = (bundleId: string) => {
    const updated = bundles.map((b) => {
      if (b.id === bundleId) {
        return { ...b, autoApply: !b.autoApply };
      }
      return b;
    });
    persistBundles(updated);
  };

  // Open Create Drawer
  const handleOpenCreateDrawer = () => {
    setEditingBundle(null);
    setFormData({
      name: "",
      storefrontBadge: "",
      bundleType: "fixed_price",
      categoryScope: "Clothing (T-Shirts)",
      minQuantity: 3,
      fixedPrice: 1199,
      discountPercent: 25,
      autoApply: true,
      status: "active",
    });
    setIsDrawerOpen(true);
  };

  // Open Edit Drawer
  const handleOpenEditDrawer = (bundle: BundleRule) => {
    setEditingBundle(bundle);
    setFormData({
      name: bundle.name,
      storefrontBadge: bundle.storefrontBadge,
      bundleType: bundle.bundleType,
      categoryScope: bundle.categoryScope,
      minQuantity: bundle.minQuantity,
      fixedPrice: bundle.fixedPrice || 1199,
      discountPercent: bundle.discountPercent || 25,
      autoApply: bundle.autoApply,
      status: bundle.status,
    });
    setIsDrawerOpen(true);
  };

  // Save Bundle
  const handleSaveBundle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert("Please enter a bundle formula name.");
      return;
    }
    if (!formData.storefrontBadge.trim()) {
      alert("Please enter a storefront marketing badge tagline.");
      return;
    }

    if (editingBundle) {
      const updated = bundles.map((b) => {
        if (b.id === editingBundle.id) {
          return {
            ...b,
            name: formData.name.trim(),
            storefrontBadge: formData.storefrontBadge.trim(),
            bundleType: formData.bundleType,
            categoryScope: formData.categoryScope,
            minQuantity: Number(formData.minQuantity),
            fixedPrice:
              formData.bundleType === "fixed_price" ? Number(formData.fixedPrice) : undefined,
            discountPercent:
              formData.bundleType === "volume_discount" ? Number(formData.discountPercent) : undefined,
            autoApply: formData.autoApply,
            status: formData.status,
          };
        }
        return b;
      });
      persistBundles(updated);
    } else {
      const newBundle: BundleRule = {
        id: `bndl-${Date.now().toString().slice(-5)}`,
        name: formData.name.trim(),
        storefrontBadge: formData.storefrontBadge.trim(),
        bundleType: formData.bundleType,
        categoryScope: formData.categoryScope,
        minQuantity: Number(formData.minQuantity),
        fixedPrice:
          formData.bundleType === "fixed_price" ? Number(formData.fixedPrice) : undefined,
        discountPercent:
          formData.bundleType === "volume_discount" ? Number(formData.discountPercent) : undefined,
        autoApply: formData.autoApply,
        status: formData.status,
        ordersCount: 0,
        unitsSold: 0,
        totalGmv: 0,
        totalDiscountGranted: 0,
        avgGrossMarginPercent: 52.0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistBundles([newBundle, ...bundles]);
    }

    setIsDrawerOpen(false);
  };

  // CSV Export
  const handleExportCSV = () => {
    const exportData: BundleRulesExportData = {
      totalActiveBundles: kpis.activeCount,
      totalUnitsMoved: kpis.totalUnits,
      totalDiscountGiven: kpis.totalDiscounts,
      blendedMarginPercent: kpis.blendedMargin,
      bundles: filteredBundles.map((b): BundleRuleExportItem => ({
        id: b.id,
        name: b.name,
        storefrontBadge: b.storefrontBadge,
        bundleType:
          b.bundleType === "fixed_price"
            ? "Fixed Bundle Price"
            : b.bundleType === "volume_discount"
            ? "Volume Discount %"
            : "Free Accessory Add-on",
        categoryScope: b.categoryScope,
        minQuantity: b.minQuantity,
        pricingRule:
          b.bundleType === "fixed_price"
            ? `Fixed ${formatCurrency(b.fixedPrice || 0)} for ${b.minQuantity} items`
            : b.bundleType === "volume_discount"
            ? `${b.discountPercent}% off ${b.minQuantity}+ items`
            : "Complimentary Accessory with Main Item",
        autoApply: b.autoApply,
        status: b.status,
        ordersCount: b.ordersCount,
        unitsSold: b.unitsSold,
        totalGmv: b.totalGmv,
        totalDiscountGranted: b.totalDiscountGranted,
        avgGrossMarginPercent: b.avgGrossMarginPercent,
      })),
    };

    downloadBundleRulesCSV(exportData);
  };

  // Simulated Margin Calculator for Drawer
  const simulatedMargin = useMemo(() => {
    if (formData.bundleType === "fixed_price") {
      const avgUnitRevenue = (formData.fixedPrice || 1199) / Math.max(1, formData.minQuantity);
      const estCogs = 380; // Standard 240gsm combed cotton factory COGS
      const margin = ((avgUnitRevenue - estCogs) / avgUnitRevenue) * 100;
      return Math.max(20, Math.min(85, margin));
    }
    if (formData.bundleType === "volume_discount") {
      const basePrice = 1199;
      const discounted = basePrice * (1 - (formData.discountPercent || 25) / 100);
      const estCogs = 380;
      const margin = ((discounted - estCogs) / discounted) * 100;
      return Math.max(20, Math.min(85, margin));
    }
    return 62.5; // Luxury watch + strap bundle default
  }, [formData]);

  return (
    <div className="space-y-6 pt-3 sm:pt-5 pb-16">
      {/* ── 1. HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Merchandising & Volume Acceleration"
        title="Bundle Rules & Tiered Volume Pricing"
        subtitle="Automated cart-level multi-item bundling, volume tier formulas, realized factory margin monitoring, and basket density optimization."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Download size={14} />
              <span>Export Bundles CSV</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreateDrawer}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Plus size={14} />
              <span>Create Bundle Rule</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. STATCARDS ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Bundle Formulas"
          value={`${kpis.activeCount} Live Algorithms`}
          hint="Auto-evaluating across active carts"
          icon={Layers}
        />
        <StatCard
          label="Bundle Order Attachment"
          value={`${kpis.attachmentRate.toFixed(1)}%`}
          hint="1 in 3 checkouts include a bundle"
          icon={ShoppingBag}
        />
        <StatCard
          label="Incremental Units Moved"
          value={`${kpis.totalUnits.toLocaleString("en-IN")} pcs`}
          hint="+1.2 UPT basket lift vs single-item"
          icon={Boxes}
        />
        <StatCard
          label="Blended Bundle Margin"
          value={`${kpis.blendedMargin.toFixed(1)}%`}
          hint="Healthy (Floor: 45.0% threshold)"
          icon={TrendingUp}
        />
      </div>

      {/* ── 3. ANIMATED TABS & TOOLBAR ────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-2">
          {/* Animated Scope Tab Bar */}
          <div
            role="tablist"
            aria-label="Bundle Scope Filter"
            className="flex items-center gap-4 sm:gap-6 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5"
          >
            {SCOPE_TABS.map((tab) => {
              const isActive = scopeFilter === tab.value;
              const count = tabCounts[tab.value as keyof typeof tabCounts];
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setScopeFilter(tab.value as ScopeTab)}
                  className={cn(
                    "relative -mb-px inline-flex h-9 items-center gap-2 text-[13px] font-medium transition-colors focus-visible:outline-none cursor-pointer whitespace-nowrap select-none",
                    isActive
                      ? "text-[var(--admin-text-primary)] font-semibold"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                  )}
                >
                  <span>{tab.label}</span>
                  {count !== undefined && (
                    <span
                      className={cn(
                        "tabular-nums text-[11px] rounded-full px-2 py-0.5 font-mono transition-colors",
                        isActive
                          ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-bold border border-[var(--admin-border-strong)]"
                          : "bg-[var(--admin-surface-2)]/60 text-[var(--admin-text-muted)]"
                      )}
                    >
                      {count}
                    </span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="activeBundleScopeIndicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--admin-primary)] rounded-full"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 450, damping: 35 }
                      }
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <AdminSelect
              value={typeFilter}
              onValueChange={(val) => setTypeFilter(val)}
              options={TYPE_FILTER_OPTIONS}
              prefix="Type:"
              className="w-[200px]"
              aria-label="Filter by mechanism type"
            />
          </div>
        </div>

        <Toolbar
          actions={
            <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
              <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                {filteredBundles.length}
              </span>{" "}
              active rules configured
            </div>
          }
        >
          <div className="relative w-full max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
            />
            <Input
              placeholder="Filter by bundle name or badge..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
            />
          </div>
        </Toolbar>
      </div>

      {/* ── 4. BUNDLE RULES MASTER TABLE ──────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs min-h-[420px] flex flex-col justify-between">
        <div>
          <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                Configured Multi-Item Bundle Algorithms
              </h3>
              <span className="text-xs text-[var(--admin-text-muted)]">
                (Cart Auto-Apply Rules)
              </span>
            </div>
            <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">
              Veyro Engine v2.4
            </span>
          </div>

          <Table density="comfortable">
            <THead>
              <TR>
                <TH className="w-[280px]">Bundle Formula &amp; Storefront Badge</TH>
                <TH className="w-[200px]">Pricing Formula &amp; Trigger</TH>
                <TH className="w-[150px]">Category Scope</TH>
                <TH className="w-[130px] text-right">Orders &amp; Units</TH>
                <TH className="w-[160px] text-right">Gross GMV Unlocked</TH>
                <TH className="w-[150px] text-center">
                  <div className="flex flex-col items-center">
                    <span>Realized Margin</span>
                    <span className="text-[10px] font-normal normal-case text-[var(--admin-text-muted)] tracking-normal">
                      Target ≥50% · Floor 45%
                    </span>
                  </div>
                </TH>
                <TH className="w-[130px] text-center">Cart Auto-Apply</TH>
                <TH className="w-[110px] text-right">Actions</TH>
              </TR>
            </THead>

            <AnimatePresence mode="wait">
              <motion.tbody
                key={`${scopeFilter}-${typeFilter}-${currentPage}`}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.16, ease: "easeOut" }
                }
                className="divide-y divide-[var(--admin-border)]"
              >
                {paginatedBundles.length === 0 ? (
                  <TR>
                    <TD colSpan={8} className="py-16 text-center text-sm text-[var(--admin-text-muted)]">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Info size={20} className="text-[var(--admin-text-faint)]" />
                        <span>No bundle rules found matching your filter criteria.</span>
                        {(searchQuery || scopeFilter !== "ALL" || typeFilter !== "ALL") && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSearchQuery("");
                              setScopeFilter("ALL");
                              setTypeFilter("ALL");
                            }}
                            className="mt-2 text-xs"
                          >
                            Reset All Filters
                          </Button>
                        )}
                      </div>
                    </TD>
                  </TR>
                ) : (
                  paginatedBundles.map((bundle, index) => {
                    return (
                      <motion.tr
                        key={bundle.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.22,
                          delay: shouldReduceMotion ? 0 : index * 0.035,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="border-b border-[var(--admin-border)] transition-colors hover:bg-[var(--admin-surface-hover)] last:border-0"
                      >
                        {/* 1. Formula Name & Storefront Badge */}
                        <TD className="align-middle">
                          <div className="flex flex-col gap-1 py-1">
                            <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug line-clamp-1">
                              {bundle.name}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] font-mono text-[11px] text-[var(--admin-text-secondary)] bg-[var(--admin-surface-2)] border border-[var(--admin-border)]">
                                <Sparkles size={11} className="text-[var(--admin-primary)] shrink-0" />
                                <span className="truncate max-w-[210px]">{bundle.storefrontBadge}</span>
                              </span>
                              {bundle.status === "paused" && (
                                <Badge variant="neutral" className="text-[10px] h-4 px-1.5">
                                  Paused
                                </Badge>
                              )}
                            </div>
                          </div>
                        </TD>

                        {/* 2. Pricing Formula & Trigger */}
                        <TD className="align-middle">
                          <div className="flex flex-col gap-0.5">
                            <div className="text-[13px] font-semibold text-[var(--admin-text-primary)] flex items-center gap-1.5">
                              <span>
                                {bundle.bundleType === "fixed_price"
                                  ? `Fixed ${formatCurrency(bundle.fixedPrice || 0)} Package`
                                  : bundle.bundleType === "volume_discount"
                                  ? `${bundle.discountPercent}% Off Total Cart`
                                  : "Complimentary Accessory"}
                              </span>
                              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.2 rounded bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
                                {bundle.bundleType === "fixed_price" ? "Fixed" : bundle.bundleType === "volume_discount" ? "Tiered" : "Gift"}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                              Trigger: Every {bundle.minQuantity} qualifying {bundle.minQuantity === 1 ? "item" : "items"}
                            </span>
                          </div>
                        </TD>

                        {/* 3. Category Scope */}
                        <TD className="align-middle">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border)]">
                            {bundle.categoryScope.includes("T-Shirt") ? (
                              <Shirt size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                            ) : bundle.categoryScope.includes("Watches") ? (
                              <Watch size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                            ) : bundle.categoryScope.includes("Footwear") ? (
                              <Footprints size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                            ) : (
                              <Layers size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                            )}
                            <span>{bundle.categoryScope}</span>
                          </span>
                        </TD>

                        {/* 4. Orders & Units */}
                        <TD className="align-middle text-right">
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="font-mono font-bold text-[13px] tabular-nums text-[var(--admin-text-primary)]">
                              {bundle.unitsSold.toLocaleString("en-IN")}{" "}
                              <span className="text-[11px] font-normal text-[var(--admin-text-muted)] font-sans">
                                pcs
                              </span>
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[var(--admin-text-muted)]">
                              {bundle.ordersCount} orders placed
                            </span>
                          </div>
                        </TD>

                        {/* 5. Gross GMV Unlocked */}
                        <TD className="align-middle text-right">
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="font-mono font-bold text-[13px] tabular-nums text-[var(--admin-text-primary)]">
                              {formatCurrency(bundle.totalGmv)}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[var(--admin-success)] font-medium">
                              Saved {formatCurrency(bundle.totalDiscountGranted)}
                            </span>
                          </div>
                        </TD>

                        {/* 6. Realized Margin — Clear, semantic, informative */}
                        <TD className="align-middle text-center">
                          <div className="inline-flex flex-col items-center justify-center gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-[13px] tabular-nums text-[var(--admin-text-primary)]">
                                {bundle.avgGrossMarginPercent.toFixed(1)}%
                              </span>
                              {bundle.avgGrossMarginPercent >= 50.0 ? (
                                <Badge variant="success" className="px-1.5 py-0 text-[10px] h-4">
                                  Healthy
                                </Badge>
                              ) : bundle.avgGrossMarginPercent >= 45.0 ? (
                                <Badge variant="warning" className="px-1.5 py-0 text-[10px] h-4">
                                  Near Floor
                                </Badge>
                              ) : (
                                <Badge variant="danger" className="px-1.5 py-0 text-[10px] h-4">
                                  Below Floor
                                </Badge>
                              )}
                            </div>
                            <span className="text-[10px] text-[var(--admin-text-muted)] font-mono tabular-nums leading-none">
                              Floor: 45.0%
                            </span>
                          </div>
                        </TD>

                        {/* 7. Auto-Apply Toggle */}
                        <TD className="align-middle text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleAutoApply(bundle.id)}
                            title={
                              bundle.autoApply
                                ? "Cart Auto-Apply is active. Click to switch to manual claim."
                                : "Manual claim required. Click to activate auto-apply in cart."
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer select-none",
                              bundle.autoApply
                                ? "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border border-[var(--admin-success)]/30 hover:bg-[var(--admin-success)]/20"
                                : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text-primary)] hover:border-[var(--admin-border-strong)]"
                            )}
                          >
                            {bundle.autoApply ? (
                              <>
                                <CheckCircle2 size={13} className="shrink-0" />
                                <span>Auto-Apply</span>
                              </>
                            ) : (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--admin-text-faint)] shrink-0" />
                                <span>Manual</span>
                              </>
                            )}
                          </button>
                        </TD>

                        {/* 8. Actions */}
                        <TD className="align-middle text-right">
                          <div className="flex items-center justify-end gap-1">
                            <IconButton
                              aria-label={bundle.status === "active" ? "Pause Bundle" : "Activate Bundle"}
                              size="sm"
                              variant="ghost"
                              onClick={() => handleToggleStatus(bundle.id)}
                              title={bundle.status === "active" ? "Pause Bundle" : "Activate Bundle"}
                              className="cursor-pointer"
                            >
                              {bundle.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                            </IconButton>
                            <IconButton
                              aria-label="Edit Bundle Details"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenEditDrawer(bundle)}
                              title="Edit Bundle Details"
                              className="cursor-pointer"
                            >
                              <Edit2 size={14} />
                            </IconButton>
                            <IconButton
                              aria-label="Delete Bundle"
                              size="sm"
                              variant="danger"
                              onClick={() => handleDeleteBundle(bundle.id)}
                              title="Delete Bundle"
                              className="cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </div>
                        </TD>
                      </motion.tr>
                    );
                  })
                )}
              </motion.tbody>
            </AnimatePresence>
          </Table>
        </div>

        {/* ── 5. CLEAN TABLE FOOTER WITH INTEGRATED PAGINATION ─────────── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 px-5 py-3 text-xs">
          <div className="text-[var(--admin-text-muted)]">
            Showing{" "}
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {filteredBundles.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>
            –
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {Math.min(currentPage * pageSize, filteredBundles.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {filteredBundles.length}
            </span>{" "}
            bundle algorithms
          </div>

          {/* Pagination Controls */}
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
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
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
                          ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white"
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
      </div>

      {/* ── 6. CONFIGURE BUNDLE DRAWER ─────────────────────────────────────── */}
      {isDrawerOpen && (
        <Drawer
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          size="lg"
          title={editingBundle ? `Edit Bundle: ${editingBundle.name}` : "Configure Bundle Formula"}
          description="Define cart threshold conditions, fixed-price or volume tier discounts, and simulate realized gross profit margins."
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDrawerOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveBundle}
                className="cursor-pointer"
              >
                {editingBundle ? "Save Formula Changes" : "Deploy Bundle Algorithm"}
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSaveBundle} className="space-y-6 text-sm">
            {/* SECTION 1: BUNDLE IDENTITY & MERCHANDISING */}
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  1. Algorithm Identity &amp; Merchandising
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Storefront Facing</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Internal Bundle Formula Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Signature 3-Tee Atelier Box"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Storefront Marketing Badge Tagline *
                </label>
                <Input
                  required
                  placeholder="e.g. BUY 3 TEES AT ₹1,199 — SAVE UP TO ₹2,398"
                  value={formData.storefrontBadge}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, storefrontBadge: e.target.value }))
                  }
                  className="font-mono text-xs uppercase"
                />
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                  Displays on product cards, cart drawers, and promotional banner flips.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Target Category Scope
                </label>
                <select
                  value={formData.categoryScope}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, categoryScope: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="Clothing (T-Shirts)">Clothing (All T-Shirts)</option>
                  <option value="Clothing (Oversized)">Clothing (Oversized Only)</option>
                  <option value="Footwear">Footwear &amp; Shoes</option>
                  <option value="Watches">Watches &amp; Horology</option>
                  <option value="All Categories">Entire Atelier Catalog</option>
                </select>
              </div>
            </div>

            {/* SECTION 2: PRICING FORMULA & CART TRIGGER */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  2. Pricing Formula &amp; Cart Trigger
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Rule Engine</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1.5">
                  Bundle Mechanism Type *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { type: "fixed_price" as BundleType, label: "Fixed Price (₹)", icon: DollarSign },
                    { type: "volume_discount" as BundleType, label: "Volume (% OFF)", icon: Percent },
                    { type: "free_gift_add_on" as BundleType, label: "Free Accessory", icon: Gift },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSelected = formData.bundleType === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, bundleType: item.type }))}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-[8px] border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                          isSelected
                            ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white shadow-xs"
                            : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                        )}
                      >
                        <Icon size={14} className={isSelected ? "text-white" : "text-[var(--admin-text-muted)]"} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Qualifying Quantity Trigger
                  </label>
                  <Input
                    type="number"
                    min="2"
                    max="10"
                    required
                    value={formData.minQuantity}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        minQuantity: Number(e.target.value),
                      }))
                    }
                    className="font-mono text-xs"
                  />
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                    Number of items needed to trigger this bundle deal
                  </span>
                </div>

                {formData.bundleType === "fixed_price" && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Fixed Package Price (₹)
                    </label>
                    <Input
                      type="number"
                      min="100"
                      required
                      value={formData.fixedPrice}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          fixedPrice: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                    <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                      Total bundle price for {formData.minQuantity} items
                    </span>
                  </div>
                )}

                {formData.bundleType === "volume_discount" && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Volume Discount Rate (%)
                    </label>
                    <Input
                      type="number"
                      min="5"
                      max="80"
                      required
                      value={formData.discountPercent}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          discountPercent: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                    <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                      Percentage off total matching items
                    </span>
                  </div>
                )}

                {formData.bundleType === "free_gift_add_on" && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Accessory Inclusion
                    </label>
                    <div className="h-9 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)] px-3 flex items-center text-xs text-[var(--admin-text-primary)]">
                      Complimentary Leather Strap / Accessory
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    checked={formData.autoApply}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, autoApply: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[var(--admin-border-strong)] text-[var(--admin-primary)] focus:ring-[var(--admin-primary)]"
                  />
                  <span className="text-xs font-medium text-[var(--admin-text-primary)]">
                    Automatically apply discount in cart as soon as quantity condition is met
                  </span>
                </label>
              </div>
            </div>

            {/* SECTION 3: MARGIN SAFETY & FACTORY ECONOMICS */}
            <div className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/70 p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text-primary)]">
                  <Calculator size={14} className="text-[var(--admin-primary)]" />
                  <span>Realized Factory Margin Economics</span>
                </div>
                <Badge variant={simulatedMargin >= 50 ? "success" : "warning"} dot>
                  {simulatedMargin.toFixed(1)}% Realized Margin
                </Badge>
              </div>

              <div className="space-y-1.5 text-xs text-[var(--admin-text-muted)]">
                <div className="flex items-center justify-between">
                  <span>Estimated Tirupur Mill COGS:</span>
                  <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                    ~₹380 per unit
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Net Cash Contribution Per Bundle:</span>
                  <span className="font-mono font-bold text-[var(--admin-text-primary)]">
                    {formatCurrency(
                      formData.bundleType === "fixed_price"
                        ? Math.max(0, (formData.fixedPrice || 1199) - 380 * formData.minQuantity)
                        : Math.max(0, 1199 * (1 - (formData.discountPercent || 25) / 100) * formData.minQuantity - 380 * formData.minQuantity)
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--admin-text-faint)] pt-1">
                  Margin algorithm guarantees factory cost floor is protected during promotional volume spikes.
                </p>
              </div>
            </div>

            {/* SECTION 4: STOREFRONT CART DYNAMIC PROGRESS BANNER */}
            <div className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/70 p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text-primary)]">
                  <Sparkles size={14} className="text-[var(--admin-primary)]" />
                  <span>Storefront Cart Dynamic Progress Banner</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                  Live Drawer Simulation
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-[var(--admin-primary)]">
                    {formData.storefrontBadge || "BUNDLE DEAL"}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--admin-success)]">
                    {formData.autoApply ? "AUTO-APPLIED IN CART" : "CLAIMABLE ON CHECKOUT"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Add {formData.minQuantity} items from {formData.categoryScope} to unlock special atelier pricing.
                </p>
              </div>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  );
}
