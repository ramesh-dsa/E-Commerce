"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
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
  AlertTriangle,
  ArrowRight,
  Shirt,
  Watch,
  ShieldCheck,
  Check,
  Calculator,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import {
  PageHeader,
  StatCard,
  Toolbar,
  Tabs,
  Badge,
  Button,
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
  const [bundles, setBundles] = useState<BundleRule[]>(DEFAULT_BUNDLES);
  const [isHydrated, setIsHydrated] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<ScopeTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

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
    setIsHydrated(true);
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

  // Filtered bundle list
  const filteredBundles = useMemo(() => {
    let list = [...bundles];

    // Scope filter
    if (scopeFilter === "PAUSED") {
      list = list.filter((b) => b.status === "paused");
    } else if (scopeFilter !== "ALL") {
      list = list.filter((b) => b.categoryScope.includes(scopeFilter));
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
  }, [bundles, scopeFilter, searchQuery]);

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
    <div className="space-y-6 pb-16">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Merchandising &amp; Volume Acceleration"
        title="Bundle Rules &amp; Tiered Volume Pricing"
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

      {/* ── STATCARDS ──────────────────────────────────────────────────── */}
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

      {/* ── TOOLBAR / FILTERS ─────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <Tabs
            items={SCOPE_TABS}
            value={scopeFilter}
            onValueChange={(val) => setScopeFilter(val as ScopeTab)}
            ariaLabel="Bundle Scope Filter"
          />
          <div className="flex items-center gap-1.5 text-xs text-[var(--admin-text-muted)]">
            <Sparkles size={13} className="text-amber-500" />
            <span>Formulas apply automatically at checkout</span>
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

      {/* ── BUNDLE RULES MASTER TABLE ──────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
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

        <Table>
          <THead>
            <TR>
              <TH>Bundle Formula &amp; Storefront Badge</TH>
              <TH>Pricing Formula &amp; Trigger</TH>
              <TH>Category Scope</TH>
              <TH className="text-right">Orders &amp; Units</TH>
              <TH className="text-right">Gross GMV Unlocked</TH>
              <TH className="text-right">Realized Margin</TH>
              <TH className="text-center">Cart Auto-Apply</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {filteredBundles.length === 0 ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                  No bundle rules found matching your filter criteria.
                </TD>
              </TR>
            ) : (
              filteredBundles.map((bundle) => {
                const isHealthyMargin = bundle.avgGrossMarginPercent >= 50.0;
                return (
                  <TR
                    key={bundle.id}
                    className="hover:bg-[var(--admin-surface-hover)] transition-colors"
                  >
                    {/* Formula Name & Storefront Badge */}
                    <TD>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold text-[var(--admin-text-primary)]">
                          {bundle.name}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {bundle.storefrontBadge}
                          </span>
                        </div>
                      </div>
                    </TD>

                    {/* Pricing Formula & Trigger */}
                    <TD>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-[var(--admin-text-primary)] font-mono">
                          {bundle.bundleType === "fixed_price"
                            ? `Fixed ${formatCurrency(bundle.fixedPrice || 0)}`
                            : bundle.bundleType === "volume_discount"
                            ? `${bundle.discountPercent}% OFF Total`
                            : "Complimentary Accessory"}
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                          Trigger: Every {bundle.minQuantity} qualifying items
                        </span>
                      </div>
                    </TD>

                    {/* Category Scope */}
                    <TD>
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
                        {bundle.categoryScope}
                      </span>
                    </TD>

                    {/* Orders & Units */}
                    <TD className="text-right">
                      <div className="font-mono text-xs font-bold text-[var(--admin-text-primary)]">
                        {bundle.unitsSold.toLocaleString("en-IN")}{" "}
                        <span className="text-[10px] text-[var(--admin-text-muted)] font-sans">
                          pcs
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">
                        {bundle.ordersCount} orders
                      </div>
                    </TD>

                    {/* Gross GMV Unlocked */}
                    <TD className="text-right">
                      <div className="font-mono text-xs font-bold text-[var(--admin-text-primary)]">
                        {formatCurrency(bundle.totalGmv)}
                      </div>
                      <div className="text-[10px] text-emerald-600 font-mono">
                        Saved: {formatCurrency(bundle.totalDiscountGranted)}
                      </div>
                    </TD>

                    {/* Realized Margin */}
                    <TD className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                          isHealthyMargin
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {bundle.avgGrossMarginPercent.toFixed(1)}%
                      </span>
                    </TD>

                    {/* Auto-Apply Chip */}
                    <TD className="text-center">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 size={13} />
                        <span>Enabled</span>
                      </span>
                    </TD>

                    {/* Actions */}
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(bundle.id)}
                          title={bundle.status === "active" ? "Pause Bundle" : "Activate Bundle"}
                          className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          {bundle.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditDrawer(bundle)}
                          title="Edit Bundle Details"
                          className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBundle(bundle.id)}
                          title="Delete Bundle"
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

      {/* ── CONFIGURE BUNDLE DRAWER ─────────────────────────────────────── */}
      {isDrawerOpen && (
        <Drawer
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          size="lg"
          title={editingBundle ? `Edit Bundle: ${editingBundle.name}` : "Configure New Bundle Formula"}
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
                {editingBundle ? "Save Formula" : "Deploy Bundle Algorithm"}
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSaveBundle} className="space-y-5 text-sm">
            {/* Rule Name */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Internal Bundle Name *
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

            {/* Storefront Marketing Badge */}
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
              />
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                Displays on product cards, cart drawers, and promotional banner flips.
              </p>
            </div>

            {/* Bundle Mechanism Tabs */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-2">
                Bundle Pricing Formula *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, bundleType: "fixed_price" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.bundleType === "fixed_price"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <DollarSign size={16} className="mb-1" />
                  <span>Fixed Package Price</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, bundleType: "volume_discount" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.bundleType === "volume_discount"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <Percent size={16} className="mb-1" />
                  <span>Volume Tier % OFF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, bundleType: "free_gift_add_on" }))
                  }
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    formData.bundleType === "free_gift_add_on"
                      ? "border-[var(--admin-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-bold"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)]"
                  }`}
                >
                  <Gift size={16} className="mb-1" />
                  <span>Free Add-on Item</span>
                </button>
              </div>
            </div>

            {/* Scope & Quantity Threshold */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Target Category Scope
                </label>
                <select
                  value={formData.categoryScope}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, categoryScope: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="Clothing (T-Shirts)">Clothing (All T-Shirts)</option>
                  <option value="Clothing (Oversized)">Clothing (Oversized Only)</option>
                  <option value="Footwear">Footwear &amp; Shoes</option>
                  <option value="Watches">Watches &amp; Horology</option>
                  <option value="All Categories">Entire Atelier Catalog</option>
                </select>
              </div>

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
                  className="font-mono"
                />
              </div>
            </div>

            {/* Pricing Formula Inputs */}
            {formData.bundleType === "fixed_price" && (
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Fixed Package Price (₹) for {formData.minQuantity} items *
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
                  className="font-mono"
                />
                <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">
                  Example: 3 T-Shirts at ₹1,199 total (saving up to ₹2,398)
                </span>
              </div>
            )}

            {formData.bundleType === "volume_discount" && (
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Volume Discount Rate (%) on {formData.minQuantity}+ items *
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
                  className="font-mono"
                />
              </div>
            )}

            {/* Real-Time Margin Safety Simulation */}
            <div className="p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  <Calculator size={14} className="text-[var(--admin-primary)]" />
                  <span>Realized Margin Safety Check</span>
                </div>
                <span
                  className={`font-mono font-bold text-xs px-2 py-0.5 rounded ${
                    simulatedMargin >= 50
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {simulatedMargin.toFixed(1)}% Realized Margin
                </span>
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                Based on Tirupur mill direct factory manufacturing costs (~₹380/garment), this package yields{" "}
                <strong className="text-[var(--admin-text-primary)]">
                  {formatCurrency(
                    ((formData.fixedPrice || 1199) - 380 * formData.minQuantity)
                  )}
                </strong>{" "}
                gross cash contribution per bundle sold.
              </p>
            </div>

            {/* Live Storefront Cart Preview */}
            <div className="p-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider mb-2">
                <Sparkles size={14} className="text-amber-500" />
                <span>Storefront Cart Dynamic Progress Banner</span>
              </div>
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-900">
                    {formData.storefrontBadge || "BUNDLE DEAL"}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700">AUTO-APPLIED</span>
                </div>
                <p className="text-[11px] text-neutral-600">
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
