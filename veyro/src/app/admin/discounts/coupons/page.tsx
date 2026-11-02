"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Tag,
  Plus,
  Download,
  Copy,
  Check,
  Percent,
  Truck,
  DollarSign,
  Pause,
  Play,
  Trash2,
  Edit2,
  Search,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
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
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  downloadCouponsCSV,
  type CouponsExportData,
  type CouponExportItem,
} from "@/utils/adminExports";

// ── TYPES & INTERFACES ───────────────────────────────────────────────────────

export type CouponDiscountType = "percentage" | "fixed_amount" | "free_shipping";

export type CouponStatus = "active" | "scheduled" | "exhausted" | "expired" | "paused";

export type CustomerEligibility = "all" | "first_time" | "vip_only";

export interface CouponRule {
  id: string;
  code: string;
  campaignName: string;
  discountType: CouponDiscountType;
  discountValue: number; // e.g. 10 for 10%, or 250 for ₹250
  maxDiscountCap?: number; // e.g. ₹500 cap for percentage
  minOrderValue: number; // e.g. ₹1,499
  usageLimit: number; // e.g. 500 total redemptions
  usageCount: number; // e.g. 184
  perUserLimit: number; // default: 1
  customerEligibility: CustomerEligibility;
  startDate: string; // e.g. "2026-10-01"
  endDate: string; // e.g. "2026-12-31"
  status: CouponStatus;
  totalDiscountAmountGranted: number; // ₹ cumulative savings granted
  associatedRevenue: number; // Gross GMV generated
  createdAt: string;
}

// ── DEFAULT INITIAL PROMOTIONAL CAMPAIGNS ────────────────────────────────────

const DEFAULT_COUPONS: CouponRule[] = [
  {
    id: "cpn-veyro10",
    code: "VEYRO10",
    campaignName: "VIP 10% Inaugural Welcome Pass",
    discountType: "percentage",
    discountValue: 10,
    maxDiscountCap: 500,
    minOrderValue: 1499,
    usageLimit: 500,
    usageCount: 184,
    perUserLimit: 1,
    customerEligibility: "all",
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    status: "active",
    totalDiscountAmountGranted: 27600,
    associatedRevenue: 276000,
    createdAt: "2026-10-01",
  },
  {
    id: "cpn-vip10",
    code: "VEYRO-VIP10",
    campaignName: "Atelier Private Circle Invitation",
    discountType: "percentage",
    discountValue: 10,
    maxDiscountCap: 1000,
    minOrderValue: 2499,
    usageLimit: 200,
    usageCount: 92,
    perUserLimit: 2,
    customerEligibility: "vip_only",
    startDate: "2026-09-15",
    endDate: "2026-11-30",
    status: "active",
    totalDiscountAmountGranted: 22080,
    associatedRevenue: 220800,
    createdAt: "2026-09-15",
  },
  {
    id: "cpn-archive10",
    code: "ARCHIVE10",
    campaignName: "Curated Archive Drop Promo",
    discountType: "percentage",
    discountValue: 10,
    maxDiscountCap: 400,
    minOrderValue: 999,
    usageLimit: 300,
    usageCount: 126,
    perUserLimit: 1,
    customerEligibility: "all",
    startDate: "2026-10-10",
    endDate: "2026-11-20",
    status: "active",
    totalDiscountAmountGranted: 15120,
    associatedRevenue: 151200,
    createdAt: "2026-10-10",
  },
  {
    id: "cpn-winter20",
    code: "WINTER20",
    campaignName: "Winter Solstice Collection Launch",
    discountType: "percentage",
    discountValue: 20,
    maxDiscountCap: 1200,
    minOrderValue: 3499,
    usageLimit: 250,
    usageCount: 0,
    perUserLimit: 1,
    customerEligibility: "all",
    startDate: "2026-11-15",
    endDate: "2026-12-25",
    status: "scheduled",
    totalDiscountAmountGranted: 0,
    associatedRevenue: 0,
    createdAt: "2026-10-28",
  },
  {
    id: "cpn-freeship",
    code: "FREESHIP",
    campaignName: "Complimentary Express Atelier Logistics",
    discountType: "free_shipping",
    discountValue: 99,
    minOrderValue: 1199,
    usageLimit: 1000,
    usageCount: 215,
    perUserLimit: 3,
    customerEligibility: "all",
    startDate: "2026-09-01",
    endDate: "2026-12-31",
    status: "active",
    totalDiscountAmountGranted: 21285,
    associatedRevenue: 258000,
    createdAt: "2026-09-01",
  },
  {
    id: "cpn-welcome500",
    code: "WELCOME500",
    campaignName: "First Order House Welcome Gift",
    discountType: "fixed_amount",
    discountValue: 500,
    minOrderValue: 2999,
    usageLimit: 200,
    usageCount: 145,
    perUserLimit: 1,
    customerEligibility: "first_time",
    startDate: "2026-08-01",
    endDate: "2026-10-25",
    status: "paused",
    totalDiscountAmountGranted: 72500,
    associatedRevenue: 435000,
    createdAt: "2026-08-01",
  },
];

