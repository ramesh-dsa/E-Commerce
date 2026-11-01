"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Eye,
  ArrowLeft,
  Copy,
  Check,
  Printer,
  X,
  IndianRupee,
  Package,
  Boxes,
  Clock,
  ShieldCheck,
  ShoppingCart,
  ExternalLink,
  CreditCard,
  FileText,
  User,
  Phone,
  MessageSquare,
  MapPin,
  Truck,
  RotateCw,
  CheckCircle2,
  PackageCheck,
  Sparkles,
  PhoneCall,
  RefreshCw,
  XCircle,
  FileSpreadsheet,
  Search,
  ChevronRight,
  Download,
} from "lucide-react";

import type { OrderRecord, OrderStatus } from "@/types";
import type {
  OrderDeepInspectionModalProps,
  AllOrdersManagerModalProps,
} from "@/types/admin";
import { AdminPortal, StatusPill, getCustomerAvatar, cn } from "@/components/admin/ui";
import { AdminIconBadge } from "@/components/admin/AdminIconBadge";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { searchOrders } from "@/utils/searchEngine";
import {
  printOrDownloadOrderSlip,
  downloadAllOrdersCSV,
} from "@/utils/adminExports";

export const RECENT_ORDERS_SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "highest", label: "Amount: High to Low" },
  { value: "lowest", label: "Amount: Low to High" },
];

// ─── ORDER DEEP INSPECTION MODAL COMPONENT ───────────────────────────────────

