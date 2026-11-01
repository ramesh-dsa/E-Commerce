"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Printer,
  Download,
  Search,
  Eye,
  CheckSquare,
  Square,
  Check,
  Copy,
  ExternalLink,
  Receipt,
  Layers,
  ArrowUpDown,
  Filter,
  PackageCheck,
  Building2,
  Calendar,
  X,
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
  EmptyState,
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
  generateInvoiceHtml,
  printOrDownloadOrderSlip,
  generatePackingSlipHtml,
  printOrDownloadPackingSlip,
  printOrDownloadBatchPackingSlips,
  downloadInvoicesCSV,
} from "@/utils/adminExports";

// ── TYPES & HELPERS ──────────────────────────────────────────────────────────

type StatusFilter = "all" | "paid" | "pending_slip" | "cancelled";

const PAYMENT_OPTIONS = [
  { value: "all", label: "All Payment Methods" },
  { value: "upi", label: "UPI (Instant Transfer)" },
  { value: "card", label: "Credit / Debit Card" },
  { value: "netbanking", label: "Net Banking" },
  { value: "cod", label: "Cash on Delivery" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Date: Newest First" },
  { value: "oldest", label: "Date: Oldest First" },
  { value: "amount_high", label: "Amount: High to Low" },
  { value: "amount_low", label: "Amount: Low to High" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getCityState(addressStr?: string): { city: string; state: string } {
  if (!addressStr) return { city: "Chennai", state: "Tamil Nadu" };
  const parts = addressStr.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      city: parts[parts.length - 2],
      state: parts[parts.length - 1],
    };
  }
  return { city: parts[0] || "Chennai", state: "Tamil Nadu" };
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function InvoicesAndSlipsPage() {
  const { orders } = useUser();

  // Search & Filters state
  const [activeTab, setActiveTab] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sortOption, setSortOption] = useState("newest");

  // Selection state for batch operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inspection Drawer state
  const [inspectingOrder, setInspectingOrder] = useState<OrderRecord | null>(null);
  const [previewSlipOrder, setPreviewSlipOrder] = useState<OrderRecord | null>(null);

  // Copy helper
  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // Compute Invoice-specific metadata for each order
  const invoiceData = useMemo(() => {
    return (orders || []).map((order) => {
      const invoiceNumber = `INV-${order.id.replace(/^VEY-/, "")}`;
      const taxableValue = Math.round(order.total / 1.18);
      const totalGst = order.total - taxableValue;
      const cgst = Math.round(totalGst / 2);
      const sgst = totalGst - cgst;
      const isCancelled = order.status === "Cancelled" || order.status === "Returned";
      const isPaid = !isCancelled;
      const isPendingSlip = order.status === "Confirmed" || order.status === "Processing";

      return {
        order,
        invoiceNumber,
        taxableValue,
        totalGst,
        cgst,
        sgst,
        isCancelled,
        isPaid,
        isPendingSlip,
      };
    });
  }, [orders]);

  // Overall Operational KPIs
  const stats = useMemo(() => {
    let totalInvoiced = 0;
    let totalGstAccrued = 0;
    let paidCount = 0;
    let pendingSlipCount = 0;

    invoiceData.forEach(({ order, isCancelled, isPaid, isPendingSlip, totalGst }) => {
      if (!isCancelled) {
        totalInvoiced += order.total;
        totalGstAccrued += totalGst;
      }
      if (isPaid) paidCount++;
      if (isPendingSlip) pendingSlipCount++;
    });

    return {
      totalInvoiced,
      totalGstAccrued,
      paidCount,
      pendingSlipCount,
      totalCount: invoiceData.length,
    };
  }, [invoiceData]);

  // Filtered & Sorted Invoices
  const filteredInvoices = useMemo(() => {
    let list = [...invoiceData];

    // Tab filter
    if (activeTab === "paid") {
      list = list.filter((i) => i.isPaid && !i.isCancelled);
    } else if (activeTab === "pending_slip") {
      list = list.filter((i) => i.isPendingSlip);
    } else if (activeTab === "cancelled") {
      list = list.filter((i) => i.isCancelled);
    }

    // Payment mode filter
    if (paymentFilter !== "all") {
      list = list.filter((i) => {
        const method = (i.order.paymentMethod || "upi").toLowerCase();
        return method.includes(paymentFilter.toLowerCase());
      });
    }

    // Search query filter
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter(({ order, invoiceNumber }) => {
        const name = (order.shippingAddress?.name || "").toLowerCase();
        const phone = (order.shippingAddress?.phone || "").toLowerCase();
        const address = (order.shippingAddress?.address || "").toLowerCase();
        const orderId = order.id.toLowerCase();
        const invNum = invoiceNumber.toLowerCase();

        return (
          invNum.includes(query) ||
          orderId.includes(query) ||
          name.includes(query) ||
          phone.includes(query) ||
          address.includes(query)
        );
      });
    }

    // Sort order
    list.sort((a, b) => {
      if (sortOption === "amount_high") return b.order.total - a.order.total;
      if (sortOption === "amount_low") return a.order.total - b.order.total;
      if (sortOption === "oldest") {
        return new Date(a.order.date).getTime() - new Date(b.order.date).getTime();
      }
      // default: newest first
      return new Date(b.order.date).getTime() - new Date(a.order.date).getTime();
    });

    return list;
  }, [invoiceData, activeTab, paymentFilter, searchQuery, sortOption]);

  // Selected orders for batch print / batch export
  const selectedOrders = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return orders.filter((o) => selectedSet.has(o.id));
  }, [orders, selectedIds]);

  // Checkbox handlers
  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredInvoices.length && filteredInvoices.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredInvoices.map((i) => i.order.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBatchPrintSlips = () => {
    if (selectedOrders.length === 0) return;
    printOrDownloadBatchPackingSlips(selectedOrders);
  };

  const handleExportCSV = () => {
    const ordersToExport = selectedOrders.length > 0 ? selectedOrders : filteredInvoices.map((i) => i.order);
    downloadInvoicesCSV(ordersToExport);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Finances &amp; Statutory Compliance"
        title="Invoices &amp; Packing Slips"
        subtitle="GST tax invoice register, statutory tax documentation, and warehouse pick/pack slips."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleExportCSV}
              className="cursor-pointer"
            >
              <Download size={15} />
              <span>
                {selectedIds.length > 0
                  ? `Export Selected (${selectedIds.length})`
                  : "Export Register (CSV)"}
              </span>
            </Button>

            <Button
              variant="primary"
              onClick={handleBatchPrintSlips}
              disabled={selectedIds.length === 0}
              className="cursor-pointer"
            >
              <Printer size={15} />
              <span>
                {selectedIds.length > 0
                  ? `Batch Print Slips (${selectedIds.length})`
                  : "Batch Print Slips"}
              </span>
            </Button>
          </div>
        }
      />

      {/* ── 2. OPERATIONAL KPI METRICS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Invoiced Value"
          value={formatCurrency(stats.totalInvoiced)}
          hint="Gross invoice billing volume"
          icon={Receipt}
        />
        <StatCard
          label="GST Accrued (18%)"
          value={formatCurrency(stats.totalGstAccrued)}
          hint="CGST 9% + SGST 9% statutory schedule"
          icon={Building2}
        />
        <StatCard
          label="Invoices Dispatched"
          value={stats.paidCount.toString()}
          hint={`${stats.totalCount} lifetime documentation records`}
          icon={FileText}
        />
        <StatCard
          label="Pending Warehouse Slips"
          value={stats.pendingSlipCount.toString()}
          hint="Orders awaiting pick & pack printing"
          icon={PackageCheck}
        />
      </div>

      {/* ── 3. FILTERING & SEARCH TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full sm:w-[200px]">
              <AdminSelect
                options={PAYMENT_OPTIONS}
                value={paymentFilter}
                onValueChange={setPaymentFilter}
              />
            </div>
            <div className="w-full sm:w-[210px]">
              <AdminSelect
                options={SORT_OPTIONS}
                value={sortOption}
                onValueChange={setSortOption}
              />
            </div>
          </div>
        }
      >
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <Tabs
            items={[
              { value: "all", label: "All Documents", count: stats.totalCount },
              { value: "paid", label: "Paid & Invoiced", count: stats.paidCount },
              { value: "pending_slip", label: "Pending Slips", count: stats.pendingSlipCount },
              { value: "cancelled", label: "Refunded / Cancelled" },
            ]}
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as StatusFilter)}
            variant="segmented"
          />

          <div className="w-full sm:w-64">
            <Input
              leadingIcon={Search}
              placeholder="Search invoice, order, or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              inputSize="sm"
            />
          </div>
        </div>
      </Toolbar>

      {/* ── 4. BATCH ACTIONS BAR (WHEN ITEMS SELECTED) ───────────────────────── */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--admin-text-primary)]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--admin-primary)] text-[10px] font-bold text-white">
              {selectedIds.length}
            </span>
            <span>Document records selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleBatchPrintSlips}
              className="cursor-pointer text-xs"
            >
              <Printer size={14} />
              <span>Print Selected Slips</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds([])}
              className="cursor-pointer text-xs"
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* ── 5. DOCUMENT LEDGER TABLE ─────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        {filteredInvoices.length === 0 ? (
          <div className="py-12">
            <EmptyState
              title="No invoices or slips found"
              description="No documents match your current search and filter parameters."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveTab("all");
                    setSearchQuery("");
                    setPaymentFilter("all");
                  }}
                  className="mt-3 cursor-pointer"
                >
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <Table density="comfortable">
            <THead>
              <TR hover={false}>
                <TH className="w-10">
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="flex h-5 w-5 cursor-pointer items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    aria-label="Select all invoices"
                  >
                    {selectedIds.length === filteredInvoices.length && filteredInvoices.length > 0 ? (
                      <CheckSquare size={16} className="text-[var(--admin-primary)]" />
                    ) : (
                      <Square size={16} />
                    )}
                  </button>
                </TH>
                <TH>Invoice #</TH>
                <TH>Order Ref</TH>
                <TH>Date &amp; Time</TH>
                <TH>Customer &amp; City</TH>
                <TH>Payment Mode</TH>
                <TH>Tax (GST 18%)</TH>
                <TH className="text-right">Total Invoiced</TH>
                <TH>Slip Status</TH>
                <TH className="text-right">Document Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filteredInvoices.map(
                ({ order, invoiceNumber, cgst, sgst, totalGst, isCancelled, isPendingSlip }) => {
                  const isSelected = selectedIds.includes(order.id);
                  const { city, state } = getCityState(order.shippingAddress?.address);
                  const paymentMethod = (order.paymentMethod || "UPI").toUpperCase();

                  return (
                    <TR key={order.id} className={isSelected ? "bg-[var(--admin-surface-2)]/60" : undefined}>
                      {/* Checkbox */}
                      <TD className="w-10">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectOne(order.id)}
                          className="flex h-5 w-5 cursor-pointer items-center justify-center text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                          aria-label={`Select invoice for order ${order.id}`}
                        >
                          {isSelected ? (
                            <CheckSquare size={16} className="text-[var(--admin-primary)]" />
                          ) : (
                            <Square size={16} />
                          )}
                        </button>
                      </TD>

                      {/* Invoice Number */}
                      <TD>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[12px] font-semibold text-[var(--admin-text-primary)]">
                            {invoiceNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(invoiceNumber, invoiceNumber)}
                            className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)] transition-colors"
                            aria-label="Copy invoice number"
                          >
                            {copiedId === invoiceNumber ? (
                              <Check size={12} className="text-[var(--admin-success)]" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </div>
                        <span className="text-[10px] text-[var(--admin-text-faint)]">
                          GST Tax Invoice
                        </span>
                      </TD>

                      {/* Order Reference */}
                      <TD>
                        <Link
                          href={`/admin/orders`}
                          className="group inline-flex items-center gap-1 font-mono text-[12px] font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-primary)] transition-colors"
                        >
                          <span>{order.id}</span>
                          <ExternalLink size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                        <span className="block text-[11px] text-[var(--admin-text-faint)]">
                          {order.itemsCount || order.items?.length || 1} item(s)
                        </span>
                      </TD>

                      {/* Date */}
                      <TD>
                        <span className="tabular-nums text-[12px] text-[var(--admin-text-primary)]">
                          {order.date}
                        </span>
                      </TD>

                      {/* Customer & City */}
                      <TD>
                        <span className="block font-medium text-[13px] text-[var(--admin-text-primary)] truncate max-w-[150px]">
                          {order.shippingAddress?.name || "Customer"}
                        </span>
                        <span className="block text-[11px] text-[var(--admin-text-muted)]">
                          {city}, {state}
                        </span>
                      </TD>

                      {/* Payment Mode */}
                      <TD>
                        <Badge
                          variant={
                            paymentMethod === "UPI"
                              ? "accent"
                              : paymentMethod === "COD"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {paymentMethod}
                        </Badge>
                      </TD>

                      {/* Tax Split */}
                      <TD>
                        <div className="tabular-nums font-medium text-[12px] text-[var(--admin-text-primary)]">
                          {formatCurrency(totalGst)}
                        </div>
                        <div className="tabular-nums text-[10px] text-[var(--admin-text-faint)]">
                          CGST {formatCurrency(cgst)} · SGST {formatCurrency(sgst)}
                        </div>
                      </TD>

                      {/* Total Invoiced */}
                      <TD className="text-right">
                        <span className="tabular-nums font-semibold text-[13px] text-[var(--admin-text-primary)]">
                          {formatCurrency(order.total)}
                        </span>
                      </TD>

                      {/* Slip Status */}
                      <TD>
                        {isCancelled ? (
                          <Badge variant="danger">Cancelled</Badge>
                        ) : isPendingSlip ? (
                          <Badge variant="warning" dot>Pending Slip</Badge>
                        ) : (
                          <Badge variant="success" dot>Dispatched</Badge>
                        )}
                      </TD>

                      {/* Document Actions */}
                      <TD className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Print Invoice */}
                          <button
                            type="button"
                            onClick={() => printOrDownloadOrderSlip(order)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 text-[11px] font-medium text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] hover:border-[var(--admin-border-hover)] transition-colors cursor-pointer"
                            aria-label={`Print official tax invoice for ${order.id}`}
                            title="Print Statutory GST Tax Invoice"
                          >
                            <FileText size={13} className="text-[var(--admin-primary)]" />
                            <span>Invoice</span>
                          </button>

                          {/* Print Packing Slip */}
                          <button
                            type="button"
                            onClick={() => printOrDownloadPackingSlip(order)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 text-[11px] font-medium text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] hover:border-[var(--admin-border-hover)] transition-colors cursor-pointer"
                            aria-label={`Print warehouse packing slip for ${order.id}`}
                            title="Print Warehouse Packing & Pick Slip"
                          >
                            <Printer size={13} className="text-[var(--admin-text-muted)]" />
                            <span>Slip</span>
                          </button>

                          {/* View Drawer */}
                          <IconButton
                            aria-label={`View details for ${order.id}`}
                            size="sm"
                            onClick={() => setInspectingOrder(order)}
                            className="cursor-pointer"
                            title="Inspect Financial Particulars"
                          >
                            <Eye size={15} />
                          </IconButton>
                        </div>
                      </TD>
                    </TR>
                  );
                }
              )}
            </TBody>
          </Table>
        )}
      </div>

      {/* ── 6. INVOICE INSPECTION DRAWER ─────────────────────────────────────── */}
      <Drawer
        open={Boolean(inspectingOrder)}
        onClose={() => setInspectingOrder(null)}
        title={
          inspectingOrder ? (
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[var(--admin-text-primary)]">
                INV-{inspectingOrder.id.replace(/^VEY-/, "")}
              </span>
              <Badge variant="neutral">GST Registered</Badge>
            </div>
          ) : null
        }
        description={
          inspectingOrder ? (
            <span>Statutory invoice record for Order #{inspectingOrder.id}</span>
          ) : null
        }
        size="lg"
        footer={
          inspectingOrder && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => printOrDownloadPackingSlip(inspectingOrder)}
                className="cursor-pointer"
              >
                <Printer size={14} />
                <span>Print Packing Slip</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => printOrDownloadOrderSlip(inspectingOrder)}
                className="cursor-pointer"
              >
                <FileText size={14} />
                <span>Print Tax Invoice</span>
              </Button>
            </div>
          )
        }
      >
        {inspectingOrder && (
          <div className="space-y-6 text-[13px]">
            {/* Atelier & Tax Credentials */}
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-heading font-bold text-[14px] text-[var(--admin-text-primary)]">
                    VEYRO Atelier Operations
                  </h4>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Master Mills Hub • Tirupur, Tamil Nadu 641601
                  </p>
                  <p className="mt-1 font-mono text-[11px] font-semibold text-[var(--admin-primary)]">
                    GSTIN: 33AAACV9821R1Z8
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="accent">Original for Recipient</Badge>
                  <p className="mt-1.5 tabular-nums text-[11px] text-[var(--admin-text-muted)]">
                    Date: {inspectingOrder.date}
                  </p>
                </div>
              </div>
            </div>

            {/* Billed To / Shipped To */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-[10px] border border-[var(--admin-border)] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                  Customer Billing &amp; Shipping Address
                </p>
                <p className="mt-1 font-semibold text-[13px] text-[var(--admin-text-primary)]">
                  {inspectingOrder.shippingAddress?.name || "Customer"}
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--admin-text-muted)]">
                  {inspectingOrder.shippingAddress?.address}
                  {inspectingOrder.shippingAddress?.pincode && ` - ${inspectingOrder.shippingAddress.pincode}`}
                </p>
                <p className="mt-1 text-[11px] text-[var(--admin-text-muted)]">
                  Phone: <strong>{inspectingOrder.shippingAddress?.phone || "N/A"}</strong>
                </p>
              </div>

              <div className="rounded-[10px] border border-[var(--admin-border)] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                  Payment &amp; Logistics Particulars
                </p>
                <div className="mt-1 space-y-1 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Payment Mode:</span>
                    <span className="font-semibold uppercase text-[var(--admin-text-primary)]">
                      {inspectingOrder.paymentMethod || "Prepaid"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Fulfillment:</span>
                    <span className="font-semibold text-[var(--admin-primary)]">
                      {inspectingOrder.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Estimated SLA:</span>
                    <span className="text-[var(--admin-text-primary)]">
                      {inspectingOrder.estimatedDelivery || "Standard 2-4 Days"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                Garment / Item Breakdown
              </p>
              <div className="overflow-hidden rounded-[8px] border border-[var(--admin-border)]">
                <table className="w-full text-[12px]">
                  <thead className="bg-[var(--admin-surface-2)] text-left text-[11px] font-bold uppercase text-[var(--admin-text-muted)]">
                    <tr>
                      <th className="px-3 py-2">Item Description</th>
                      <th className="px-3 py-2 text-center">Qty</th>
                      <th className="px-3 py-2 text-right">Unit Price</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {(inspectingOrder.items || []).map((item, idx) => (
                      <tr key={idx} className="hover:bg-[var(--admin-surface-hover)]">
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-[var(--admin-text-primary)]">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--admin-text-faint)]">
                            {item.colorName ? `${item.colorName} • ` : ""}
                            {item.selectedSize ? `Size: ${item.selectedSize}` : ""}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-center tabular-nums">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-[var(--admin-text-muted)]">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-[var(--admin-text-primary)]">
                          {formatCurrency(item.totalPrice || item.unitPrice * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Statutory Tax Summary */}
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4">
              <div className="space-y-1.5 text-[12px]">
                <div className="flex justify-between text-[var(--admin-text-muted)]">
                  <span>Gross Items Subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(inspectingOrder.subtotal || inspectingOrder.total)}
                  </span>
                </div>

                {((inspectingOrder.couponDiscount || 0) + (inspectingOrder.bundleDiscount || 0) > 0) && (
                  <div className="flex justify-between text-[var(--admin-success)]">
                    <span>
                      Promotional Savings
                      {inspectingOrder.couponCode ? ` (${inspectingOrder.couponCode})` : ""}
                    </span>
                    <span className="tabular-nums">
                      -{formatCurrency((inspectingOrder.couponDiscount || 0) + (inspectingOrder.bundleDiscount || 0))}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[var(--admin-text-muted)]">
                  <span>Shipping &amp; Handling</span>
                  <span className="tabular-nums">
                    {inspectingOrder.shippingCost ? formatCurrency(inspectingOrder.shippingCost) : "FREE"}
                  </span>
                </div>

                <div className="my-2 border-t border-[var(--admin-border)] pt-2 space-y-1">
                  <div className="flex justify-between text-[11px] text-[var(--admin-text-muted)]">
                    <span>Net Taxable Supply (excl. 18% GST)</span>
                    <span className="tabular-nums">
                      {formatCurrency(Math.round(inspectingOrder.total / 1.18))}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--admin-text-muted)]">
                    <span>Central GST (CGST @ 9%)</span>
                    <span className="tabular-nums">
                      {formatCurrency(Math.round((inspectingOrder.total - Math.round(inspectingOrder.total / 1.18)) / 2))}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--admin-text-muted)]">
                    <span>State GST (SGST @ 9%)</span>
                    <span className="tabular-nums">
                      {formatCurrency(inspectingOrder.total - Math.round(inspectingOrder.total / 1.18) - Math.round((inspectingOrder.total - Math.round(inspectingOrder.total / 1.18)) / 2))}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between border-t border-[var(--admin-border-strong)] pt-2 text-[14px] font-bold text-[var(--admin-text-primary)]">
                  <span>Total Tax-Inclusive Amount</span>
                  <span className="tabular-nums font-heading">
                    {formatCurrency(inspectingOrder.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
