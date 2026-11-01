"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type {
  TopProductItem,
  ProductPerformanceModalProps,
  AllTopProductsModalProps,
} from "@/types/admin";
import { useProducts } from "@/context/ProductsContext";
import { AdminPortal } from "@/components/admin/ui/AdminPortal";
import { AdminIconBadge } from "@/components/admin/AdminIconBadge";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { downloadProductCSV } from "@/utils/adminExports";
import { searchTopProducts } from "@/utils/searchEngine";
import {
  X,
  Star,
  Download,
  ExternalLink,
  IndianRupee,
  Package,
  TrendingUp,
  Percent,
  Boxes,
  Layers,
  ShoppingCart,
  SlidersHorizontal,
  Tag,
  Search,
  ChevronRight,
  Sparkles,
  FileSpreadsheet,
} from "lucide-react";

export const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All Inventory" },
  { value: "in_stock", label: "Healthy Stock (10+)" },
  { value: "low_stock", label: "Low Stock (≤10)" },
];

export const TOP_PRODUCTS_SORT_OPTIONS = [
  { value: "revenue", label: "Sort: Highest Revenue" },
  { value: "units", label: "Sort: Most Units Sold" },
  { value: "margin", label: "Sort: Highest Margin %" },
  { value: "growth", label: "Sort: Fastest Growth" },
];

