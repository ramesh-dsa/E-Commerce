"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { OrderRecord } from "@/types";
import type { ReturnRequestsDrawerProps } from "@/types/admin";
import { AdminPortal } from "@/components/admin/ui/AdminPortal";
import { getCustomerAvatar } from "@/components/admin/ui/StatusPill";
import { cn } from "@/components/admin/ui";
import {
  RotateCcw,
  X,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Phone,
  MessageSquare,
  AlertTriangle,
  ArrowRight,
  Camera,
  Eye,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";

interface ReturnRequestData {
  orderId: string;
  orderTotal: number;
  requestedAt: string;
  reason: string;
  details?: string;
  evidencePhoto?: string;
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

export function ReturnRequestsDrawer({
  isOpen,
  onClose,
  orders,
  onReviewReturn,
}: ReturnRequestsDrawerProps) {
  const [activeTab, setActiveTab] = useState<"pending" | "resolved">("pending");
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: "success" | "reject" | "exchange";
  } | null>(null);

  const shouldReduceMotion = useReducedMotion();

  // Keyboard Escape listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (previewPhoto) {
          setPreviewPhoto(null);
        } else {
          onClose();
        }
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose, previewPhoto]);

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
          evidencePhoto:
            (o.returnRequest as { evidencePhoto?: string }).evidencePhoto ||
            firstItem?.imageUrl ||
            "/products/shoes/blanc-court-sneaker.webp",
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
          evidencePhoto:
            (o.returnRequest as { evidencePhoto?: string }).evidencePhoto ||
            firstItem?.imageUrl ||
            "/products/shoes/blanc-court-sneaker.webp",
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
    onReviewReturn(
      orderId,
      "approved",
      `Full refund of ₹${amount.toLocaleString("en-IN")} initiated to original payment method.`
    );
    showToast(
      `Approved refund of ₹${amount.toLocaleString("en-IN")} for ${customerName}`,
      "success"
    );
  };

  const handleApproveExchange = (orderId: string, customerName: string) => {
    onReviewReturn(
      orderId,
      "approved",
      "Exchange approved. Replacement order queued for warehouse fulfillment."
    );
    showToast(
      `Exchange approved for ${customerName}. Replacement order initiated.`,
      "exchange"
    );
  };

  const handleConfirmReject = (orderId: string, customerName: string) => {
    const finalReason =
      rejectReason.trim() ||
      "Item does not meet return policy requirements (worn / tags removed).";
    onReviewReturn(orderId, "rejected", finalReason);
    setRejectingOrderId(null);
    setRejectReason("");
    showToast(`Return request for ${customerName} was rejected.`, "reject");
  };

  const totalRefundExposure = pendingRequests.reduce((sum, r) => sum + r.item.price, 0);

  if (!isOpen) return null;

  return (
    <AdminPortal>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. BACKDROP SCRIM                                                   */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <motion.div
        key="return-review-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: "easeOut" }}
        className="fixed inset-0 z-[100010] flex justify-end overflow-hidden admin-scrim"
        onClick={onClose}
      >
        {/* ───────────────────────────────────────────────────────────────── */}
        {/* 2. SLIDE-OVER DRAWER (RIGHT-RAIL EXPONENTIAL EASING)             */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <motion.div
          key="return-review-drawer-panel"
          initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.95 }}
          transition={{ duration: shouldReduceMotion ? 0.05 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full sm:w-[580px] lg:w-[680px] max-w-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] shadow-2xl flex flex-col overflow-hidden transform-gpu will-change-transform"
          role="dialog"
          aria-modal="true"
          aria-label="Return Requests Review Drawer"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Notification Toast Strip */}
          {toastMessage && (
            <div className="bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] px-4 py-2.5 text-xs font-semibold text-center flex items-center justify-center gap-2 border-b border-[var(--admin-border)] shrink-0">
              {toastMessage.type === "success" ? (
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              ) : toastMessage.type === "exchange" ? (
                <RefreshCw size={14} className="text-amber-600 shrink-0" />
              ) : (
                <XCircle size={14} className="text-rose-600 shrink-0" />
              )}
              <span>{toastMessage.text}</span>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* A. CRISP TOP HEADER STRIP                                       */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-4 sm:p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-[10px] bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-500/20">
                <RotateCcw size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] sm:text-[16px] font-bold text-[var(--admin-text-primary)] tracking-tight truncate">
                    Return Requests Review
                  </h2>
                  {pendingRequests.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 font-mono">
                      {pendingRequests.length} Pending
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--admin-text-muted)] mt-0.5 truncate">
                  Review customer claims, verify defect evidence, and process instant refunds
                </p>
              </div>
            </div>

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

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* B. SEGMENTED TABS & FINANCIAL EXPOSURE STRIP                    */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="px-4 sm:px-5 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-canvas)]/40 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-1.5 bg-[var(--admin-surface-2)] p-1 rounded-[9px] border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setActiveTab("pending")}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "pending"
                    ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] shadow-xs border border-[var(--admin-border-strong)]"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                )}
              >
                <span>Pending Review</span>
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono",
                    activeTab === "pending"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[var(--admin-surface)] text-[var(--admin-text-muted)]"
                  )}
                >
                  {pendingRequests.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("resolved")}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-all",
                  activeTab === "resolved"
                    ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] shadow-xs border border-[var(--admin-border-strong)]"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                )}
              >
                <span>Resolved History</span>
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono",
                    activeTab === "resolved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-[var(--admin-surface)] text-[var(--admin-text-muted)]"
                  )}
                >
                  {resolvedRequests.length}
                </span>
              </button>
            </div>

            {activeTab === "pending" && pendingRequests.length > 0 && (
              <div className="text-right">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--admin-text-muted)] block">
                  Refund Exposure
                </span>
                <span className="text-xs font-bold text-[var(--admin-text-primary)] tabular-nums font-mono">
                  ₹{totalRefundExposure.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* C. SCROLLABLE DRAWER CONTENT                                    */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-4 sm:p-5 overflow-y-auto admin-scroll space-y-4 flex-1 bg-[var(--admin-surface)]">
            {activeTab === "pending" ? (
              pendingRequests.length === 0 ? (
                /* Empty state when all pending requests are resolved */
                <div className="py-16 text-center rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-canvas)]/40 p-6 flex flex-col items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3.5 border border-emerald-200/80 shadow-xs">
                    <CheckCircle2 size={26} strokeWidth={2.5} />
                  </div>
                  <h3 className="text-[16px] font-bold text-[var(--admin-text-primary)]">
                    All Return Requests Resolved!
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] max-w-sm mt-1 mb-5 leading-relaxed">
                    You have reviewed and processed every customer return request. Your customer service queue is 100% up to date.
                  </p>
                  <div className="flex items-center justify-center gap-2.5">
                    {resolvedRequests.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("resolved")}
                        className="cursor-pointer rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] px-4 py-2 text-xs font-semibold text-[var(--admin-text-primary)] transition-colors shadow-xs"
                      >
                        View Resolved History ({resolvedRequests.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="cursor-pointer rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-white px-4 py-2 text-xs font-semibold transition-all shadow-xs"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                /* Pending Request Cards List */
                pendingRequests.map((req) => {
                  const isRejecting = rejectingOrderId === req.orderId;
                  const avatar = getCustomerAvatar(req.customerName);

                  return (
                    <div
                      key={req.orderId}
                      className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs transition-colors overflow-hidden"
                    >
                      {/* Card Header Strip */}
                      <div className="px-4 py-3 bg-[var(--admin-canvas)]/50 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--admin-text-primary)] bg-[var(--admin-surface)] px-2.5 py-1 rounded-[7px] border border-[var(--admin-border-strong)]">
                            #{req.orderId}
                          </span>
                          <span className="text-[11px] text-[var(--admin-text-muted)]">
                            Requested: <strong className="text-[var(--admin-text-primary)] font-medium">{req.requestedAt}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Pending Review
                          </span>
                          <span className="text-sm font-bold text-[var(--admin-text-primary)] tabular-nums font-mono">
                            ₹{req.item.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 sm:p-4.5 space-y-3.5">
                        {/* Customer Dossier & Contact */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0",
                                avatar.bg,
                                avatar.text
                              )}
                            >
                              {avatar.initial}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[var(--admin-text-primary)] truncate">
                                {req.customerName}
                              </div>
                              <div className="text-[11px] text-[var(--admin-text-muted)] truncate max-w-xs">
                                {req.customerAddress}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`tel:${req.customerPhone.replace(/\s+/g, "")}`}
                              className="h-7.5 px-2.5 rounded-[7px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                              title="Call Customer"
                            >
                              <Phone size={11} className="text-[var(--admin-text-muted)]" />
                              <span>Call</span>
                            </a>
                            <a
                              href={`https://wa.me/${req.customerPhone.replace(/[^0-9]/g, "")}?text=Hi%20${encodeURIComponent(
                                req.customerName
                              )},%20this%20is%20VEYRO%20Support%20regarding%20your%20return%20request%20for%20order%20${req.orderId}.`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-7.5 px-2.5 rounded-[7px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                              title="WhatsApp Customer"
                            >
                              <MessageSquare size={11} />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>

                        {/* Product Line Item */}
                        <div className="flex items-center gap-3 bg-[var(--admin-canvas)]/50 p-2.5 rounded-[10px] border border-[var(--admin-border)]">
                          <div className="relative w-12 h-12 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden shrink-0">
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
                            <div className="text-xs font-bold text-[var(--admin-text-primary)] tabular-nums font-mono">
                              ₹{req.item.price.toLocaleString("en-IN")}
                            </div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] capitalize">
                              {req.paymentMethod}
                            </div>
                          </div>
                        </div>

                        {/* Return Reason Callout */}
                        <div className="bg-amber-50/60 border border-amber-200/80 rounded-[10px] p-3 text-xs text-amber-900 space-y-1.5">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <AlertTriangle size={13} className="text-amber-600 shrink-0" />
                            <span>Return Reason: {req.reason}</span>
                          </div>
                          {req.details && (
                            <p className="text-[11px] text-amber-800/90 leading-relaxed italic bg-white/70 p-2 rounded-[6px] border border-amber-200/50">
                              &quot;{req.details}&quot;
                            </p>
                          )}
                        </div>

                        {/* Customer Photo Evidence Viewer */}
                        {req.evidencePhoto && (
                          <div className="p-3 rounded-[10px] bg-[var(--admin-canvas)]/50 border border-[var(--admin-border)] space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--admin-text-primary)]">
                                <Camera size={13} className="text-[var(--admin-primary)]" />
                                <span>Customer Photo Evidence</span>
                              </div>
                              <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                                1 Attachment
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div
                                onClick={() => setPreviewPhoto(req.evidencePhoto || null)}
                                className="relative w-16 h-16 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden shrink-0 cursor-pointer group"
                                title="Click to view full photo evidence"
                              >
                                <Image
                                  src={req.evidencePhoto}
                                  alt="Customer return evidence"
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <Eye size={16} />
                                </div>
                              </div>
                              <div className="text-[11px] text-[var(--admin-text-muted)] leading-relaxed">
                                <p className="font-medium text-[var(--admin-text-primary)]">
                                  Defect Verification Photo
                                </p>
                                <p>Customer submitted photograph for physical condition inspection.</p>
                                <button
                                  type="button"
                                  onClick={() => setPreviewPhoto(req.evidencePhoto || null)}
                                  className="text-[var(--admin-primary)] hover:underline font-semibold text-[11px] mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Inspect photo evidence</span>
                                  <ExternalLink size={10} />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Operational Decision Action Bar */}
                        {isRejecting ? (
                          <div className="bg-rose-50 border border-rose-200/80 rounded-[10px] p-3.5 space-y-2.5">
                            <div className="text-xs font-bold text-rose-800">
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
                                  className={cn(
                                    "px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-colors cursor-pointer",
                                    rejectReason === pre
                                      ? "bg-rose-600 text-white font-bold"
                                      : "bg-white text-rose-900 border border-rose-200 hover:bg-rose-100/60"
                                  )}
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
                              className="w-full text-xs px-3 py-2 bg-white text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] rounded-[7px] border border-rose-300 focus:outline-none focus:border-rose-500"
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
                                className="cursor-pointer rounded-[7px] bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors shadow-xs"
                              >
                                Confirm Rejection
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleApproveRefund(req.orderId, req.customerName, req.item.price)
                              }
                              className="cursor-pointer flex-1 min-w-[170px] h-9 px-3.5 rounded-[8px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all flex items-center justify-center gap-1.5 shadow-xs"
                            >
                              <CheckCircle2 size={13} strokeWidth={2.5} />
                              <span>Approve &amp; Refund ₹{req.item.price.toLocaleString("en-IN")}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleApproveExchange(req.orderId, req.customerName)}
                              className="cursor-pointer h-9 px-3.5 rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all flex items-center justify-center gap-1.5 shadow-xs"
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
                              className="cursor-pointer h-9 px-3.5 rounded-[8px] border border-rose-200/80 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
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
            ) : resolvedRequests.length === 0 ? (
              /* Empty state for resolved history */
              <div className="py-16 text-center text-[var(--admin-text-muted)] text-xs rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-canvas)]/40 p-6">
                No processed returns in history yet. Review pending requests to populate audit log.
              </div>
            ) : (
              /* Resolved Requests History List */
              resolvedRequests.map((req) => {
                const isApproved = req.status === "approved";

                return (
                  <div
                    key={req.orderId}
                    className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--admin-text-primary)] bg-[var(--admin-canvas)] px-2 py-0.5 rounded-[6px] border border-[var(--admin-border)]">
                          #{req.orderId}
                        </span>
                        <span className="text-xs font-bold text-[var(--admin-text-primary)]">
                          {req.customerName}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono",
                          isApproved
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                            : "bg-rose-50 text-rose-700 border border-rose-200/60"
                        )}
                      >
                        {isApproved ? (
                          <>
                            <CheckCircle2 size={11} className="text-emerald-600" />
                            <span>Approved</span>
                          </>
                        ) : (
                          <>
                            <XCircle size={11} className="text-rose-600" />
                            <span>Rejected</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-[8px] overflow-hidden bg-[var(--admin-canvas)] shrink-0 border border-[var(--admin-border)]">
                        <Image src={req.item.image} alt={req.item.name} fill className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="font-bold text-[var(--admin-text-primary)] truncate">{req.item.name}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                          {req.item.details} • ₹{req.item.price.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] bg-[var(--admin-canvas)]/60 p-2.5 rounded-[8px] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                      <span className="font-semibold text-[var(--admin-text-primary)]">Resolution Note: </span>
                      {req.details || "Processed by administrator"}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* D. STICKY FOOTER ACTION BAR                                     */}
          {/* ─────────────────────────────────────────────────────────────── */}
          <div className="p-3.5 px-4 sm:px-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
            <div className="text-[var(--admin-text-muted)]">
              {pendingRequests.length > 0 ? (
                <>
                  Total pending refund exposure:{" "}
                  <strong className="text-[var(--admin-text-primary)] font-bold tabular-nums font-mono">
                    ₹{totalRefundExposure.toLocaleString("en-IN")}
                  </strong>{" "}
                  across {pendingRequests.length} item{pendingRequests.length === 1 ? "" : "s"}
                </>
              ) : (
                <span className="text-emerald-600 font-semibold flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  <span>All customer returns processed &amp; synchronized.</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 justify-end">
              <Link
                href="/admin/orders"
                onClick={onClose}
                className="text-[var(--admin-primary)] hover:underline font-bold text-xs inline-flex items-center gap-1 mr-2"
              >
                <span>Orders Manager</span>
                <ArrowRight size={12} />
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer h-8 px-4 rounded-[8px] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] text-white text-xs font-semibold transition-all shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. PHOTO EVIDENCE LIGHTBOX MODAL                                    */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {previewPhoto && (
        <motion.div
          key="evidence-photo-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100020] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-xl max-h-[85vh] bg-[var(--admin-surface)] rounded-[14px] overflow-hidden border border-white/20 shadow-2xl p-2 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-2.5 pb-2 text-xs font-bold text-[var(--admin-text-primary)]">
              <span>Customer Evidence Photo</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1 rounded-[6px] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="relative w-full h-[360px] sm:h-[440px] rounded-[10px] overflow-hidden bg-neutral-900">
              <Image
                src={previewPhoto}
                alt="Return claim photo evidence"
                fill
                className="object-contain"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AdminPortal>
  );
}

// Backwards compatibility alias
export { ReturnRequestsDrawer as ReturnRequestsReviewModal };