const STORAGE_KEY = "veyro_admin_coupons_v2";

type StatusTab = "ALL" | "active" | "scheduled" | "paused" | "exhausted";

const TYPE_OPTIONS = [
  { value: "ALL", label: "All Mechanisms" },
  { value: "percentage", label: "Percentage (%)" },
  { value: "fixed_amount", label: "Fixed Amount (₹)" },
  { value: "free_shipping", label: "Free Shipping" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    const [year, month, day] = dateStr.split("-").map(Number);
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function ActiveCouponsPage() {
  const { orders } = useUser();
  const [coupons, setCoupons] = useState<CouponRule[]>(DEFAULT_COUPONS);
  const [statusFilter, setStatusFilter] = useState<StatusTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Pagination state (default: 5 per page to keep table compact & eliminate excessive scrolling)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Drawer state for Create / Edit
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponRule | null>(null);

  // Drawer Form State
  const [formData, setFormData] = useState({
    code: "",
    campaignName: "",
    discountType: "percentage" as CouponDiscountType,
    discountValue: 10,
    maxDiscountCap: 500,
    minOrderValue: 1499,
    usageLimit: 500,
    perUserLimit: 1,
    customerEligibility: "all" as CustomerEligibility,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: "active" as CouponStatus,
  });

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCoupons(parsed);
        }
      }
    } catch (e) {
      console.warn("Could not load coupons from storage", e);
    }
  }, []);

  // Save to localStorage on change
  const persistCoupons = (updated: CouponRule[]) => {
    setCoupons(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn("Could not persist coupons to storage", e);
    }
  };

  // Cross-reference dynamic order counts for real-time coupon stats
  const orderStats = useMemo(() => {
    let realPromoOrders = 0;
    let realPromoGmv = 0;
    let realDiscountGranted = 0;
    const completedOrders = (orders || []).filter(
      (o) => o.status !== "Cancelled" && o.status !== "Returned"
    );

    completedOrders.forEach((o) => {
      if (o.couponCode || (o.couponDiscount && o.couponDiscount > 0)) {
        realPromoOrders += 1;
        realPromoGmv += o.total;
        realDiscountGranted += o.couponDiscount || 0;
      }
    });

    const totalOrders = Math.max(1, completedOrders.length);
    const attachmentRate = (realPromoOrders / totalOrders) * 100;
    const promoAov = realPromoOrders > 0 ? Math.round(realPromoGmv / realPromoOrders) : 2640;

    return {
      promoOrdersCount: realPromoOrders,
      attachmentRate,
      promoAov,
      realDiscountGranted,
    };
  }, [orders]);

  // Aggregate KPI summary metrics
  const kpis = useMemo(() => {
    const activeCount = coupons.filter((c) => c.status === "active").length;
    const scheduledCount = coupons.filter((c) => c.status === "scheduled").length;
    const totalDiscounts =
      coupons.reduce((sum, c) => sum + c.totalDiscountAmountGranted, 0) +
      orderStats.realDiscountGranted;
    const totalRedemptions = coupons.reduce((sum, c) => sum + c.usageCount, 0);

    return {
      activeCount,
      scheduledCount,
      totalDiscounts,
      totalRedemptions,
      attachmentRate: orderStats.attachmentRate > 0 ? orderStats.attachmentRate : 21.4,
      promoAov: orderStats.promoAov,
    };
  }, [coupons, orderStats]);

  // Status Tab Counts for high-clarity filtering
  const statusCounts = useMemo(() => {
    return {
      ALL: coupons.length,
      active: coupons.filter((c) => c.status === "active").length,
      scheduled: coupons.filter((c) => c.status === "scheduled").length,
      paused: coupons.filter((c) => c.status === "paused").length,
      exhausted: coupons.filter((c) => c.status === "exhausted").length,
    };
  }, [coupons]);

  const statusTabs = useMemo(() => [
    { value: "ALL", label: `All Campaigns (${statusCounts.ALL})` },
    { value: "active", label: `Active Live (${statusCounts.active})` },
    { value: "scheduled", label: `Scheduled (${statusCounts.scheduled})` },
    { value: "paused", label: `Paused (${statusCounts.paused})` },
    { value: "exhausted", label: `Exhausted (${statusCounts.exhausted})` },
  ], [statusCounts]);

  // Filtered coupons list for UI
  const filteredCoupons = useMemo(() => {
    let list = [...coupons];

    // Status filter
    if (statusFilter !== "ALL") {
      list = list.filter((c) => c.status === statusFilter);
    }

    // Type filter
    if (typeFilter !== "ALL") {
      list = list.filter((c) => c.discountType === typeFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          c.campaignName.toLowerCase().includes(q)
      );
    }

    return list;
  }, [coupons, statusFilter, typeFilter, searchQuery]);

  // Reset pagination to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, typeFilter, searchQuery]);

  // Paginated data slice
  const totalPages = Math.ceil(filteredCoupons.length / pageSize) || 1;
  const paginatedCoupons = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCoupons.slice(start, start + pageSize);
  }, [filteredCoupons, currentPage, pageSize]);

  // Copy code to clipboard with 2-second visual feedback
  const handleCopyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  // Toggle Pause / Active status
  const handleToggleStatus = (couponId: string) => {
    const updated = coupons.map((c) => {
      if (c.id === couponId) {
        const nextStatus: CouponStatus = c.status === "active" ? "paused" : "active";
        return { ...c, status: nextStatus };
      }
      return c;
    });
    persistCoupons(updated);
  };

  // Delete Coupon
  const handleDeleteCoupon = (couponId: string) => {
    if (confirm("Are you sure you want to deactivate and remove this promotional coupon?")) {
      const updated = coupons.filter((c) => c.id !== couponId);
      persistCoupons(updated);
    }
  };

  // Open Drawer for Create
  const handleOpenCreateDrawer = () => {
    setEditingCoupon(null);
    setFormData({
      code: "",
      campaignName: "",
      discountType: "percentage",
      discountValue: 10,
      maxDiscountCap: 500,
      minOrderValue: 1499,
      usageLimit: 500,
      perUserLimit: 1,
      customerEligibility: "all",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: "active",
    });
    setIsDrawerOpen(true);
  };

  // Open Drawer for Edit
  const handleOpenEditDrawer = (coupon: CouponRule) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      campaignName: coupon.campaignName,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      maxDiscountCap: coupon.maxDiscountCap || 500,
      minOrderValue: coupon.minOrderValue,
      usageLimit: coupon.usageLimit,
      perUserLimit: coupon.perUserLimit,
      customerEligibility: coupon.customerEligibility,
      startDate: coupon.startDate,
      endDate: coupon.endDate,
      status: coupon.status,
    });
    setIsDrawerOpen(true);
  };

  // Generate random promo code string
  const handleGenerateCode = () => {
    const prefixes = ["VEYRO", "ATELIER", "LUXURY", "SOLSTICE", "EXCLUSIVE"];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(100 + Math.random() * 900);
    setFormData((prev) => ({ ...prev, code: `${randomPrefix}${randomNum}` }));
  };

  // Save Coupon (Create or Update)
  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = formData.code.trim().toUpperCase();
    if (!cleanCode) {
      alert("Please enter a valid coupon code.");
      return;
    }
    if (!formData.campaignName.trim()) {
      alert("Please enter a campaign name.");
      return;
    }

    if (editingCoupon) {
      // Update existing
      const updated = coupons.map((c) => {
        if (c.id === editingCoupon.id) {
          return {
            ...c,
            code: cleanCode,
            campaignName: formData.campaignName.trim(),
            discountType: formData.discountType,
            discountValue: Number(formData.discountValue),
            maxDiscountCap:
              formData.discountType === "percentage" ? Number(formData.maxDiscountCap) : undefined,
            minOrderValue: Number(formData.minOrderValue),
            usageLimit: Number(formData.usageLimit),
            perUserLimit: Number(formData.perUserLimit),
            customerEligibility: formData.customerEligibility,
            startDate: formData.startDate,
            endDate: formData.endDate,
            status: formData.status,
          };
        }
        return c;
      });
      persistCoupons(updated);
    } else {
      // Check duplicate
      if (coupons.some((c) => c.code === cleanCode)) {
        alert(`Coupon code "${cleanCode}" already exists. Please choose another code.`);
        return;
      }

      // Create new
      const newCoupon: CouponRule = {
        id: `cpn-${cleanCode.toLowerCase()}-${Date.now().toString().slice(-4)}`,
        code: cleanCode,
        campaignName: formData.campaignName.trim(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        maxDiscountCap:
          formData.discountType === "percentage" ? Number(formData.maxDiscountCap) : undefined,
        minOrderValue: Number(formData.minOrderValue),
        usageLimit: Number(formData.usageLimit),
        usageCount: 0,
        perUserLimit: Number(formData.perUserLimit),
        customerEligibility: formData.customerEligibility,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status,
        totalDiscountAmountGranted: 0,
        associatedRevenue: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistCoupons([newCoupon, ...coupons]);
    }

    setIsDrawerOpen(false);
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    const exportData: CouponsExportData = {
      totalActiveCoupons: kpis.activeCount,
      totalDiscountGranted: kpis.totalDiscounts,
      overallRedemptions: kpis.totalRedemptions,
      coupons: filteredCoupons.map((c): CouponExportItem => ({
        code: c.code,
        campaignName: c.campaignName,
        type:
          c.discountType === "percentage"
            ? `${c.discountValue}% Percentage`
            : c.discountType === "fixed_amount"
            ? `Flat ₹${c.discountValue}`
            : "Free Shipping",
        discountDescription:
          c.discountType === "percentage"
            ? `${c.discountValue}% off${c.maxDiscountCap ? ` (Cap ₹${c.maxDiscountCap})` : ""}`
            : c.discountType === "fixed_amount"
            ? `₹${c.discountValue} flat savings`
            : "Complimentary shipping waiver",
        minOrderValue: c.minOrderValue,
        maxDiscountCap: c.maxDiscountCap,
        eligibility:
          c.customerEligibility === "vip_only"
            ? "VIP Atelier Members"
            : c.customerEligibility === "first_time"
            ? "First-Time Customers"
            : "All Shoppers",
        redemptions: c.usageCount,
        usageLimit: c.usageLimit,
        discountGiven: c.totalDiscountAmountGranted,
        associatedGmv: c.associatedRevenue,
        startDate: c.startDate,
        endDate: c.endDate,
        status: c.status.toUpperCase(),
      })),
    };

    downloadCouponsCSV(exportData);
  };

  // Live simulation calculation for drawer preview (based on ₹3,500 sample luxury cart)
  const sampleCartSubtotal = 3500;
  const simulatedDiscount = useMemo(() => {
    if (formData.discountType === "percentage") {
      const raw = Math.round(sampleCartSubtotal * (Number(formData.discountValue || 0) / 100));
      return formData.maxDiscountCap ? Math.min(raw, Number(formData.maxDiscountCap)) : raw;
    }
    if (formData.discountType === "fixed_amount") {
      return Math.min(Number(formData.discountValue || 0), sampleCartSubtotal);
    }
    return 99; // Standard shipping waiver value
  }, [formData.discountType, formData.discountValue, formData.maxDiscountCap]);

  const simulatedCheckoutTotal = Math.max(0, sampleCartSubtotal - simulatedDiscount);

  return (
    <div className="space-y-6 pb-16">
      {/* ── 1. HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Commercial Promotions & Campaigns"
        title="Active Coupons & Promo Engine"
        subtitle="Campaign code management, redemption budget tracking, cart minimum constraints, and discount liability analytics."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Download size={14} />
              <span>Export Coupons CSV</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreateDrawer}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Plus size={14} />
              <span>Create Coupon</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. STATCARDS ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Live Campaigns"
          value={`${kpis.activeCount} Live Codes`}
          hint={`${kpis.scheduledCount} upcoming scheduled campaigns`}
          icon={Tag}
        />
        <StatCard
          label="Total Savings Absorbed"
          value={formatCurrency(kpis.totalDiscounts)}
          hint={`Across ${kpis.totalRedemptions} customer redemptions`}
          icon={Percent}
        />
        <StatCard
          label="Storefront Promo Attachment"
          value={`${kpis.attachmentRate.toFixed(1)}%`}
          hint="Benchmark: 15–25% luxury D2C target"
          icon={ShoppingBag}
        />
        <StatCard
          label="Promo Basket AOV"
          value={formatCurrency(kpis.promoAov)}
          hint="+18.2% vs standard non-promo checkout"
          icon={Sparkles}
        />
      </div>

      {/* ── 3. TOOLBAR / FILTERS ─────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <Tabs
            items={statusTabs}
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val as StatusTab)}
            ariaLabel="Coupon status filter"
          />
          <div className="flex items-center gap-2">
            <AdminSelect
              value={typeFilter}
              onValueChange={(val) => setTypeFilter(val)}
              options={TYPE_OPTIONS}
              prefix="Mechanism:"
              className="w-[195px]"
              aria-label="Filter by discount mechanism"
            />
          </div>
        </div>

        <Toolbar
          actions={
            <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
              <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                {filteredCoupons.length}
              </span>{" "}
              coupons matching criteria
            </div>
          }
        >
          <div className="relative w-full max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
            />
            <Input
              placeholder="Search code or campaign title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
            />
          </div>
        </Toolbar>
      </div>

      {/* ── 4. COUPONS MASTER TABLE ───────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
              Promotional Campaigns &amp; Voucher Ledger
            </h3>
            <span className="text-xs text-[var(--admin-text-muted)]">
              (Live Cart Codes)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">
            Indian Atelier Rule Engine
          </span>
        </div>

        <Table density="comfortable">
          <THead>
            <TR>
              <TH className="w-[240px]">Coupon Code &amp; Campaign</TH>
              <TH className="w-[160px]">Discount Mechanic</TH>
              <TH className="w-[140px]">Cart Constraint</TH>
              <TH className="w-[180px] text-center">Redemptions &amp; Cap</TH>
              <TH className="w-[160px] text-right">Savings Granted</TH>
              <TH className="w-[160px]">Validity Period</TH>
              <TH className="w-[110px] text-center">Status</TH>
              <TH className="w-[120px] text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {paginatedCoupons.length === 0 ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Info size={20} className="text-[var(--admin-text-faint)]" />
                    <span>No promotional coupons found matching your filter criteria.</span>
                    {(searchQuery || statusFilter !== "ALL" || typeFilter !== "ALL") && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSearchQuery("");
                          setStatusFilter("ALL");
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
              paginatedCoupons.map((coupon) => {
                const percentUsed = Math.min(
                  100,
                  Math.round((coupon.usageCount / Math.max(1, coupon.usageLimit)) * 100)
                );
                const isCopied = copiedCode === coupon.code;
                const remainingRedemptions = Math.max(0, coupon.usageLimit - coupon.usageCount);

                return (
                  <TR
                    key={coupon.id}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors"
                  >
                    {/* 1. Code & Campaign Name */}
                    <TD className="align-middle">
                      <div className="flex flex-col gap-1 py-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] font-mono text-xs font-bold bg-[var(--admin-surface-2)] text-[var(--admin-primary)] border border-[var(--admin-border-strong)] select-all">
                            {coupon.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(coupon.code)}
                            title="Copy code to clipboard"
                            aria-label={`Copy coupon code ${coupon.code}`}
                            className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--admin-success)]">
                                <Check size={12} />
                                <span>Copied</span>
                              </span>
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                        <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug line-clamp-1">
                          {coupon.campaignName}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {coupon.customerEligibility === "vip_only" && (
                            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--admin-warning-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--admin-warning)]">
                              VIP Atelier
                            </span>
                          )}
                          {coupon.customerEligibility === "first_time" && (
                            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--admin-info-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--admin-primary)]">
                              First Order
                            </span>
                          )}
                          {coupon.customerEligibility === "all" && (
                            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--admin-surface-2)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--admin-text-muted)]">
                              All Shoppers
                            </span>
                          )}
                        </div>
                      </div>
                    </TD>

                    {/* 2. Discount Mechanism */}
                    <TD className="align-middle">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5">
                          {coupon.discountType === "percentage" ? (
                            <span className="font-mono font-bold text-[13px] text-[var(--admin-text-primary)]">
                              {coupon.discountValue}% OFF
                            </span>
                          ) : coupon.discountType === "fixed_amount" ? (
                            <span className="font-mono font-bold text-[13px] text-[var(--admin-text-primary)]">
                              Flat {formatCurrency(coupon.discountValue)} OFF
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-[13px] text-[var(--admin-success)] flex items-center gap-1">
                              <Truck size={14} />
                              <span>Free Shipping</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[var(--admin-text-muted)]">
                          {coupon.maxDiscountCap
                            ? `Max Cap: ${formatCurrency(coupon.maxDiscountCap)}`
                            : coupon.discountType === "free_shipping"
                            ? "Standard Delivery Waiver"
                            : "Order-level discount"}
                        </span>
                      </div>
                    </TD>

                    {/* 3. Cart Constraint (MOV) */}
                    <TD className="align-middle">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-[13px] font-medium text-[var(--admin-text-primary)]">
                          {coupon.minOrderValue > 0 ? (
                            `Min. ${formatCurrency(coupon.minOrderValue)}`
                          ) : (
                            "No Minimum"
                          )}
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)]">
                          {coupon.minOrderValue > 0 ? "Basket threshold" : "Any order value"}
                        </span>
                      </div>
                    </TD>

                    {/* 4. Redemptions & Progress Pacing */}
                    <TD className="align-middle text-center">
                      <div className="flex flex-col items-center gap-1.5 min-w-[140px] max-w-[160px] mx-auto">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--admin-text-primary)]">
                          {coupon.usageCount} / {coupon.usageLimit}{" "}
                          <span className="text-[11px] font-normal text-[var(--admin-text-muted)]">
                            ({percentUsed}%)
                          </span>
                        </span>
                        <div className="w-full h-1.5 bg-[var(--admin-surface-2)] rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              percentUsed >= 90
                                ? "bg-[var(--admin-danger)]"
                                : percentUsed >= 60
                                ? "bg-[var(--admin-warning)]"
                                : "bg-[var(--admin-primary)]"
                            )}
                            style={{ width: `${percentUsed}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--admin-text-faint)]">
                          {remainingRedemptions > 0 ? `${remainingRedemptions} redemptions left` : "Cap reached"}
                        </span>
                      </div>
                    </TD>

                    {/* 5. Savings Granted */}
                    <TD className="align-middle text-right">
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="font-mono font-bold text-[13px] tabular-nums text-[var(--admin-text-primary)]">
                          {formatCurrency(coupon.totalDiscountAmountGranted)}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[var(--admin-text-muted)]">
                          GMV: {formatCurrency(coupon.associatedRevenue)}
                        </span>
                      </div>
                    </TD>

                    {/* 6. Validity Range */}
                    <TD className="align-middle">
                      <div className="flex flex-col text-xs font-mono gap-0.5">
                        <span className="text-[var(--admin-text-primary)] font-medium tabular-nums">
                          {formatDisplayDate(coupon.startDate)}
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)] tabular-nums">
                          Expires {formatDisplayDate(coupon.endDate)}
                        </span>
                      </div>
                    </TD>

                    {/* 7. Status Pill */}
                    <TD className="align-middle text-center">
                      {coupon.status === "active" && (
                        <Badge variant="success" dot>Active</Badge>
                      )}
                      {coupon.status === "scheduled" && (
                        <Badge variant="info" dot>Scheduled</Badge>
                      )}
                      {coupon.status === "paused" && (
                        <Badge variant="warning" dot>Paused</Badge>
                      )}
                      {coupon.status === "exhausted" && (
                        <Badge variant="danger" dot>Exhausted</Badge>
                      )}
                      {coupon.status === "expired" && (
                        <Badge variant="neutral" dot>Expired</Badge>
                      )}
                    </TD>

                    {/* 8. Actions */}
                    <TD className="align-middle text-right">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          aria-label={coupon.status === "active" ? "Pause Campaign" : "Activate Campaign"}
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleStatus(coupon.id)}
                          title={coupon.status === "active" ? "Pause Campaign" : "Activate Campaign"}
                          className="cursor-pointer"
                        >
                          {coupon.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                        </IconButton>
                        <IconButton
                          aria-label="Edit Campaign Details"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenEditDrawer(coupon)}
                          title="Edit Campaign Details"
                          className="cursor-pointer"
                        >
                          <Edit2 size={14} />
                        </IconButton>
                        <IconButton
                          aria-label="Delete Coupon"
                          size="sm"
                          variant="danger"
                          onClick={() => handleDeleteCoupon(coupon.id)}
                          title="Delete Coupon"
                          className="cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </IconButton>
                      </div>
                    </TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>

        {/* ── 5. CLEAN TABLE FOOTER WITH INTEGRATED PAGINATION ─────────── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 px-5 py-3 text-xs">
          <div className="text-[var(--admin-text-muted)]">
            Showing{" "}
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {filteredCoupons.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>
            –
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {Math.min(currentPage * pageSize, filteredCoupons.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
              {filteredCoupons.length}
            </span>{" "}
            campaigns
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

      {/* ── 6. CREATE / EDIT COUPON DRAWER ─────────────────────────────────── */}
      {isDrawerOpen && (
        <Drawer
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          size="lg"
          title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : "Deploy Promotional Coupon"}
          description="Configure campaign mechanics, threshold constraints, audience eligibility, and budget caps."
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
                onClick={handleSaveCoupon}
                className="cursor-pointer"
              >
                {editingCoupon ? "Save Coupon Changes" : "Deploy Promo Code"}
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSaveCoupon} className="space-y-6 text-sm">
            {/* SECTION 1: CAMPAIGN IDENTITY */}
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  1. Campaign Identity &amp; Code
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Required</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Coupon Code *
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    required
                    placeholder="e.g. VEYRO20"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                      }))
                    }
                    className="font-mono font-bold tracking-wider text-sm uppercase"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleGenerateCode}
                    className="gap-1.5 whitespace-nowrap text-xs cursor-pointer"
                  >
                    <RefreshCw size={13} />
                    <span>Auto-Generate</span>
                  </Button>
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                  Customers enter this code at checkout. Uppercase alphanumeric format.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Campaign Title *
                </label>
                <Input
                  required
                  placeholder="e.g. Winter Solstice VIP Preview Drop"
                  value={formData.campaignName}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, campaignName: e.target.value }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1.5">
                  Target Audience Eligibility
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "all" as CustomerEligibility, label: "All Shoppers" },
                    { value: "first_time" as CustomerEligibility, label: "First-Time" },
                    { value: "vip_only" as CustomerEligibility, label: "VIP Atelier" },
                  ].map((tier) => {
                    const isSelected = formData.customerEligibility === tier.value;
                    return (
                      <button
                        key={tier.value}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, customerEligibility: tier.value }))}
                        className={cn(
                          "rounded-[8px] border px-2.5 py-1.5 text-center text-xs font-medium transition-colors cursor-pointer",
                          isSelected
                            ? "border-[var(--admin-primary)] bg-[var(--admin-info-soft)] text-[var(--admin-primary)] font-semibold"
                            : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                        )}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SECTION 2: DISCOUNT MECHANISM & THRESHOLDS */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  2. Discount Mechanism &amp; Thresholds
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Rule Engine</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1.5">
                  Mechanism Type *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { type: "percentage" as CouponDiscountType, label: "Percentage (%)", icon: Percent },
                    { type: "fixed_amount" as CouponDiscountType, label: "Fixed INR (₹)", icon: DollarSign },
                    { type: "free_shipping" as CouponDiscountType, label: "Free Shipping", icon: Truck },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSelected = formData.discountType === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, discountType: item.type }))}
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
                    {formData.discountType === "percentage"
                      ? "Discount Rate (%)"
                      : formData.discountType === "fixed_amount"
                      ? "Flat Savings (₹)"
                      : "Shipping Waiver Value (₹)"}
                  </label>
                  <Input
                    type="number"
                    min="1"
                    required
                    value={formData.discountValue}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        discountValue: Number(e.target.value),
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </div>

                {formData.discountType === "percentage" ? (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Max Discount Cap (₹)
                    </label>
                    <Input
                      type="number"
                      min="50"
                      placeholder="e.g. 500"
                      value={formData.maxDiscountCap}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          maxDiscountCap: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                    <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                      Protects gross margins on high-value carts
                    </span>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Per-Customer Redemption Cap
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={formData.perUserLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          perUserLimit: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                    <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                      Maximum allowed uses per account
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Minimum Order Value (MOV) (₹)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.minOrderValue}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        minOrderValue: Number(e.target.value),
                      }))
                    }
                    className="font-mono text-xs"
                  />
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                    Zero implies no cart minimum required
                  </span>
                </div>

                {formData.discountType === "percentage" && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Per-Customer Redemption Cap
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={formData.perUserLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          perUserLimit: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                    <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                      Maximum allowed uses per account
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 3: USAGE LIMITS & SCHEDULE */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  3. Schedule &amp; Usage Limits
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Budget Control</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Global Redemption Limit
                  </label>
                  <Input
                    type="number"
                    min="1"
                    required
                    value={formData.usageLimit}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        usageLimit: Number(e.target.value),
                      }))
                    }
                    className="font-mono text-xs"
                  />
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 block">
                    Total allowable coupon usages across the store
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1.5">
                    Campaign Initial Status
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { value: "active" as CouponStatus, label: "Active" },
                      { value: "scheduled" as CouponStatus, label: "Scheduled" },
                      { value: "paused" as CouponStatus, label: "Paused" },
                    ].map((st) => {
                      const isSelected = formData.status === st.value;
                      return (
                        <button
                          key={st.value}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, status: st.value }))}
                          className={cn(
                            "rounded-[6px] border px-2 py-1.5 text-center text-xs font-medium transition-colors cursor-pointer",
                            isSelected
                              ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-semibold"
                              : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                          )}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Expiry Date
                  </label>
                  <Input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 4: LIVE STOREFRONT CHECKOUT SIMULATION */}
            <div className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/70 p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text-primary)]">
                  <Sparkles size={14} className="text-[var(--admin-primary)]" />
                  <span>Storefront Checkout Simulation</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                  Based on ₹3,500 Sample Cart
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--admin-text-muted)]">Sample Order Subtotal:</span>
                  <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                    {formatCurrency(sampleCartSubtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-[var(--admin-success)]" />
                    <span className="font-mono font-bold text-[var(--admin-primary)]">
                      {formData.code || "PROMOCODE"}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[var(--admin-success)]">
                    {formData.discountType === "free_shipping"
                      ? "FREE SHIPPING (-₹99)"
                      : `-₹${simulatedDiscount}`}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] font-semibold">
                  <span className="text-[var(--admin-text-primary)]">Simulated Checkout Total:</span>
                  <span className="font-mono text-sm font-bold text-[var(--admin-text-primary)]">
                    {formatCurrency(simulatedCheckoutTotal)}
                  </span>
                </div>

                {formData.minOrderValue > 0 && (
                  <div className="pt-1 text-[11px] text-[var(--admin-text-muted)]">
                    Constraint: Requires minimum cart subtotal of {formatCurrency(formData.minOrderValue)}.
                  </div>
                )}
              </div>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  );
}