export function ProductPerformanceModal({
  product,
  onClose,
  orders,
  onUpdateStock,
  onUpdatePrice,
  showToast,
  isNested = false,
}: ProductPerformanceModalProps) {
  const { products: catalogProducts } = useProducts();
  const [activeTab, setActiveTab] = useState<"quick_edit" | "orders">("quick_edit");
  const [stockInput, setStockInput] = useState<number>(product ? product.stock : 0);
  const [priceInput, setPriceInput] = useState<number>(product ? product.unitPrice : 0);
  const [isStockSaving, setIsStockSaving] = useState(false);
  const [isPriceSaving, setIsPriceSaving] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const liveStoreSlug = useMemo(() => {
    if (!product) return "";
    if (product.slug && catalogProducts.some((p) => p.slug === product.slug)) {
      return product.slug;
    }
    if (product.sku) {
      const matchBySku = catalogProducts.find(
        (p) => p.sku && p.sku.toUpperCase() === product.sku.toUpperCase()
      );
      if (matchBySku) return matchBySku.slug;
    }
    if (product.id) {
      const matchById = catalogProducts.find((p) => p.id === product.id);
      if (matchById) return matchById.slug;
    }
    if (product.imageUrl) {
      const matchByImg = catalogProducts.find(
        (p) => p.imageUrl === product.imageUrl || p.secondaryImageUrl === product.imageUrl
      );
      if (matchByImg) return matchByImg.slug;
    }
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

  useEffect(() => {
    if (product) {
      setStockInput(product.stock);
      setPriceInput(product.unitPrice);
      setActiveTab("quick_edit");
    }
  }, [product]);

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
      const vSold = isLast
        ? Math.max(0, product.soldCount - runningSold)
        : Math.round(product.soldCount * weight);
      const vRev = isLast
        ? Math.max(0, product.revenue - runningRev)
        : Math.round(product.revenue * weight);
      runningSold += vSold;
      runningRev += vRev;

      return {
        ...v,
        sold: vSold,
        revenue: vRev,
      };
    });
  }, [product]);

  // Real-time Gross Margin calculation: ((Price - COGS) / Price) * 100
  const simulatedMargin =
    priceInput > 0
      ? Math.round(((priceInput - product.cogs) / priceInput) * 1000) / 10
      : 0;
  const unitProfit = Math.max(0, priceInput - product.cogs);

  const isStockModified = stockInput !== product.stock;
  const isPriceModified = priceInput !== product.unitPrice;

  const handleStockSave = () => {
    setIsStockSaving(true);
    onUpdateStock(product.id, stockInput);
    showToast(`Stock updated to ${stockInput} units for ${product.name}`);
    setTimeout(() => setIsStockSaving(false), 500);
  };

  const handlePriceSave = () => {
    setIsPriceSaving(true);
    onUpdatePrice(product.id, priceInput);
    showToast(
      `Retail price set to ₹${priceInput.toLocaleString("en-IN")} (${simulatedMargin}% gross margin)`
    );
    setTimeout(() => setIsPriceSaving(false), 500);
  };

  const handleSaveAll = () => {
    if (isStockModified) handleStockSave();
    if (isPriceModified) handlePriceSave();
    if (!isStockModified && !isPriceModified) {
      onClose();
    }
  };

  const handleDownloadCSV = () => {
    downloadProductCSV(product);
    showToast(`Performance report downloaded for ${product.name}`);
  };

  const displaySku = product.sku
    ? `#${product.sku.replace("VY-", "83")}`
    : `#8300${product.rank || 1}`;

  return (
    <AdminPortal>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. BACKDROP SCRIM WITH CLICK-OUTSIDE DISMISS                        */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <motion.div
        key="product-performance-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: "easeOut" }}
        className={`fixed inset-0 z-[100010] flex justify-end overflow-hidden ${
          isNested ? "bg-black/40 backdrop-blur-[2px]" : "admin-scrim"
        }`}
        onClick={onClose}
      >
        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* 2. SLIDE-OVER DRAWER (RIGHT-RAIL EXPONENTIAL EASING)               */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <motion.div
          key="product-performance-drawer-card"
          initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          transition={{ duration: shouldReduceMotion ? 0.05 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full sm:w-[480px] lg:w-[520px] max-w-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] shadow-2xl flex flex-col overflow-hidden transform-gpu will-change-transform"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={`Quick edit and performance for ${product.name}`}
        >
          {/* ───────────────────────────────────────────────────────────────── */}
          {/* A. DRAWER HEADER STRIP                                           */}
          {/* ───────────────────────────────────────────────────────────────── */}
          <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="relative w-11 h-11 rounded-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0">
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-bold text-[var(--admin-text-primary)] truncate">
                    {product.name}
                  </h2>
                  {product.rank && (
                    <span className="shrink-0 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star size={9} className="fill-amber-400 text-amber-500" />
                      <span>#{product.rank}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)] mt-0.5 flex-wrap">
                  <span className="font-mono text-[11px] text-[var(--admin-text-primary)]">
                    {displaySku}
                  </span>
                  <span className="text-[var(--admin-text-primary)]/20">•</span>
                  <span>{product.category}</span>
                  <span className="text-[var(--admin-text-primary)]/20">•</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--admin-text-primary)]">
                    <Star size={10} className="fill-amber-400 text-amber-400" />
                    <span>{Number(product.rating || 5.0).toFixed(1)}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Header Actions */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCSV}
                className="p-1.5 rounded-[8px] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                title="Export product performance CSV"
                aria-label="Export CSV"
              >
                <Download size={14} />
              </button>

              <a
                href={`/product/${liveStoreSlug || product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-[8px] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                title="Open live storefront page"
                aria-label="Live Store"
              >
                <ExternalLink size={14} />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-[8px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer ml-1"
                title="Close drawer (Esc)"
                aria-label="Close drawer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* ───────────────────────────────────────────────────────────────── */}
          {/* B. 3-METRIC TELEMETRY STRIP                                       */}
          {/* ───────────────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-3 divide-x divide-[var(--admin-border)] border-b border-[var(--admin-border)] bg-[var(--admin-canvas)]/50 shrink-0">
            <div className="p-3 text-center">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                Gross Revenue
              </div>
              <div className="text-[14px] font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                ₹{product.revenue.toLocaleString("en-IN")}
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                +{product.growth}% vs prev
              </div>
            </div>

            <div className="p-3 text-center">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                Units Sold
              </div>
              <div className="text-[14px] font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                {product.soldCount}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                ~{(product.soldCount / 30).toFixed(1)} / day
              </div>
            </div>

            <div className="p-3 text-center">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                Active Margin
              </div>
              <div className="text-[14px] font-bold text-emerald-600 tabular-nums mt-0.5">
                {product.marginPercent}%
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                ₹{Math.max(0, product.unitPrice - product.cogs)} profit
              </div>
            </div>
          </div>

          {/* ───────────────────────────────────────────────────────────────── */}
          {/* C. NAVIGATION TABS (QUICK EDIT vs ORDERS)                         */}
          {/* ───────────────────────────────────────────────────────────────── */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between shrink-0">
            <div className="inline-flex items-center rounded-[8px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("quick_edit")}
                className={`cursor-pointer rounded-[6px] px-3 py-1 font-semibold transition-all ${
                  activeTab === "quick_edit"
                    ? "bg-[var(--admin-surface)] text-[var(--admin-primary)] shadow-xs"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
                }`}
              >
                Quick Edit &amp; Sizes
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className={`cursor-pointer rounded-[6px] px-3 py-1 font-semibold transition-all ${
                  activeTab === "orders"
                    ? "bg-[var(--admin-surface)] text-[var(--admin-primary)] shadow-xs"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
                }`}
              >
                Recent Orders ({matchingOrders.length})
              </button>
            </div>

            {/* Live Inventory Health Pill */}
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                product.stock <= 5
                  ? "bg-rose-50 text-rose-700 border border-rose-200/80"
                  : product.stock <= 15
                  ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  product.stock <= 5
                    ? "bg-rose-500"
                    : product.stock <= 15
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
              />
              <span>
                {product.stock <= 5
                  ? `Critical: ${product.stock} left`
                  : product.stock <= 15
                  ? `Low Stock (${product.stock})`
                  : `Healthy (${product.stock})`}
              </span>
            </span>
          </div>

          {/* ───────────────────────────────────────────────────────────────── */}
          {/* D. SCROLLABLE TAB CONTENT BODY                                    */}
          {/* ───────────────────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto admin-scroll p-4 sm:p-5 space-y-4">
            {activeTab === "quick_edit" ? (
              <>
                {/* 1. PRICE & LIVE GROSS MARGIN OPTIMIZER */}
                <div className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-[8px] bg-[var(--admin-primary)]/10 text-[var(--admin-primary)] flex items-center justify-center">
                        <Tag size={14} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[var(--admin-text-primary)]">
                          Retail Price &amp; Profit Margin
                        </h3>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          Tune selling price with instant margin recalculation
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                      Unit Cost: <strong className="text-[var(--admin-text-primary)]">₹{product.cogs}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {/* Price Input Field */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-[var(--admin-text-muted)] block">
                        Retail Price (INR)
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs font-semibold text-[var(--admin-text-muted)] select-none">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={product.cogs}
                          step={50}
                          value={priceInput}
                          onChange={(e) =>
                            setPriceInput(Math.max(1, parseInt(e.target.value) || 0))
                          }
                          className="w-full h-9 pl-7 pr-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-xs font-bold text-[var(--admin-text-primary)] outline-none focus:border-[var(--admin-primary)] transition-colors tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Live Margin & Profit Readout */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-[var(--admin-text-muted)] block">
                        Projected Gross Margin
                      </label>
                      <div className="h-9 px-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center justify-between text-xs">
                        <span
                          className={`font-bold tabular-nums ${
                            simulatedMargin >= 50
                              ? "text-emerald-600"
                              : simulatedMargin >= 30
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        >
                          {simulatedMargin}% margin
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)]">
                          +₹{unitProfit} / unit
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Save Price Button */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-[var(--admin-text-faint)]">
                      Formula: ((Price - COGS) / Price) * 100
                    </span>
                    <button
                      type="button"
                      onClick={handlePriceSave}
                      disabled={!isPriceModified || isPriceSaving}
                      className={`cursor-pointer px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        isPriceModified
                          ? "bg-[var(--admin-primary)] text-white hover:bg-[var(--admin-primary-hover)] shadow-xs"
                          : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] cursor-not-allowed"
                      }`}
                    >
                      <span>{isPriceSaving ? "Saving..." : isPriceModified ? "Apply New Price" : "Price Saved"}</span>
                    </button>
                  </div>
                </div>

                {/* 2. WAREHOUSE INVENTORY & STEPPER CONTROLS */}
                <div className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                        <Boxes size={14} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[var(--admin-text-primary)]">
                          Warehouse Stock Count
                        </h3>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          Adjust total on-hand inventory across all sizes
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                      Current: <strong className="text-[var(--admin-text-primary)]">{product.stock} units</strong>
                    </span>
                  </div>

                  {/* Stepper Input Row */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStockInput((s) => Math.max(0, s - 10))}
                      className="cursor-pointer h-9 px-2.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
                      title="Decrease by 10"
                    >
                      -10
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockInput((s) => Math.max(0, s - 1))}
                      className="cursor-pointer h-9 px-2.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
                      title="Decrease by 1"
                    >
                      -1
                    </button>

                    <input
                      type="number"
                      min={0}
                      value={stockInput}
                      onChange={(e) => setStockInput(Math.max(0, parseInt(e.target.value) || 0))}
                      className="flex-1 h-9 px-3 text-center rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-xs font-bold text-[var(--admin-text-primary)] outline-none focus:border-[var(--admin-primary)] transition-colors tabular-nums"
                    />

                    <button
                      type="button"
                      onClick={() => setStockInput((s) => s + 1)}
                      className="cursor-pointer h-9 px-2.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
                      title="Increase by 1"
                    >
                      +1
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockInput((s) => s + 10)}
                      className="cursor-pointer h-9 px-2.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
                      title="Increase by 10"
                    >
                      +10
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockInput((s) => s + 25)}
                      className="cursor-pointer h-9 px-2.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
                      title="Increase by 25"
                    >
                      +25
                    </button>
                  </div>

                  {/* Stock Save Row */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[var(--admin-text-muted)]">
                      {stockInput <= 10 ? (
                        <span className="text-amber-600 font-semibold">
                          ⚠️ Below low-stock threshold (10 units)
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-medium">
                          ✓ Sufficient inventory level
                        </span>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={handleStockSave}
                      disabled={!isStockModified || isStockSaving}
                      className={`cursor-pointer px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        isStockModified
                          ? "bg-[var(--admin-primary)] text-white hover:bg-[var(--admin-primary-hover)] shadow-xs"
                          : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] cursor-not-allowed"
                      }`}
                    >
                      <span>{isStockSaving ? "Saving..." : isStockModified ? "Update Stock" : "Stock Synced"}</span>
                    </button>
                  </div>
                </div>

                {/* 3. SIZE & VARIANT BREAKDOWN MATRIX */}
                <div className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] overflow-hidden shadow-xs">
                  <div className="p-3.5 px-4 bg-[var(--admin-canvas)]/40 border-b border-[var(--admin-border)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers size={14} className="text-[var(--admin-text-muted)]" />
                      <h3 className="text-xs font-bold text-[var(--admin-text-primary)]">
                        Size &amp; Variant Breakdown
                      </h3>
                    </div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">
                      {activeVariants.length} active variations
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)] tracking-wider bg-[var(--admin-canvas)]/30">
                          <th className="py-2.5 px-4">Size</th>
                          <th className="py-2.5 px-3 text-right">Share</th>
                          <th className="py-2.5 px-3 text-right">Sold</th>
                          <th className="py-2.5 px-3 text-right">Revenue</th>
                          <th className="py-2.5 px-4 text-right">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--admin-border)]">
                        {(() => {
                          const totalUnits = activeVariants.reduce((acc, curr) => acc + curr.sold, 0);
                          return activeVariants.map((v) => {
                            const share = totalUnits > 0 ? Math.round((v.sold / totalUnits) * 100) : 0;
                            const isLow = v.stock <= 3;
                            const isMed = v.stock <= 6;
                            return (
                              <tr key={v.size} className="hover:bg-[var(--admin-surface-2)]/60 transition-colors">
                                <td className="py-2.5 px-4 font-semibold text-[var(--admin-text-primary)]">
                                  <div className="flex items-center gap-1.5">
                                    <span>{v.size}</span>
                                    {v.isBestseller && (
                                      <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.2 rounded-full">
                                        Top
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right text-[11px] text-[var(--admin-text-muted)] tabular-nums">
                                  {share}%
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-[var(--admin-text-primary)] tabular-nums">
                                  {v.sold}
                                </td>
                                <td className="py-2.5 px-3 text-right font-semibold text-[var(--admin-text-primary)] tabular-nums">
                                  ₹{v.revenue.toLocaleString("en-IN")}
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums">
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        isLow ? "bg-rose-500" : isMed ? "bg-amber-500" : "bg-emerald-500"
                                      }`}
                                    />
                                    <span className={isLow ? "text-rose-600" : "text-[var(--admin-text-muted)]"}>
                                      {v.stock}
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
                </div>
              </>
            ) : (
              /* RECENT ORDERS TAB */
              <div className="space-y-2.5">
                {matchingOrders.length > 0 ? (
                  matchingOrders.map((order) => {
                    const customerCity =
                      order.shippingAddress?.address?.split(",")?.slice(-2)?.[0]?.trim() || "Chennai";
                    return (
                      <div
                        key={order.id}
                        className="p-3 px-3.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-border-strong)] transition-colors flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[var(--admin-text-primary)]">
                              {order.id}
                            </span>
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {order.date}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                order.status === "Delivered"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : order.status === "Shipped"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 truncate">
                            Customer:{" "}
                            <strong className="text-[var(--admin-text-primary)] font-medium">
                              {order.shippingAddress?.name || "Verified Customer"}
                            </strong>{" "}
                            ({customerCity})
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-bold text-[var(--admin-text-primary)] tabular-nums">
                            ₹{order.total.toLocaleString("en-IN")}
                          </div>
                          <Link
                            href={`/orders/${order.id}`}
                            target="_blank"
                            className="inline-block mt-1 text-[11px] font-semibold text-[var(--admin-primary)] hover:underline"
                          >
                            Inspect →
                          </Link>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 px-6 text-center rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex flex-col items-center justify-center">
                    <div className="h-10 w-10 rounded-[10px] bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-text-muted)] mb-2">
                      <Package size={18} />
                    </div>
                    <p className="text-xs font-semibold text-[var(--admin-text-primary)]">
                      No active orders in current live batch
                    </p>
                    <p className="text-[11px] text-[var(--admin-text-muted)] max-w-xs mt-1">
                      Lifetime fulfilled: {product.soldCount} units. New storefront transactions will appear here automatically.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ───────────────────────────────────────────────────────────────── */}
          {/* E. STICKY FOOTER ACTION BAR                                       */}
          {/* ───────────────────────────────────────────────────────────────── */}
          <div className="p-3.5 px-4 sm:px-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] text-[var(--admin-text-muted)]">
              Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--admin-surface-2)] border border-[var(--admin-border)] font-mono text-[10px]">Esc</kbd> to close
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer h-9 px-3.5 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                className="cursor-pointer h-9 px-4 rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-white text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
              >
                <span>{isStockModified || isPriceModified ? "Save All Changes" : "Done"}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AdminPortal>
  );
}

export function AllTopProductsModal({
  isOpen,
  onClose,
  products,
  onSelectProduct,
  onExportAllCSV,
  timeframe,
  metric,
  isInspecting = false,
}: AllTopProductsModalProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock">("all");
  const [sortBy, setSortBy] = useState<"revenue" | "units" | "margin" | "growth">("revenue");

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
  const avgMargin =
    filtered.length > 0
      ? Math.round(
          (filtered.reduce((acc, p) => acc + p.marginPercent, 0) / filtered.length) * 10
        ) / 10
      : 0;

  if (!isOpen) return null;

  return (
    <AdminPortal>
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
            <div className="relative flex-1 min-w-[280px] max-w-md">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product name, SKU, category..."
                className="w-full h-10 pl-10 pr-3 bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border-strong)] text-xs sm:text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-primary)] transition-colors"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {["all", "T-Shirts", "Shoes", "Watches"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`h-9 px-4 rounded-[8px] text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center justify-center ${
                    categoryFilter === cat
                      ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                  }`}
                >
                  {cat === "all" ? "All Categories" : cat}
                </button>
              ))}
            </div>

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
            <table
              className="w-full text-left text-xs sm:text-[13px] [border-collapse:separate] [border-spacing:0]"
              style={{ borderCollapse: "separate", borderSpacing: 0 }}
            >
              <thead className="text-[var(--admin-text-muted)] font-bold text-[11px] sm:text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 pl-6 pr-3 w-16 text-center">
                    Rank
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 min-w-[280px]">
                    Product
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-28">
                    Category
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-center w-28">
                    Units Sold
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-right w-28">
                    Price
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 text-right w-36">
                    Total Revenue
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 text-center w-24">
                    Margin
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 text-center w-32">
                    Stock
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 pl-3 pr-6 text-center w-28">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filtered.map((item, idx) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectProduct(item)}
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
                        <ChevronRight
                          size={13}
                          className="transition-transform group-hover:translate-x-0.5 text-[var(--admin-text-faint)] group-hover:text-[var(--admin-text-primary)]"
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer KPI Summary Bar */}
          <div className="p-4 sm:p-5 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-6 sm:gap-8">
              <div>
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Filtered Revenue
                </div>
                <div className="text-[16px] sm:text-[20px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                  ₹{totalRev.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

              <div>
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Total Volume
                </div>
                <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                  {totalUnits.toLocaleString("en-IN")}{" "}
                  <span className="text-xs font-normal text-[var(--admin-text-muted)] font-sans">
                    items
                  </span>
                </div>
              </div>

              <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

              <div>
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Average Margin
                </div>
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
                className="h-10 px-5 rounded-[12px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-[var(--admin-on-primary)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AdminPortal>
  );
}