export function OrderDeepInspectionModal({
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
      const savedNote =
        localStorage.getItem(`veyro_order_note_${order.id}`) || "";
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
  const cleanPhone = (currentOrder.shippingAddress?.phone || "").replace(
    /[^0-9]/g,
    ""
  );
  const totalUnits = (currentOrder.items || []).reduce(
    (acc, it) => acc + (it.quantity || 1),
    0
  );

  const formatPaymentMethod = (pm?: string) => {
    if (!pm) return "Prepaid";
    const clean = pm.trim();
    if (clean.toLowerCase() === "upi") return "UPI";
    if (clean.toLowerCase() === "cod") return "Cash on Delivery";
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  };

  const handleStatusChange = (newStatus: OrderStatus) => {
    if (onUpdateStatus) {
      onUpdateStatus(currentOrder.id, newStatus);
    }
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
    showToast(
      `Order #${currentOrder.id} status changed to ${newStatus}`,
      "success"
    );
  };

  const handleSaveNote = () => {
    try {
      localStorage.setItem(`veyro_order_note_${currentOrder.id}`, adminNote);
      showToast(
        `Staff note saved for #${currentOrder.id}`,
        "success"
      );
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

  const shouldReduceMotion = useReducedMotion();

  const content = (
    <motion.div
      key="order-inspection-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: "easeOut" }}
      className={cn(
        "fixed inset-0 z-[100010] flex justify-end overflow-hidden",
        isNested ? "bg-black/40 backdrop-blur-[2px]" : "admin-scrim"
      )}
      onClick={onClose}
    >
      <motion.div
        key="order-inspection-drawer-card"
        initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="h-full w-full sm:w-[580px] lg:w-[680px] max-w-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] shadow-2xl flex flex-col overflow-hidden transform-gpu will-change-transform"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Order details for #${currentOrder.id}`}
      >
        {/* ─── 1. TOP HEADER STRIP ─── */}
        <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-[10px] bg-[var(--admin-primary)]/10 text-[var(--admin-primary)] flex items-center justify-center shrink-0 border border-[var(--admin-primary)]/15">
              <PackageCheck size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[var(--admin-text-muted)] font-mono">
                  Order Details
                </span>
                <span className="text-[12px] font-mono font-bold text-[var(--admin-text-primary)]">
                  #{currentOrder.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                  title="Copy Order ID"
                >
                  {isCopied ? (
                    <Check size={13} className="text-[var(--admin-success)]" />
                  ) : (
                    <Copy size={13} />
                  )}
                </button>
              </div>
              <h2 className="text-[15px] sm:text-[16px] font-bold text-[var(--admin-text-primary)] tracking-tight truncate">
                {customerName}&apos;s Order
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => printOrDownloadOrderSlip(currentOrder)}
              className="cursor-pointer h-8 px-3 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs"
              title="Print official packing slip & tax invoice"
            >
              <Printer size={13} className="text-[var(--admin-text-muted)]" />
              <span className="hidden sm:inline">Print Slip</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
              title="Close drawer (Esc)"
              aria-label="Close drawer"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* ─── 2. HERO TELEMETRY KPI STRIP ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 sm:p-4 bg-[var(--admin-canvas)]/40 border-b border-[var(--admin-border)] shrink-0">
          <div className="bg-[var(--admin-surface)] p-3 rounded-[10px] border border-[var(--admin-border)]">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--admin-text-muted)] block">
              Gross Total
            </span>
            <div className="text-[15px] font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
              ₹{currentOrder.total.toLocaleString("en-IN")}
            </div>
            <span className="text-[11px] text-[var(--admin-text-muted)] font-medium truncate block mt-0.5">
              {formatPaymentMethod(currentOrder.paymentMethod)}
            </span>
          </div>

          <div className="bg-[var(--admin-surface)] p-3 rounded-[10px] border border-[var(--admin-border)]">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--admin-text-muted)] block">
              Fulfillment
            </span>
            <div className="mt-1">
              <StatusPill status={currentOrder.status} />
            </div>
            <span className="text-[11px] text-[var(--admin-text-muted)] font-medium truncate block mt-1">
              {currentOrder.estimatedDelivery || "Standard Delivery"}
            </span>
          </div>

          <div className="bg-[var(--admin-surface)] p-3 rounded-[10px] border border-[var(--admin-border)]">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--admin-text-muted)] block">
              Package
            </span>
            <div className="text-[15px] font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
              {(() => {
                const count = currentOrder.itemsCount || currentOrder.items?.length || 1;
                return `${count} ${count === 1 ? "Product" : "Products"}`;
              })()}
            </div>
            <span className="text-[11px] text-[var(--admin-text-muted)] font-medium truncate block mt-0.5">
              {totalUnits} physical units
            </span>
          </div>

          <div className="bg-[var(--admin-surface)] p-3 rounded-[10px] border border-[var(--admin-border)]">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--admin-text-muted)] block">
              Order Date
            </span>
            <div className="text-[13px] font-bold text-[var(--admin-text-primary)] truncate mt-1">
              {currentOrder.date}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-0.5">
              <ShieldCheck size={12} className="shrink-0" />
              <span>Verified Buyer</span>
            </div>
          </div>
        </div>

        {/* ─── 3. SCROLLABLE DRAWER BODY ─── */}
        <div className="flex-1 overflow-y-auto admin-scroll p-4 sm:p-5 space-y-4 bg-[var(--admin-surface)]">
          {/* A. Status Pipeline Stepper & Actions */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <Truck size={14} className="text-[var(--admin-primary)]" />
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Fulfillment Journey
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                Status: {currentOrder.status}
              </span>
            </div>

            {currentOrder.status === "Cancelled" ? (
              <div className="p-3 rounded-[10px] bg-rose-50 border border-rose-200/80 flex items-center justify-between text-xs text-rose-700">
                <div className="flex items-center gap-2 font-semibold">
                  <XCircle size={15} />
                  <span>Order Cancelled</span>
                </div>
                <span className="text-[11px] text-rose-500 font-medium">
                  Fulfillment Terminated
                </span>
              </div>
            ) : (
              <div className="mb-4">
                {(() => {
                  const statusLower = currentOrder.status.toLowerCase();
                  let activeIdx = 0;
                  if (statusLower.includes("deliver") || statusLower.includes("return")) {
                    activeIdx = 3;
                  } else if (statusLower.includes("ship") || statusLower.includes("out for")) {
                    activeIdx = 2;
                  } else if (statusLower.includes("process") || statusLower.includes("pack")) {
                    activeIdx = 1;
                  } else {
                    activeIdx = 0;
                  }

                  return (
                    <div className="grid grid-cols-4 gap-1 relative items-start pt-1">
                      {/* Progress Track */}
                      <div className="absolute top-[14px] left-[12.5%] right-[12.5%] h-0.5 bg-[var(--admin-border)]" />
                      <div
                        className="absolute top-[14px] left-[12.5%] h-0.5 bg-emerald-500 transition-all duration-300"
                        style={{
                          width: `${(Math.min(activeIdx, 3) / 3) * 75}%`,
                        }}
                      />

                      {(["Confirmed", "Processing", "Shipped", "Delivered"] as const).map(
                        (stage, sIdx) => {
                          const isCompleted = sIdx < activeIdx;
                          const isCurrent = sIdx === activeIdx;

                          return (
                            <div
                              key={stage}
                              className="flex flex-col items-center text-center relative z-10"
                            >
                              <div
                                className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shadow-xs",
                                  isCompleted
                                    ? "bg-emerald-500 text-white"
                                    : isCurrent
                                    ? "bg-[var(--admin-primary)] text-white ring-4 ring-[var(--admin-primary)]/20"
                                    : "bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border-strong)]"
                                )}
                              >
                                {isCompleted ? (
                                  <Check size={11} strokeWidth={3} />
                                ) : (
                                  sIdx + 1
                                )}
                              </div>
                              <span
                                className={cn(
                                  "text-[11px] mt-1.5 font-medium tracking-tight",
                                  isCurrent
                                    ? "text-[var(--admin-text-primary)] font-bold"
                                    : isCompleted
                                    ? "text-[var(--admin-text-muted)]"
                                    : "text-[var(--admin-text-faint)]"
                                )}
                              >
                                {stage}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Quick Status Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[var(--admin-border)]">
              {[
                {
                  status: "Processing" as OrderStatus,
                  label: "Processing",
                  icon: Package,
                },
                {
                  status: "Shipped" as OrderStatus,
                  label: "Shipped",
                  icon: Truck,
                },
                {
                  status: "Delivered" as OrderStatus,
                  label: "Delivered",
                  icon: CheckCircle2,
                },
                {
                  status: "Cancelled" as OrderStatus,
                  label: "Cancel",
                  icon: XCircle,
                },
              ].map((action) => {
                const isCurrent = currentOrder.status === action.status;
                const ActionIcon = action.icon;
                return (
                  <button
                    key={action.status}
                    type="button"
                    onClick={() => handleStatusChange(action.status)}
                    disabled={isCurrent}
                    className={cn(
                      "h-8 px-2 rounded-[7px] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap",
                      isCurrent
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-faint)] border border-[var(--admin-border)] cursor-not-allowed"
                        : "bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] cursor-pointer shadow-xs"
                    )}
                  >
                    <ActionIcon size={12} className={isCurrent ? "opacity-40" : "text-[var(--admin-primary)]"} />
                    <span className="truncate">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* B. Customer Dossier Card */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <User size={14} className="text-[var(--admin-primary)]" />
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Customer Profile & Contact
                </h3>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                Verified Client
              </span>
            </div>

            <div className="flex items-center gap-3 mb-3">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                  avatar.bg,
                  avatar.text
                )}
              >
                {avatar.initial}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-[var(--admin-text-primary)] truncate">
                  {customerName}
                </h4>
                <p className="text-xs text-[var(--admin-text-muted)] truncate">
                  {currentOrder.shippingAddress?.phone || "No phone provided"}
                </p>
              </div>

              {cleanPhone && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:${cleanPhone}`}
                    className="h-8 px-2.5 rounded-[7px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                    title="Call Customer"
                  >
                    <Phone size={12} className="text-[var(--admin-text-muted)]" />
                    <span className="hidden sm:inline">Call</span>
                  </a>
                  <a
                    href={`https://wa.me/91${cleanPhone.replace(
                      /^91/,
                      ""
                    )}?text=${encodeURIComponent(
                      `Hi ${customerName}, regarding your VEYRO order #${currentOrder.id}...`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-2.5 rounded-[7px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                    title="Open WhatsApp chat"
                  >
                    <MessageSquare size={12} />
                    <span>WhatsApp</span>
                  </a>
                </div>
              )}
            </div>

            {/* Shipping Destination */}
            <div className="p-3 rounded-[9px] bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[var(--admin-text-primary)] mb-0.5">
                <MapPin size={13} className="text-[var(--admin-text-muted)]" />
                <span>Shipping Destination</span>
              </div>
              <p className="text-[var(--admin-text-muted)] leading-relaxed font-medium">
                {currentOrder.shippingAddress?.address || "Address not provided"}
              </p>
              {currentOrder.shippingAddress?.pincode && (
                <p className="text-[var(--admin-text-muted)] text-[11px] pt-1">
                  Postal PIN: <strong className="text-[var(--admin-text-primary)] font-mono">{currentOrder.shippingAddress.pincode}</strong>
                </p>
              )}
            </div>
          </div>

          {/* C. Ordered Line Items */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <ShoppingCart size={14} className="text-[var(--admin-primary)]" />
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Ordered Line Items ({currentOrder.items?.length || 0})
                </h3>
              </div>
              <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                Live Stock Allocation
              </span>
            </div>

            <div className="space-y-2.5">
              {currentOrder.items && currentOrder.items.length > 0 ? (
                currentOrder.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-2.5 rounded-[10px] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] transition-colors"
                  >
                    <div className="w-12 h-12 rounded-[8px] bg-[var(--admin-canvas)] overflow-hidden shrink-0 border border-[var(--admin-border)] flex items-center justify-center p-0.5">
                      <Image
                        src={it.imageUrl || "/products/shoes/veyro-shoe-01-primary.webp"}
                        alt={it.productName}
                        width={48}
                        height={48}
                        className="w-full h-full object-cover rounded-[6px]"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs sm:text-sm font-bold text-[var(--admin-text-primary)] truncate">
                          {it.productName}
                        </h4>
                        <span className="text-xs font-bold text-[var(--admin-text-primary)] shrink-0 tabular-nums font-mono">
                          ₹{(it.totalPrice || it.unitPrice * it.quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--admin-text-muted)] flex-wrap">
                        {it.selectedSize && (
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--admin-canvas)] border border-[var(--admin-border)] font-medium text-[var(--admin-text-primary)]">
                            Size: {it.selectedSize}
                          </span>
                        )}
                        {it.colorName && (
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--admin-canvas)] border border-[var(--admin-border)] font-medium text-[var(--admin-text-primary)]">
                            {it.colorName}
                          </span>
                        )}
                        <span>
                          Qty: <strong className="text-[var(--admin-text-primary)]">{it.quantity}</strong> × ₹{it.unitPrice.toLocaleString("en-IN")}
                        </span>
                      </div>
                      {it.productSlug && (
                        <div className="mt-1">
                          <Link
                            href={`/product/${it.productSlug}`}
                            target="_blank"
                            className="text-[11px] text-[var(--admin-primary)] hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            <span>View product</span>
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

          {/* D. Financial Summary & Taxation */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--admin-border)]">
              <CreditCard size={14} className="text-[var(--admin-primary)]" />
              <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                Financial Summary & Taxation
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                <span>Items Subtotal</span>
                <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums font-mono">
                  ₹{(currentOrder.subtotal || currentOrder.total).toLocaleString("en-IN")}
                </span>
              </div>

              {currentOrder.bundleDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 font-medium">
                  <span>Bundle Savings</span>
                  <span className="tabular-nums font-mono">
                    -₹{currentOrder.bundleDiscount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              {currentOrder.couponDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 font-medium">
                  <span>
                    Coupon Discount {currentOrder.couponCode ? `(${currentOrder.couponCode})` : ""}
                  </span>
                  <span className="tabular-nums font-mono">
                    -₹{currentOrder.couponDiscount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                <span>Express Shipping & Handling</span>
                <span className="font-semibold text-emerald-600">
                  {currentOrder.shippingCost === 0 ? "FREE (Complimentary)" : `₹${currentOrder.shippingCost}`}
                </span>
              </div>

              <div className="pt-2.5 border-t border-[var(--admin-border)] flex items-center justify-between font-bold text-[var(--admin-text-primary)]">
                <span className="text-sm">Grand Total Paid</span>
                <span className="text-base tabular-nums font-mono">
                  ₹{currentOrder.total.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* E. Operational Staff Internal Notes */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText size={14} className="text-[var(--admin-primary)]" />
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Operational Staff Notes
                </h3>
              </div>
              <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">
                Private to Admin Staff
              </span>
            </div>

            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Record packaging notes, customer preferences, or escalation details..."
              rows={3}
              className="w-full text-xs p-3 rounded-[9px] bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-primary)] resize-none transition-colors"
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
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--admin-text-primary)] transition-colors hover:bg-[var(--admin-surface-2)]"
                  >
                    <TagIcon size={12} className="text-[var(--admin-text-muted)] shrink-0" />
                    <span>{tag.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                Auto-saves locally
              </span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="cursor-pointer rounded-[7px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] px-3.5 py-1.5 text-xs font-semibold text-[var(--admin-text-primary)] transition-colors shadow-xs"
              >
                Save Note
              </button>
            </div>
          </div>

          {/* F. Chronological Audit Log History */}
          <div className="p-4 rounded-[12px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-[var(--admin-primary)]" />
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Audit Log History
                </h3>
              </div>
              <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                {currentOrder.timeline?.length || 0} events
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto admin-scroll space-y-2.5 pr-1 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--admin-border)]">
              {currentOrder.timeline && currentOrder.timeline.length > 0 ? (
                currentOrder.timeline.map((item, idx) => {
                  const stLower = item.status.toLowerCase();
                  const isCancel = stLower.includes("cancel");
                  const isDeliv = stLower.includes("deliver");
                  const isShip = stLower.includes("ship") || stLower.includes("out for");
                  const isProc = stLower.includes("process") || stLower.includes("pack");

                  let nodeColor = "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border-[var(--admin-border)]";
                  let IconComp = Clock;
                  if (isCancel) {
                    nodeColor = "bg-rose-50 text-rose-600 border-rose-200";
                    IconComp = X;
                  } else if (isDeliv) {
                    nodeColor = "bg-emerald-50 text-emerald-600 border-emerald-200";
                    IconComp = Check;
                  } else if (isShip) {
                    nodeColor = "bg-sky-50 text-sky-600 border-sky-200";
                    IconComp = Truck;
                  } else if (isProc) {
                    nodeColor = "bg-amber-50 text-amber-600 border-amber-200";
                    IconComp = Package;
                  }

                  return (
                    <div key={idx} className="flex items-start gap-3 relative z-10">
                      <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 ring-4 ring-[var(--admin-surface)] border", nodeColor)}>
                        <IconComp size={11} strokeWidth={isCancel || isDeliv ? 2.5 : 2} />
                      </div>
                      <div className="flex-1 text-xs min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn("font-bold truncate", isCancel ? "text-rose-600" : "text-[var(--admin-text-primary)]")}>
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
                  <div className="w-6 h-6 rounded-full bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] flex items-center justify-center shrink-0 ring-4 ring-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <Clock size={11} />
                  </div>
                  <div className="flex-1 text-xs">
                    <span className="font-bold text-[var(--admin-text-primary)]">
                      {currentOrder.status}
                    </span>
                    <p className="text-[var(--admin-text-muted)] text-[11px] mt-0.5">
                      Order placed on {currentOrder.date}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─── 4. STICKY FOOTER ACTION BAR ─── */}
        <div className="p-3.5 px-4 sm:px-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-medium text-[var(--admin-text-muted)]">
              State Synchronized
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printOrDownloadOrderSlip(currentOrder)}
              className="cursor-pointer h-9 px-3.5 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Printer size={13} className="text-[var(--admin-text-muted)]" />
              <span>Print Slip</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer h-9 px-4 rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-white text-xs font-semibold transition-all shadow-xs"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );

  return isNested ? content : <AdminPortal>{content}</AdminPortal>;
}

export const OrderInspectionDrawer = OrderDeepInspectionModal;

// ─── ALL ORDERS MANAGER MODAL COMPONENT ───────────────────────────────────────

export function AllOrdersManagerModal({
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
  const [sortBy, setSortBy] = useState<
    "newest" | "oldest" | "highest" | "lowest"
  >("newest");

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
        const isRet =
          o.status === "Returned" ||
          o.status === "Return Requested" ||
          o.returnRequest?.status === "approved" ||
          o.returnRequest?.status === "pending";
        return o.status === "Delivered" && !isRet;
      }).length,
      processing: orders.filter(
        (o) =>
          o.status === "Processing" ||
          o.status === "Confirmed" ||
          o.status === "Packed"
      ).length,
      shipped: orders.filter(
        (o) => o.status === "Shipped" || o.status === "Out for Delivery"
      ).length,
      cancelled: orders.filter((o) => o.status === "Cancelled").length,
      returned: orders.filter(
        (o) =>
          o.status === "Returned" ||
          o.status === "Return Requested" ||
          o.returnRequest?.status === "approved" ||
          o.returnRequest?.status === "pending"
      ).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = [...orders];

    if (statusFilter !== "All") {
      list = list.filter((o) => {
        const isRet =
          o.status === "Returned" ||
          o.status === "Return Requested" ||
          o.returnRequest?.status === "approved" ||
          o.returnRequest?.status === "pending";
        if (statusFilter === "Delivered")
          return o.status === "Delivered" && !isRet;
        if (statusFilter === "Processing")
          return (
            o.status === "Processing" ||
            o.status === "Confirmed" ||
            o.status === "Packed"
          );
        if (statusFilter === "Shipped")
          return o.status === "Shipped" || o.status === "Out for Delivery";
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
      list.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    }

    return list;
  }, [orders, statusFilter, modalSearch, sortBy]);

  const totalGrossRevenue = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + o.total, 0);
  }, [filteredOrders]);

  if (!isOpen) return null;

  return (
    <AdminPortal>
      <motion.div
        key="all-orders-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        style={{ pointerEvents: isInspecting ? "none" : "auto" }}
        className="fixed inset-0 z-[100000] admin-scrim flex items-center justify-center p-3 sm:p-5 overflow-hidden"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="All Orders and Shipments Management"
      >
        <motion.div
          key="all-orders-modal-card"
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{
            opacity: isInspecting ? 0 : 1,
            scale: isInspecting ? 0.94 : 1,
            y: isInspecting ? -10 : 0,
          }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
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
                  Real-time fulfillment pipeline, customer tracking, and
                  dispatch operations ({orders.length} total orders)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  downloadAllOrdersCSV(filteredOrders);
                  showToast(
                    `Exported ${filteredOrders.length} orders to CSV`,
                    "success"
                  );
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
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]"
              />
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
                {
                  id: "Processing",
                  label: "Processing",
                  count: counts.processing,
                },
                { id: "Shipped", label: "Shipped", count: counts.shipped },
                {
                  id: "Cancelled",
                  label: "Cancelled",
                  count: counts.cancelled,
                },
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
                        ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] border border-transparent font-medium"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-[6px] font-mono ${
                        isActive
                          ? "bg-black/20 text-[var(--admin-text-primary)] font-bold"
                          : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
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
                onValueChange={(val) =>
                  setSortBy(
                    val as "newest" | "oldest" | "highest" | "lowest"
                  )
                }
                options={RECENT_ORDERS_SORT_OPTIONS}
                className="w-52"
                triggerClassName="h-10 text-xs sm:text-[13px] font-medium rounded-[12px]"
                aria-label="Sort orders"
              />
            </div>
          </div>

          {/* Orders Table Container */}
          <div className="overflow-y-auto admin-scroll flex-1 min-h-0 overscroll-contain bg-[var(--admin-surface-2)]">
            <table
              className="w-full text-left text-xs sm:text-[13px] [border-collapse:separate] [border-spacing:0]"
              style={{ borderCollapse: "separate", borderSpacing: 0 }}
              role="table"
            >
              <thead className="text-[var(--admin-text-muted)] font-bold text-[11px] sm:text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-38 text-center">
                    Order ID
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-56 min-w-[200px] text-left">
                    Customer
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 min-w-[280px] text-left">
                    Products
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-32 text-right">
                    Total
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-3 w-32 text-center">
                    Status
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-44 text-center">
                    Date
                  </th>
                  <th className="sticky top-0 z-20 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] py-4 px-4 w-28 text-center">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-16 px-6 text-center text-sm text-[var(--admin-text-muted)]"
                    >
                      No orders match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const customerName =
                      order.shippingAddress?.name || "Customer";
                    const avatar = getCustomerAvatar(customerName);
                    const firstItem = order.items?.[0];
                    const primaryProductName =
                      firstItem?.productName ||
                      order.itemNames?.[0] ||
                      "Custom Product";
                    const itemCount =
                      order.itemsCount || order.items?.length || 1;
                    const otherCount = itemCount > 1 ? itemCount - 1 : 0;
                    const thumbUrl =
                      firstItem?.imageUrl ||
                      "/products/shoes/veyro-shoe-01-primary.webp";
                    const variantSummary = [
                      firstItem?.selectedSize
                        ? `Size: ${firstItem.selectedSize}`
                        : null,
                      firstItem?.colorName || null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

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
                            <ChevronRight
                              size={13}
                              className="transition-transform group-hover:translate-x-0.5 text-[var(--admin-text-faint)] group-hover:text-[var(--admin-text-primary)]"
                            />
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
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Filtered Orders
                </div>
                <div className="text-[16px] sm:text-[20px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                  {filteredOrders.length}{" "}
                  <span className="text-xs font-normal text-[var(--admin-text-muted)] font-sans">
                    orders
                  </span>
                </div>
              </div>

              <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

              <div>
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Gross Value
                </div>
                <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-text-primary)] tabular-nums mt-0.5">
                  ₹{totalGrossRevenue.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="h-8 w-px bg-[var(--admin-surface-hover)] hidden sm:block" />

              <div>
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
                  Delivered Rate
                </div>
                <div className="text-base sm:text-[16px] font-heading font-bold text-[var(--admin-success)] tabular-nums mt-0.5">
                  {orders.length > 0
                    ? Math.round((counts.delivered / orders.length) * 100)
                    : 0}
                  %
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  downloadAllOrdersCSV(filteredOrders);
                  showToast(
                    `Exported ${filteredOrders.length} orders to CSV`,
                    "success"
                  );
                }}
                className="h-10 px-4 rounded-[12px] bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)] font-semibold text-xs sm:text-[13px] transition-colors cursor-pointer flex items-center gap-2"
              >
                <Download size={14} />
                <span>Export All ({filteredOrders.length})</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-[12px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-[var(--admin-on-primary)] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer shadow-[var(--admin-primary)]/20"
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

export const AllOrdersManagerDrawer = AllOrdersManagerModal;
