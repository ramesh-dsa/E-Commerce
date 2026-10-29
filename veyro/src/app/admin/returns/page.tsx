"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useUser } from "@/context/UserContext";
import type { OrderRecord } from "@/types";
import {
  AdminDateRangePicker,
  DateFilterSelection,
  parseOrderDateToDayString,
  formatDayDisplay,
  getAllTimeScope,
} from "@/components/admin/AdminDateRangePicker";
import { normalizeSearchText, stripToAlphaNumeric, getSynonymsForWord } from "@/utils/searchEngine";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Download,
  Printer,
  Sparkles,
  Eye,
  Check,
  X,
  MoreHorizontal,
  IndianRupee,
} from "lucide-react";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { useAnchoredMenu } from "@/components/admin/useAnchoredMenu";
import { EmptyState } from "@/components/admin/EmptyState";
import { Button, PageHeader } from "@/components/admin/ui";
import { AdminIconBadge } from "@/components/admin/AdminIconBadge";

function AdminPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted || typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

function ReturnRowMenu({
  returnItem,
  onInspect,
  onPrintSlip,
}: {
  returnItem: ReturnItemRecord;
  onInspect: () => void;
  onPrintSlip: () => void;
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
  const initialY = shouldReduceMotion ? 0 : placement === "top" ? 4 : -4;

  return (
    <div className="relative inline-flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="w-8 h-8 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-elevated)] flex items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] shrink-0"
        aria-label={`Actions for return claim ${returnItem.id}`}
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
              transition={{ duration: shouldReduceMotion ? 0 : 0.15, ease: "easeOut" }}
              style={{
                position: "fixed",
                top: position ? `${position.top}px` : "-9999px",
                left: position ? `${position.left}px` : "-9999px",
                maxHeight: position?.maxHeight ? `${position.maxHeight}px` : undefined,
                visibility: position ? "visible" : "hidden",
                zIndex: 9999,
              }}
              className="w-44 bg-[var(--admin-surface)] rounded-[8px] border border-[var(--admin-border-strong)] p-1.5 text-xs font-medium text-[var(--admin-text-primary)] admin-scroll overflow-y-auto overscroll-contain space-y-0.5"
              role="menu"
              aria-label={`Options for return ${returnItem.id}`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onInspect();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[var(--admin-radius-item,10px)] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-hidden flex items-center gap-2 text-[var(--admin-text-primary)] cursor-pointer transition-colors"
              >
                <Eye size={13} className="text-[var(--admin-text-muted)]" />
                <span>Inspect</span>
              </button>

              {returnItem.status === "approved" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onPrintSlip();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[var(--admin-radius-item,10px)] hover:bg-[var(--admin-surface-hover)] focus:bg-[var(--admin-surface-hover)] focus:outline-hidden flex items-center gap-2 text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                >
                  <Printer size={13} className="text-[var(--admin-text-muted)]" />
                  <span>Print slip</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </AdminPortal>
    </div>
  );
}

const REASON_OPTIONS = [
  { value: "all", label: "All Return Reasons" },
  { value: "size", label: "Size / Fit Mismatch" },
  { value: "defect", label: "Fabric / Stitching Defect" },
  { value: "quality", label: "Quality Dissatisfaction" },
];

export interface ReturnItemRecord {
  id: string;
  orderId: string;
  requestedAt: string;
  dayString: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  reason: string;
  details?: string;
  status: "pending" | "approved" | "rejected";
  refundAmount: number;
  paymentMethod: string;
  carrier: string;
  reverseTrackingNumber: string;
  item: {
    productId: string;
    productName: string;
    imageUrl: string;
    colorName: string;
    selectedSize: string;
    quantity: number;
    price: number;
  };
  rawOrder: OrderRecord;
}

