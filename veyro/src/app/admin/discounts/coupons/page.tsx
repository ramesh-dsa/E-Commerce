"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Tag,
  Plus,
  Download,
  Copy,
  Check,
  Percent,
  Truck,
  DollarSign,
  Calendar,
  AlertCircle,
  Pause,
  Play,
  Trash2,
  Edit2,
  Search,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Clock,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useUser, type OrderRecord } from "@/context/UserContext";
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

type StatusTab = "ALL" | "active" | "scheduled" | "exhausted" | "paused";

const STATUS_TABS = [
  { value: "ALL", label: "All Campaigns" },
  { value: "active", label: "Active Live" },
  { value: "scheduled", label: "Scheduled" },
  { value: "paused", label: "Paused" },
  { value: "exhausted", label: "Exhausted" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function ActiveCouponsPage() {
  const { orders } = useUser();
  const [coupons, setCoupons] = useState<CouponRule[]>(DEFAULT_COUPONS);
  const [isHydrated, setIsHydrated] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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
    setIsHydrated(true);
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

  return (
    <div className="space-y-6 pb-16">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Commercial Promotions &amp; Campaigns"
        title="Active Coupons &amp; Promo Engine"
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

      {/* ── STATCARDS ──────────────────────────────────────────────────── */}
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

      {/* ── TOOLBAR / FILTERS ─────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <Tabs
            items={STATUS_TABS}
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val as StatusTab)}
            ariaLabel="Coupon status filter"
          />
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--admin-text-faint)]">
              Discount Type:
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
            >
              <option value="ALL">All Mechanisms</option>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed_amount">Fixed Amount (₹)</option>
              <option value="free_shipping">Free Shipping</option>
            </select>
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

      {/* ── COUPONS MASTER TABLE ───────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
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

        <Table>
          <THead>
            <TR>
              <TH>Coupon Code &amp; Campaign</TH>
              <TH>Discount Mechanic</TH>
              <TH>Cart Constraint</TH>
              <TH className="text-center">Redemptions &amp; Cap</TH>
              <TH className="text-right">Savings Granted</TH>
              <TH>Validity Range</TH>
              <TH className="text-center">Status</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {filteredCoupons.length === 0 ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                  No promotional coupons found matching your filter criteria.
                </TD>
              </TR>
            ) : (
              filteredCoupons.map((coupon) => {
                const percentUsed = Math.min(
                  100,
                  Math.round((coupon.usageCount / Math.max(1, coupon.usageLimit)) * 100)
                );
                const isCopied = copiedCode === coupon.code;

                return (
                  <TR
                    key={coupon.id}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors"
                  >
                    {/* Code & Campaign Name */}
                    <TD>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-[var(--admin-surface-2)] text-[var(--admin-primary)] border border-[var(--admin-border)] select-all">
                            {coupon.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(coupon.code)}
                            title="Copy code to clipboard"
                            className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <span className="flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600">
                                <Check size={12} />
                                <span>Copied</span>
                              </span>
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                        <span className="text-xs font-medium text-[var(--admin-text-primary)]">
                          {coupon.campaignName}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-medium uppercase ${
                              coupon.customerEligibility === "vip_only"
                                ? "bg-amber-100 text-amber-800"
                                : coupon.customerEligibility === "first_time"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-neutral-100 text-neutral-700"
                            }`}
                          >
                            {coupon.customerEligibility === "vip_only"
                              ? "VIP Atelier"
                              : coupon.customerEligibility === "first_time"
                              ? "First Order"
                              : "All Shoppers"}
                          </span>
                        </div>
                      </div>
                    </TD>

                    {/* Discount Mechanism */}
                    <TD>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          {coupon.discountType === "percentage" ? (
                            <span className="font-mono font-bold text-xs text-[var(--admin-text-primary)]">
                              {coupon.discountValue}% OFF
                            </span>
                          ) : coupon.discountType === "fixed_amount" ? (
                            <span className="font-mono font-bold text-xs text-[var(--admin-text-primary)]">
                              Flat {formatCurrency(coupon.discountValue)} OFF
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-xs text-emerald-700 flex items-center gap-1">
                              <Truck size={13} />
                              <span>Free Shipping</span>
                            </span>
                          )}
                        </div>
                        {coupon.maxDiscountCap && (
                          <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                            Max Cap: {formatCurrency(coupon.maxDiscountCap)}
                          </span>
                        )}
                      </div>
                    </TD>

                    {/* Cart Constraint (MOV) */}
                    <TD>
                      <span className="font-mono text-xs text-[var(--admin-text-primary)]">
                        {coupon.minOrderValue > 0 ? (
                          `Min. ${formatCurrency(coupon.minOrderValue)}`
                        ) : (
                          <span className="text-[var(--admin-text-muted)] font-sans">No Minimum</span>
                        )}
                      </span>
                    </TD>

                    {/* Redemptions & Progress Pacing */}
                    <TD className="text-center">
                      <div className="flex flex-col items-center gap-1 min-w-[120px]">
                        <span className="font-mono text-xs font-medium text-[var(--admin-text-primary)]">
                          {coupon.usageCount} / {coupon.usageLimit}{" "}
                          <span className="text-[10px] text-[var(--admin-text-muted)]">
                            ({percentUsed}%)
                          </span>
                        </span>
                        <div className="w-24 h-1.5 bg-[var(--admin-surface-3)] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              percentUsed >= 90
                                ? "bg-rose-500"
                                : percentUsed >= 60
                                ? "bg-amber-500"
                                : "bg-[var(--admin-primary)]"
                            }`}
                            style={{ width: `${percentUsed}%` }}
                          />
                        </div>
                      </div>
                    </TD>

                    {/* Savings Granted */}
                    <TD className="text-right">
                      <div className="font-mono font-bold text-xs text-[var(--admin-text-primary)]">
                        {formatCurrency(coupon.totalDiscountAmountGranted)}
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        GMV: {formatCurrency(coupon.associatedRevenue)}
                      </div>
                    </TD>

                    {/* Validity Range */}
                    <TD>
                      <div className="flex flex-col text-xs text-[var(--admin-text-muted)] font-mono">
                        <span>{coupon.startDate}</span>
                        <span className="text-[10px] text-[var(--admin-text-faint)]">to</span>
                        <span className="text-[var(--admin-text-primary)] font-medium">
                          {coupon.endDate}
                        </span>
                      </div>
                    </TD>

                    {/* Status Pill */}
                    <TD className="text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          coupon.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : coupon.status === "scheduled"
                            ? "bg-blue-100 text-blue-800"
                            : coupon.status === "paused"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-neutral-200 text-neutral-800"
                        }`}
                      >
                        {coupon.status.toUpperCase()}
                      </span>
                    </TD>

                    {/* Actions */}
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(coupon.id)}
                          title={coupon.status === "active" ? "Pause Campaign" : "Activate Campaign"}
                          className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          {coupon.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditDrawer(coupon)}
                          title="Edit Campaign Details"
                          className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(coupon.id)}
                          title="Delete Coupon"
                          className="p-1 rounded text-[var(--admin-text-muted)] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>
      </div>

      {/* ── CREATE / EDIT COUPON DRAWER ─────────────────────────────────── */}
      {isDrawerOpen && (
        <Drawer
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          size="lg"
          title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : "Deploy New Promo Campaign"}
          description="Configure discount mechanics, eligibility, minimum order value constraints, and budget caps."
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
                {editingCoupon ? "Save Changes" : "Deploy Promo Code"}
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSaveCoupon} className="space-y-5 text-sm">
            {/* Promo Code & Auto-generator */}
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
                  className="gap-1 whitespace-nowrap text-xs cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Generate</span>
                </Button>
              </div>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                Customers enter this code at checkout. Uppercase alphanumeric only.
              </p>
            </div>

            {/* Campaign Name */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Internal Campaign Name *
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

            {/* Discount Type Radio / Tabs */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-2">
                Discount Mechanism *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, discountType: "percentage" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.discountType === "percentage"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <Percent size={16} className="mb-1" />
                  <span>Percentage %</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, discountType: "fixed_amount" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.discountType === "fixed_amount"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <DollarSign size={16} className="mb-1" />
                  <span>Fixed INR (₹)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, discountType: "free_shipping" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.discountType === "free_shipping"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <Truck size={16} className="mb-1" />
                  <span>Free Shipping</span>
                </button>
              </div>
            </div>

            {/* Discount Value & Max Cap */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  {formData.discountType === "percentage"
                    ? "Discount Rate (%)"
                    : formData.discountType === "fixed_amount"
                    ? "Flat Discount (₹)"
                    : "Waiver Value (₹)"}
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
                  className="font-mono"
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
                    className="font-mono"
                  />
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">
                    Protects margins on large orders
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Minimum Order Value (MOV)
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
                    className="font-mono"
                  />
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">
                    Zero means no cart minimum required
                  </span>
                </div>
              )}
            </div>

            {/* If percentage was chosen, show MOV here */}
            {formData.discountType === "percentage" && (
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
                  className="font-mono"
                />
              </div>
            )}

            {/* Usage Limits & Customer Tier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Global Redemption Cap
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
                  className="font-mono"
                />
                <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">
                  Total uses across all shoppers
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Audience Eligibility
                </label>
                <select
                  value={formData.customerEligibility}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      customerEligibility: e.target.value as CustomerEligibility,
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="all">All Shoppers (Public)</option>
                  <option value="first_time">First-Time Buyers Only</option>
                  <option value="vip_only">VIP Atelier Members Only</option>
                </select>
              </div>
            </div>

            {/* Start and End Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Launch Date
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

            {/* Live Checkout Preview Card */}
            <div className="p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider mb-2">
                <Sparkles size={14} className="text-amber-500" />
                <span>Storefront Customer Checkout Preview</span>
              </div>
              <div className="p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span className="font-mono font-bold text-xs text-[var(--admin-primary)]">
                      {formData.code || "PROMOCODE"}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600">
                    {formData.discountType === "percentage"
                      ? `${formData.discountValue}% OFF APPLIED`
                      : formData.discountType === "fixed_amount"
                      ? `₹${formData.discountValue} OFF APPLIED`
                      : "FREE EXPRESS DELIVERY"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {formData.campaignName || "Special promotional privilege applied to basket"}
                </p>
                {formData.minOrderValue > 0 && (
                  <p className="text-[10px] text-[var(--admin-text-faint)]">
                    Valid on orders above {formatCurrency(formData.minOrderValue)}
                  </p>
                )}
              </div>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  );
}