export default function AdminReturnsPage() {
  const { orders, reviewReturnRequest } = useUser();

  // Search & Status filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [reasonCategoryFilter, setReasonCategoryFilter] = useState<string>("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Selected return for deep inspection & review modal
  const [selectedReturn, setSelectedReturn] = useState<ReturnItemRecord | null>(null);
  const [rejectingReturnId, setRejectingReturnId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [selectedCarrier, setSelectedCarrier] = useState<string>("BlueDart Reverse Express");

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" } | null>(null);

  const triggerToast = (message: string, type: "success" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  };

  // Dynamic calendar date anchors
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const yDate = new Date(now);
  yDate.setDate(now.getDate() - 1);
  const yesterdayIso = `${yDate.getFullYear()}-${String(yDate.getMonth() + 1).padStart(2, "0")}-${String(yDate.getDate()).padStart(2, "0")}`;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const todayDisplay = `${String(now.getDate()).padStart(2, "0")} ${months[now.getMonth()]} ${now.getFullYear()}`;

  // Comprehensive Date Range & Day-Wise Filter State
  const [dateFilter, setDateFilter] = useState<DateFilterSelection>(() => getAllTimeScope(orders).filter);

  // Extract all return records from live user orders
  const allMasterReturns = useMemo(() => {
    const list: ReturnItemRecord[] = [];

    orders.forEach((o) => {
      const hasReturnReq = !!o.returnRequest;
      const isReturnedStatus = o.status === "Returned" || o.status === "Return Requested";

      if (hasReturnReq || isReturnedStatus) {
        const firstItem = o.items?.[0];
        const reqAt = o.returnRequest?.requestedAt || o.date;
        const dayStr = parseOrderDateToDayString(reqAt);

        const status: "pending" | "approved" | "rejected" = o.returnRequest?.status
          ? o.returnRequest.status
          : o.status === "Returned"
          ? "approved"
          : "pending";

        const reason =
          o.returnRequest?.reason ||
          (o.status === "Returned"
            ? "Size exchange & fit modification"
            : "Customer initiated return request");

        const idSuffix = o.id.replace("VEY-2026-", "");

        list.push({
          id: `RET-${idSuffix}`,
          orderId: o.id,
          requestedAt: reqAt,
          dayString: dayStr,
          customerName: o.shippingAddress?.name || "Verified Customer",
          customerPhone: o.shippingAddress?.phone || "+91 98401 23456",
          customerAddress: o.shippingAddress?.address || "34, Besant Nagar, Chennai, Tamil Nadu",
          customerCity: o.shippingAddress?.address?.split(",")?.slice(-2)?.[0]?.trim() || "Chennai",
          reason,
          details: o.returnRequest?.details || "Customer requested inspection and resolution.",
          status,
          refundAmount: o.total,
          paymentMethod: o.paymentMethod || "card",
          carrier: "BlueDart Reverse Logistics",
          reverseTrackingNumber: `REV-BD-${idSuffix}892`,
          item: {
            productId: firstItem?.productId || "prod-01",
            productName: firstItem?.productName || o.itemNames?.[0] || "Blanc Court Sneaker",
            imageUrl: firstItem?.imageUrl || "/products/shoes/blanc-court-sneaker.webp",
            colorName: firstItem?.colorName || "Triple White",
            selectedSize: firstItem?.selectedSize || "UK 8",
            quantity: firstItem?.quantity || 1,
            price: firstItem?.totalPrice || o.total,
          },
          rawOrder: o,
        });
      }
    });

    return list.sort((a, b) => b.dayString.localeCompare(a.dayString));
  }, [orders]);

  // Aggregate all unique return days chronologically for Day-Wise browsing
  const availableReturnDays = useMemo(() => {
    const dayMap = new Map<string, { date: string; label: string; count: number; totalAmount: number }>();
    allMasterReturns.forEach((r) => {
      const day = r.dayString;
      const existing = dayMap.get(day) || {
        date: day,
        label: formatDayDisplay(day),
        count: 0,
        totalAmount: 0,
      };
      existing.count += 1;
      existing.totalAmount += r.refundAmount;
      dayMap.set(day, existing);
    });
    return Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [allMasterReturns]);

  // Active day index for previous/next day stepping
  const currentDayIndex = useMemo(() => {
    if (dateFilter.type !== "day") return -1;
    const activeDay = dateFilter.singleDay || dateFilter.startDate;
    return availableReturnDays.findIndex((d) => d.date === activeDay);
  }, [dateFilter, availableReturnDays]);

  const handleStepDay = (direction: "prev" | "next") => {
    if (availableReturnDays.length === 0) return;
    let newIdx = currentDayIndex;
    if (newIdx === -1) {
      newIdx = 0;
    } else if (direction === "prev") {
      newIdx = Math.min(availableReturnDays.length - 1, newIdx + 1);
    } else {
      newIdx = Math.max(0, newIdx - 1);
    }
    const targetDay = availableReturnDays[newIdx];
    if (targetDay) {
      setDateFilter({
        type: "day",
        label: targetDay.label,
        startDate: targetDay.date,
        endDate: targetDay.date,
        singleDay: targetDay.date,
      });
      triggerToast(`Switched to ${targetDay.label} (${targetDay.count} ${targetDay.count === 1 ? "return" : "returns"})`, "info");
    }
  };

  // Filter returns based on Date scope (Till Date vs Day-Wise vs Custom)
  const dateFilteredReturns = useMemo(() => {
    if (dateFilter.type === "all") return allMasterReturns;

    return allMasterReturns.filter((r) => {
      return r.dayString >= dateFilter.startDate && r.dayString <= dateFilter.endDate;
    });
  }, [allMasterReturns, dateFilter]);

  // Further filter returns by search query, status, and reason category
  const filteredReturns = useMemo(() => {
    let list = dateFilteredReturns;

    if (statusFilter !== "all") {
      list = list.filter((r) => r.status === statusFilter);
    }

    if (reasonCategoryFilter !== "all") {
      list = list.filter((r) => {
        const lower = r.reason.toLowerCase();
        if (reasonCategoryFilter === "size") return lower.includes("size") || lower.includes("fit") || lower.includes("tight");
        if (reasonCategoryFilter === "defect") return lower.includes("defect") || lower.includes("stitch") || lower.includes("torn") || lower.includes("damaged");
        if (reasonCategoryFilter === "quality") return lower.includes("quality") || lower.includes("material") || lower.includes("fabric");
        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const cleanQ = normalizeSearchText(q);
      const strippedQ = stripToAlphaNumeric(q);
      const synonyms = getSynonymsForWord(q);

      list = list.filter((r) => {
        const id = r.id.toLowerCase();
        const orderId = r.orderId.toLowerCase();
        const customerName = r.customerName.toLowerCase();
        const strippedCustomer = stripToAlphaNumeric(r.customerName);
        const pName = r.item.productName.toLowerCase();
        const strippedPName = stripToAlphaNumeric(r.item.productName);
        const reason = r.reason.toLowerCase();

        if (
          id.includes(q) ||
          orderId.includes(q) ||
          customerName.includes(cleanQ) ||
          strippedCustomer.includes(strippedQ) ||
          r.customerPhone.includes(q) ||
          pName.includes(cleanQ) ||
          strippedPName.includes(strippedQ) ||
          reason.includes(cleanQ)
        ) {
          return true;
        }

        // Check synonyms on product name
        for (const syn of synonyms) {
          if (pName.includes(syn) || strippedPName.includes(stripToAlphaNumeric(syn))) {
            return true;
          }
        }

        return false;
      });
    }

    return list;
  }, [dateFilteredReturns, statusFilter, reasonCategoryFilter, searchQuery]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, reasonCategoryFilter, searchQuery, dateFilter]);

  // Paginated returns
  const totalPages = Math.max(1, Math.ceil(filteredReturns.length / PAGE_SIZE));
  const displayedReturns = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredReturns.slice(start, start + PAGE_SIZE);
  }, [filteredReturns, currentPage]);

  // Financial & Operational Metrics for the active returns scope
  const returnMetrics = useMemo(() => {
    const totalClaims = filteredReturns.length;
    const totalClaimValue = filteredReturns.reduce((sum, r) => sum + r.refundAmount, 0);
    const pendingCount = filteredReturns.filter((r) => r.status === "pending").length;
    const approvedCount = filteredReturns.filter((r) => r.status === "approved").length;
    const rejectedCount = filteredReturns.filter((r) => r.status === "rejected").length;
    const approvedValue = filteredReturns
      .filter((r) => r.status === "approved")
      .reduce((sum, r) => sum + r.refundAmount, 0);

    return {
      totalClaims,
      totalClaimValue,
      pendingCount,
      approvedCount,
      rejectedCount,
      approvedValue,
    };
  }, [filteredReturns]);

  // Existing filter reset logic
  const handleResetFilters = () => {
    setStatusFilter("all");
    setReasonCategoryFilter("all");
    setSearchQuery("");
    setDateFilter(getAllTimeScope(orders).filter);
    setCurrentPage(1);
  };

  const dateScope = useMemo(() => getAllTimeScope(orders, dateFilter), [orders, dateFilter]);

  // Handle return review
  const handleApprove = (ret: ReturnItemRecord) => {
    reviewReturnRequest(ret.orderId, "approved", approvalNote || `Approved via Admin Returns Portal. Reverse pickup assigned to ${selectedCarrier}.`);
    triggerToast(`Return ${ret.id} approved! Reverse pickup scheduled with ${selectedCarrier}.`, "success");
    setSelectedReturn(null);
    setApprovalNote("");
  };

  const handleReject = (ret: ReturnItemRecord) => {
    if (!rejectNote.trim()) {
      triggerToast("Please provide a reason for rejecting the return claim", "info");
      return;
    }
    reviewReturnRequest(ret.orderId, "rejected", rejectNote);
    triggerToast(`Return ${ret.id} rejected. Customer notified with note.`, "info");
    setRejectingReturnId(null);
    setSelectedReturn(null);
    setRejectNote("");
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ["Return ID", "Order ID", "Customer Name", "Phone", "Product", "Size", "Color", "Refund Amount", "Reason", "Status", "Requested Date"];
    const rows = filteredReturns.map((r) => [
      r.id,
      r.orderId,
      `"${r.customerName}"`,
      r.customerPhone,
      `"${r.item.productName}"`,
      r.item.selectedSize,
      r.item.colorName,
      r.refundAmount,
      `"${r.reason}"`,
      r.status,
      `"${r.requestedAt}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Veyro_Returns_Report_${dateFilter.label.replace(/[^a-zA-Z0-9]/g, "_")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast(`Exported ${filteredReturns.length} return claims as CSV`, "success");
  };

  // Print Slip
  const handlePrintSlip = (ret: ReturnItemRecord) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      triggerToast("Please allow popups to print return slips", "info");
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Return Authorization & Reverse Slip — ${ret.id}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #111; max-width: 750px; margin: auto; }
            .header { border-bottom: 2px solid #000; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
            .brand { font-size: 24px; font-weight: 900; letter-spacing: 0.25em; font-family: serif; }
            .badge { background: #facc15; padding: 4px 10px; font-size: 11px; font-weight: bold; border-radius: 6px; }
            .box { border: 1px solid #e5e5e5; border-radius: 12px; padding: 18px; margin-bottom: 20px; background: #fafafa; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; }
            th, td { text-align: left; padding: 10px; border-bottom: 1px solid #eee; font-size: 13px; }
            th { background: #f0f0f0; font-weight: 600; }
            .barcode { font-family: monospace; font-size: 20px; font-weight: bold; letter-spacing: 5px; text-align: center; padding: 15px; background: #fff; border: 1px dashed #ccc; border-radius: 8px; margin-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">VEYRO</div>
              <div style="font-size: 12px; color: #666; margin-top: 4px;">OFFICIAL REVERSE PICKUP AUTHORIZATION</div>
            </div>
            <div>
              <span class="badge">${ret.id}</span>
            </div>
          </div>

          <div class="box">
            <div class="grid">
              <div>
                <strong>Reverse Pickup From:</strong><br/>
                ${ret.customerName}<br/>
                ${ret.customerAddress}<br/>
                Phone: ${ret.customerPhone}
              </div>
              <div>
                <strong>Return Destination:</strong><br/>
                Veyro Central Fulfillment Center<br/>
                Warehouse Bay #4, Express Logistics Park<br/>
                Chennai, Tamil Nadu — 600096
              </div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item Description</th>
                <th>Color / Size</th>
                <th>Qty</th>
                <th>Refund Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${ret.item.productName}</td>
                <td>${ret.item.colorName} • Size ${ret.item.selectedSize}</td>
                <td>${ret.item.quantity}</td>
                <td>₹${ret.refundAmount.toLocaleString("en-IN")}</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top: 20px; font-size: 13px;">
            <strong>Reason for Return:</strong> ${ret.reason}<br/>
            <strong>Customer Details:</strong> ${ret.details || "N/A"}<br/>
            <strong>Assigned Courier:</strong> ${ret.carrier}
          </div>

          <div class="barcode">
            |||||||| ${ret.reverseTrackingNumber} ||||||||
          </div>
          <div style="text-align: center; font-size: 11px; color: #888; margin-top: 6px;">
            Present this slip to the courier executive during reverse parcel pickup.
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
    triggerToast(`Generated Reverse Pickup Slip for ${ret.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[9999] animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="bg-[var(--admin-surface)] text-[var(--admin-text-primary)] rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-4 py-3 flex items-center gap-2.5 text-[12px] font-medium shadow-[var(--admin-shadow-popover)]">
            {toast.type === "success" ? (
              <CheckCircle2 size={16} className="text-[var(--admin-success)] shrink-0" />
            ) : (
              <Sparkles size={16} className="text-[var(--admin-warning)] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <PageHeader
        title="Returns"
        subtitle={`${filteredReturns.length} ${filteredReturns.length === 1 ? "claim" : "claims"} · ${dateScope.label}`}
        actions={
          <Button variant="secondary" size="sm" onClick={handleExportCSV}>
            <Download size={14} aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      {/* ── HIGH-LEVEL 4-CARD FINANCIAL & OPERATIONAL RIBBON ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Return Value */}
        <div className="bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] p-5 border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] hover:-translate-y-0.5 motion-reduce:transform-none transition-all flex flex-col justify-between min-h-[116px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AdminIconBadge variant="kpi" tone="red" icon={IndianRupee} />
              <span className="text-[13px] font-medium leading-[1.35] text-[var(--admin-text-muted)]">
                Return Value
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[var(--admin-text-primary)]/50 px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)]">
              Total
            </span>
          </div>
          <div>
            <div className="text-[28px] font-heading font-semibold tracking-[-0.02em] tabular-nums text-[var(--admin-text-primary)] leading-none">
              ₹{returnMetrics.totalClaimValue.toLocaleString("en-IN")}
            </div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1.5">
              {returnMetrics.totalClaims} {returnMetrics.totalClaims === 1 ? "claim" : "claims"} tracked in this period
            </div>
          </div>
        </div>

        {/* Card 2: Pending Review */}
        <div className="bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] p-5 border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] hover:-translate-y-0.5 motion-reduce:transform-none transition-all flex flex-col justify-between min-h-[116px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AdminIconBadge variant="kpi" tone="orange" icon={Clock} />
              <span className="text-[13px] font-medium leading-[1.35] text-[var(--admin-text-muted)]">
                Pending
              </span>
            </div>
            {returnMetrics.pendingCount > 0 ? (
              <span className="hidden text-[11px] font-semibold text-[var(--admin-warning)] bg-[var(--admin-warning-soft)] border border-transparent px-2 py-0.5 rounded-full sm:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-accent)] " />
                Action
              </span>
            ) : (
              <span className="hidden text-[11px] font-medium text-[var(--admin-text-primary)]/40 px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] sm:inline-flex">
                Clear
              </span>
            )}
          </div>
          <div>
            <div className="text-[28px] font-heading font-semibold tracking-[-0.02em] tabular-nums text-[var(--admin-text-primary)] leading-none">
              {returnMetrics.pendingCount}
            </div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1.5">
              {returnMetrics.pendingCount > 0 ? "Awaiting admin inspection & decision" : "Zero pending backlogs"}
            </div>
          </div>
        </div>

        {/* Card 3: Approved & Scheduled */}
        <div className="bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] p-5 border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] hover:-translate-y-0.5 motion-reduce:transform-none transition-all flex flex-col justify-between min-h-[116px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AdminIconBadge variant="kpi" tone="green" icon={CheckCircle2} />
              <span className="text-[13px] font-medium leading-[1.35] text-[var(--admin-text-muted)]">
                Approved
              </span>
            </div>
            {returnMetrics.approvedCount > 0 ? (
              <span className="hidden text-[11px] font-semibold text-[var(--admin-success)] bg-[var(--admin-success-soft)] border border-transparent px-2 py-0.5 rounded-full sm:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-success)]" />
                Scheduled
              </span>
            ) : (
              <span className="hidden text-[11px] font-medium text-[var(--admin-text-primary)]/40 px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] sm:inline-flex">
                0 Dispatched
              </span>
            )}
          </div>
          <div>
            <div className="text-[28px] font-heading font-semibold tracking-[-0.02em] tabular-nums text-[var(--admin-text-primary)] leading-none">
              {returnMetrics.approvedCount}
            </div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1.5">
              ₹{returnMetrics.approvedValue.toLocaleString("en-IN")} reverse dispatched
            </div>
          </div>
        </div>

        {/* Card 4: Rejected Claims */}
        <div className="bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] p-5 border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] hover:-translate-y-0.5 motion-reduce:transform-none transition-all flex flex-col justify-between min-h-[116px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AdminIconBadge variant="kpi" tone="gray" icon={XCircle} />
              <span className="text-[13px] font-medium leading-[1.35] text-[var(--admin-text-muted)]">
                Rejected
              </span>
            </div>
            {returnMetrics.rejectedCount > 0 ? (
              <span className="hidden text-[11px] font-semibold text-[var(--admin-danger)] bg-[var(--admin-danger)]/10 border border-transparent px-2 py-0.5 rounded-full sm:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-danger)]" />
                Voided
              </span>
            ) : (
              <span className="hidden text-[11px] font-medium text-[var(--admin-text-primary)]/40 px-2 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] sm:inline-flex">
                0 Voided
              </span>
            )}
          </div>
          <div>
            <div className="text-[28px] font-heading font-semibold tracking-[-0.02em] tabular-nums text-[var(--admin-text-primary)] leading-none">
              {returnMetrics.rejectedCount}
            </div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1.5">
              Out of policy or mismatch
            </div>
          </div>
        </div>
      </div>

      {/* ── TOOLBAR ON CANVAS (ONE ROW, STACKS BELOW MD) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Status tabs as pills */}
        <div className="grid w-full grid-cols-2 gap-1.5 pb-1 md:flex md:w-auto md:flex-nowrap md:items-center md:pb-0">
          {[
            { id: "all", label: "All Returns", count: dateFilteredReturns.length },
            {
              id: "pending",
              label: "Pending Review",
              count: dateFilteredReturns.filter((r) => r.status === "pending").length,
            },
            {
              id: "approved",
              label: "Approved",
              count: dateFilteredReturns.filter((r) => r.status === "approved").length,
            },
            {
              id: "rejected",
              label: "Rejected",
              count: dateFilteredReturns.filter((r) => r.status === "rejected").length,
            },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                className={`flex w-full items-center justify-center rounded-[6px] px-3.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] md:w-auto md:justify-start ${
                  active
                    ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] font-semibold"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] border border-transparent font-medium"
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 text-[11px] tabular-nums text-[var(--admin-text-muted)] font-medium">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Search, Reason Filter, Date Range Picker */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search returns..."
              aria-label="Search returns"
              className="w-full pl-9 pr-8 py-2 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-[var(--admin-primary)] focus:ring-1 focus:ring-[var(--admin-primary)] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Reason Filter */}
          <AdminSelect
            value={reasonCategoryFilter}
            onValueChange={setReasonCategoryFilter}
            options={REASON_OPTIONS}
            className="w-full sm:w-48"
            triggerClassName="h-9 text-xs rounded-[8px] bg-[var(--admin-surface)] border-[var(--admin-border-strong)]"
            aria-label="Filter returns by reason"
          />

          {/* Date Range Trigger */}
          <AdminDateRangePicker
            currentFilter={dateFilter}
            onSelectFilter={(newFilter) => {
              setDateFilter(newFilter);
              triggerToast(`Date filter applied: ${newFilter.label}`, "info");
            }}
            orders={orders}
            compact={true}
            align="right"
            className="w-full sm:w-auto shrink-0"
            customTriggerLabel={dateScope.label}
          />
        </div>
      </div>

      {/* ── RETURNS MASTER TABLE CARD ── */}
      <div className="bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] overflow-hidden">
        {filteredReturns.length === 0 ? (
          <EmptyState
            icon={RotateCcw}
            title="No return requests found"
            description="No returns match your active date scope, reason, or search query."
            actionLabel="Clear filters"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="overflow-x-auto admin-scroll">
            <table className="w-full min-w-0 table-auto text-left border-collapse md:min-w-[700px] md:table-fixed xl:min-w-full" role="table">
              <thead>
                <tr className="border-b border-[var(--admin-border-strong)] text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--admin-text-primary)]/80 bg-[var(--admin-surface-2)] select-none">
                  <th className="hidden pl-5 pr-2.5 py-3 w-[130px] whitespace-nowrap md:table-cell">Return</th>
                  <th className="hidden px-2.5 py-3 w-[130px] whitespace-nowrap xl:table-cell">Customer</th>
                  <th className="pl-2 pr-2 py-3 whitespace-nowrap md:px-2.5 md:w-[240px] xl:w-[260px]">Item</th>
                  <th className="hidden px-2.5 py-3 whitespace-nowrap xl:table-cell">Reason</th>
                  <th className="pl-2 pr-2 py-3 w-[70px] text-right whitespace-nowrap md:pl-2.5 md:pr-5 md:w-[100px]">Refund</th>
                  <th className="pl-2 pr-2 py-3 whitespace-nowrap md:pl-5 md:pr-2.5 md:w-[110px]">Status</th>
                  <th className="px-2.5 py-3 w-[110px] whitespace-nowrap hidden 2xl:table-cell">Requested</th>
                  <th className="pl-2 pr-2 py-3 w-[48px] text-right whitespace-nowrap md:pl-2.5 md:pr-5 md:w-[124px]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {displayedReturns.map((ret) => {
                  return (
                    <tr
                      key={ret.id}
                      onClick={() => setSelectedReturn(ret)}
                      className="h-14 border-b border-[var(--admin-border)] hover:bg-[var(--admin-surface-hover)] transition-colors duration-150 cursor-pointer group"
                    >
                      {/* 1. Return: ID in font-mono white, below it order number in muted mono 11px */}
                      <td className="hidden pl-5 pr-2.5 py-3 align-middle md:table-cell">
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-mono font-bold text-[var(--admin-text-primary)] select-all truncate">
                            {ret.id}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-0.5 truncate">
                            {ret.orderId}
                          </span>
                        </div>
                      </td>

                      {/* 2. Customer: name in white, city below in muted (hidden below lg) */}
                      <td className="hidden px-2.5 py-3 align-middle xl:table-cell">
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-[var(--admin-text-primary)] truncate">
                            {ret.customerName}
                          </span>
                          <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate hidden lg:block">
                            {ret.customerCity}
                          </span>
                        </div>
                      </td>

                      {/* 3. Item: 40px thumbnail, product name, Color · Size · xQty below in muted (hidden below lg) */}
                      <td className="pl-2 pr-2 py-3 align-middle md:px-2.5">
                        <div className="flex items-center gap-2 min-w-0 md:gap-2.5">
                          <div className="h-9 w-9 rounded-[7px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] overflow-hidden shrink-0 flex items-center justify-center md:h-10 md:w-10 md:rounded-[8px]">
                            <Image
                              src={ret.item.imageUrl}
                              alt={ret.item.productName}
                              width={40}
                              height={40}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="max-w-[92px] truncate text-xs font-semibold text-[var(--admin-text-primary)] sm:text-[13px] md:max-w-none" title={ret.item.productName}>
                              {ret.item.productName}
                            </span>
                            <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate hidden lg:block">
                              {ret.item.colorName} · Size {ret.item.selectedSize} · x{ret.item.quantity}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 4. Reason: line 1 reason in white; line 2 customer feedback in muted, line-clamp-1 */}
                      <td className="hidden px-2.5 py-3 align-middle xl:table-cell">
                        <div className="flex flex-col min-w-0" title={ret.details ? `${ret.reason} — ${ret.details}` : ret.reason}>
                          <span className="text-xs font-medium text-[var(--admin-text-primary)] truncate">
                            {ret.reason}
                          </span>
                          {ret.details ? (
                            <span className="text-[11px] text-[var(--admin-text-muted)] line-clamp-1 mt-0.5">
                              {ret.details}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                              No additional feedback
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. Refund: font-heading font-bold tabular-nums right-aligned; payment method below in muted */}
                      <td className="pl-2 pr-2 py-3 align-middle text-right md:pl-2.5 md:pr-5">
                        <div className="flex flex-col items-end min-w-0">
                          <span className="text-xs sm:text-[13px] font-heading font-bold tabular-nums text-[var(--admin-text-primary)]">
                            ₹{ret.refundAmount.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 capitalize truncate">
                            {ret.paymentMethod || "Card"}
                          </span>
                        </div>
                      </td>

                      {/* 6. Status: 8px dot (token color) plus plain text */}
                      <td className="pl-2 pr-2 py-3 align-middle md:pl-5 md:pr-2.5">
                        <div className="flex items-center gap-1.5 md:gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              ret.status === "pending"
                                ? "bg-[var(--admin-warning)]"
                                : ret.status === "approved"
                                ? "bg-[var(--admin-success)]"
                                : "bg-[var(--admin-danger)]"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-[var(--admin-text-primary)] whitespace-nowrap">
                            {ret.status === "pending" ? "Pending" : ret.status === "approved" ? "Approved" : "Rejected"}
                          </span>
                        </div>
                      </td>

                      {/* 7. Requested: date in white, time below in muted (hidden below 2xl) */}
                      <td className="px-2.5 py-3 align-middle hidden 2xl:table-cell">
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-medium text-[var(--admin-text-primary)] truncate">
                            {ret.requestedAt.includes(",") ? ret.requestedAt.split(",")[0].trim() : ret.requestedAt}
                          </span>
                          <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate">
                            {ret.requestedAt.includes(",") ? ret.requestedAt.split(",")[1].trim() : "Recorded"}
                          </span>
                        </div>
                      </td>

                      {/* 8. Actions: Review/View button + ••• menu */}
                      <td className="pl-2 pr-2 py-3 align-middle text-right md:pl-2.5 md:pr-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-0.5 md:gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedReturn(ret);
                            }}
                            aria-label={`${ret.status === "pending" ? "Review" : "View"} return ${ret.id}`}
                            className="hidden h-8 px-3 rounded-[6px] bg-[var(--admin-surface)] hover:bg-[var(--admin-elevated)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] shrink-0 sm:inline-flex sm:items-center"
                          >
                            {ret.status === "pending" ? "Review" : "View"}
                          </button>
                          <ReturnRowMenu
                            returnItem={ret}
                            onInspect={() => setSelectedReturn(ret)}
                            onPrintSlip={() => handlePrintSlip(ret)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TABLE FOOTER WITH PAGINATION ── */}
        {filteredReturns.length > 0 && (
          <div className="p-4 sm:px-5 sm:py-4 bg-[var(--admin-surface-2)] border-t border-[var(--admin-border)] flex items-center justify-between gap-3">
            <div className="text-xs text-[var(--admin-text-muted)]">
              Showing{" "}
              <span className="tabular-nums font-mono text-[var(--admin-text-primary)]">
                {(currentPage - 1) * PAGE_SIZE + 1}
              </span>
              –
              <span className="tabular-nums font-mono text-[var(--admin-text-primary)]">
                {Math.min(currentPage * PAGE_SIZE, filteredReturns.length)}
              </span>{" "}
              of{" "}
              <span className="tabular-nums font-mono text-[var(--admin-text-primary)]">
                {filteredReturns.length}
              </span>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-[6px] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)]"
                  aria-label="Previous Page"
                >
                  <ChevronLeft size={13} />
                </button>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-6 h-6 rounded-[6px] text-xs font-semibold flex items-center justify-center transition-all cursor-pointer font-mono tabular-nums focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)] ${
                        currentPage === pageNum
                          ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] font-bold"
                          : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                      }`}
                      aria-label={`Page ${pageNum}`}
                      aria-current={currentPage === pageNum ? "page" : undefined}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-[6px] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-[var(--admin-primary)]"
                  aria-label="Next Page"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── DEEP INSPECTION & REVIEW MODAL ── */}
      {selectedReturn && (
        <div
          className="fixed inset-0 z-[10000] admin-scrim flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => {
            setSelectedReturn(null);
            setRejectingReturnId(null);
          }}
        >
          <div
            className="w-full max-w-2xl bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border-strong)] overflow-hidden flex flex-col max-h-[90vh] shadow-[var(--admin-shadow-popover)]"
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
          >
            {/* Modal Header */}
            <div className="p-6 pb-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-medium text-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] px-2.5 py-0.5 rounded-full">
                    Return Request
                  </span>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                      selectedReturn.status === "pending"
                        ? "bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border-transparent"
                        : selectedReturn.status === "approved"
                        ? "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border-transparent"
                        : "bg-[var(--admin-danger)]/10 text-[var(--admin-danger)] border-transparent"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        selectedReturn.status === "pending"
                          ? "bg-[var(--admin-warning)]"
                          : selectedReturn.status === "approved"
                          ? "bg-[var(--admin-success)]"
                          : "bg-[var(--admin-danger)]"
                      }`}
                    />
                    <span>{selectedReturn.status.toUpperCase()}</span>
                  </span>
                </div>
                <h3 className="text-xl font-bold font-mono text-[var(--admin-text-primary)] mt-1.5 flex items-center gap-2">
                  <span>{selectedReturn.id}</span>
                  <span className="text-xs font-normal font-sans text-[var(--admin-text-muted)]">
                    • Order #{selectedReturn.orderId}
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedReturn(null);
                  setRejectingReturnId(null);
                }}
                className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1 admin-scroll text-xs">
              {/* Status Outcome Banner - Clean Luxury Dark Surface */}
              {selectedReturn.status === "approved" ? (
                <div className="p-3.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-success-soft)] border border-transparent flex items-center justify-center text-[var(--admin-success)] shrink-0">
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-xs text-[var(--admin-text-primary)]">Reverse Pickup Dispatched</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Assigned Carrier: <strong className="text-[var(--admin-text-primary)]">{selectedCarrier || "BlueDart Reverse Express"}</strong> • Scheduled for customer pickup
                    </div>
                  </div>
                </div>
              ) : selectedReturn.status === "rejected" ? (
                <div className="p-3.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] flex items-center justify-center text-[var(--admin-danger)] shrink-0">
                    <XCircle size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-xs text-[var(--admin-text-primary)]">Return Request Closed &amp; Voided</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Claim closed per policy guidelines. Customer notified.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-warning-soft)] border border-transparent flex items-center justify-center text-[var(--admin-warning)] shrink-0">
                    <Clock size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-xs text-[var(--admin-text-primary)]">Pending Return Inspection</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Awaiting courier assignment • Action required within 24h SLA
                    </div>
                  </div>
                </div>
              )}

              {/* Product Info Card */}
              <div className="flex flex-col gap-4 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-[12px] bg-black/40 border border-[var(--admin-border-strong)] overflow-hidden shrink-0 flex items-center justify-center">
                    <Image
                      src={selectedReturn.item.imageUrl}
                      alt={selectedReturn.item.productName}
                      width={56}
                      height={56}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-[var(--admin-text-primary)] truncate">{selectedReturn.item.productName}</h4>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--admin-text-muted)]">
                      <span>Color: <strong className="text-[var(--admin-text-primary)] font-medium">{selectedReturn.item.colorName}</strong></span>
                      <span className="hidden sm:inline">•</span>
                      <span>Size: <strong className="text-[var(--admin-text-primary)] font-medium">{selectedReturn.item.selectedSize}</strong></span>
                      <span className="hidden sm:inline">•</span>
                      <span>Qty: <strong className="text-[var(--admin-text-primary)] font-medium">{selectedReturn.item.quantity}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--admin-text-muted)] block">
                    Refund Value
                  </span>
                  <span className="text-lg font-heading font-bold text-[var(--admin-text-primary)] tabular-nums block mt-0.5">
                    ₹{selectedReturn.refundAmount.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 block">
                    Original payment ({selectedReturn.paymentMethod.toUpperCase()})
                  </span>
                </div>
              </div>

              {/* Customer & Address Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] space-y-1.5">
                  <div className="font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] text-[11px]">
                    Customer
                  </div>
                  <div className="font-semibold text-sm text-[var(--admin-text-primary)]">{selectedReturn.customerName}</div>
                  <div className="text-[var(--admin-text-muted)] text-xs font-mono">
                    {selectedReturn.customerPhone}
                  </div>
                </div>

                <div className="p-4 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] space-y-1.5">
                  <div className="font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] text-[11px] flex items-center justify-between">
                    <span>Pickup Destination</span>
                    <span className="text-[var(--admin-text-muted)] font-normal normal-case">{selectedReturn.requestedAt}</span>
                  </div>
                  <div className="text-[var(--admin-text-primary)]/90 leading-relaxed font-medium">
                    {selectedReturn.customerAddress}
                  </div>
                </div>
              </div>

              {/* Customer Claim Reason & Admin Rejection Note */}
              <div className="p-4 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] space-y-2.5">
                <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] text-[11px]">
                    Return Claim Reason
                  </div>
                  <span className="max-w-full text-left text-[11px] font-semibold text-[var(--admin-text-primary)] px-2.5 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)]">
                    {selectedReturn.reason}
                  </span>
                </div>
                {selectedReturn.status === "rejected" ? (
                  <div className="mt-2.5 p-3 rounded-[8px] bg-[var(--admin-danger-soft)] border border-[var(--admin-border)] text-xs flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-md bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] flex items-center justify-center shrink-0 mt-0.5">
                      <XCircle size={12} />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                        Policy Decision Note
                      </div>
                      <p className="text-[var(--admin-text-primary)]/90 leading-relaxed font-medium">
                        {selectedReturn.details || "Exceeded return window"}
                      </p>
                    </div>
                  </div>
                ) : selectedReturn.details ? (
                  <div className="mt-2.5 p-3 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-xs">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] block mb-1">
                      Customer Remark
                    </span>
                    <p className="leading-relaxed text-[var(--admin-text-primary)]/90 font-medium">{selectedReturn.details}</p>
                  </div>
                ) : null}
              </div>

              {/* Courier Selection if approving */}
              {selectedReturn.status === "pending" && (
                <div className="p-4 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] text-[11px]">
                      Assign Reverse Logistics Courier
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--admin-text-primary)] px-2.5 py-0.5 rounded-full bg-[var(--admin-surface-hover)] border border-[var(--admin-border)]">
                      {selectedCarrier ? selectedCarrier.split(" ")[0] : "Select Carrier"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { name: "BlueDart", fullName: "BlueDart Reverse Express" },
                      { name: "Delhivery", fullName: "Delhivery Return Network" },
                      { name: "Shadowfax", fullName: "Shadowfax Speed Pickup" },
                    ].map((c) => {
                      const active = selectedCarrier === c.fullName;
                      return (
                        <button
                          key={c.fullName}
                          type="button"
                          onClick={() => setSelectedCarrier(c.fullName)}
                          className={`p-3 rounded-[8px] border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                            active
                              ? "bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-primary)] font-semibold shadow-[var(--admin-shadow-card)]"
                              : "bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] hover:border-[var(--admin-border-strong)]"
                          }`}
                        >
                          <span className="text-xs font-semibold">{c.name}</span>
                          <span className={`text-[11px] ${active ? "text-[var(--admin-text-primary)] font-medium" : "text-[var(--admin-text-muted)]"}`}>
                            {active ? "Selected" : "Available"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {rejectingReturnId === selectedReturn.id && (
                    <div className="space-y-2.5 p-3.5 rounded-[8px] bg-black/40 border border-[var(--admin-border-strong)] animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--admin-danger)]">
                          Rejection Reason Note:
                        </span>
                        <span className="text-[11px] text-[var(--admin-text-muted)]">Sent to customer notification</span>
                      </div>
                      <textarea
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="e.g. Return window expired, item tags removed, or damage mismatch..."
                        rows={3}
                        className="w-full p-3 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] text-xs text-[var(--admin-text-primary)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-primary)] transition-all"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRejectingReturnId(null)}
                          className="px-3.5 py-1.5 rounded-[8px] border border-[var(--admin-border-strong)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] text-xs font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(selectedReturn)}
                          className="px-4 py-1.5 rounded-[8px] bg-[var(--admin-danger)] hover:opacity-90 text-[var(--admin-text-primary)] font-medium text-xs transition-colors cursor-pointer"
                        >
                          Confirm Rejection
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="p-5 border-t border-[var(--admin-border)] flex flex-col gap-3 bg-[var(--admin-surface-2)]/40 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {selectedReturn.status === "approved" ? (
                  <button
                    type="button"
                    onClick={() => handlePrintSlip(selectedReturn)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)]/80 font-medium text-xs transition-all cursor-pointer"
                  >
                    <Printer size={13} />
                    <span>Print Return Voucher</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    {selectedReturn.status === "pending"
                      ? "Voucher generated upon approval"
                      : "Claim closed"}
                  </span>
                )}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                {selectedReturn.status === "pending" && !rejectingReturnId && (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectingReturnId(selectedReturn.id)}
                      className="px-4 py-2 rounded-[8px] border border-[var(--admin-border-strong)] hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-danger-soft)] text-[var(--admin-text-primary)]/70 hover:text-[var(--admin-danger)] font-medium text-xs transition-colors cursor-pointer"
                    >
                      Reject Claim
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedReturn)}
                      className="px-4 py-2 rounded-[8px] bg-[var(--admin-success)] hover:bg-[var(--admin-success)] text-[var(--admin-on-primary)] font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 "
                    >
                      <Check size={14} strokeWidth={2.5} />
                      <span>Approve &amp; Dispatch</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedReturn(null);
                    setRejectingReturnId(null);
                  }}
                  className="ml-auto px-4 py-2 rounded-[8px] bg-[var(--admin-surface-hover)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)]/90 font-medium text-xs transition-colors cursor-pointer sm:ml-0"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
