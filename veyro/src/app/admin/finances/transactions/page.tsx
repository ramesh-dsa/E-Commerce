"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  CreditCard,
  Download,
  Search,
  Eye,
  Check,
  Copy,
  ExternalLink,
  ArrowDownLeft,
  ArrowUpRight,
  Building,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Wallet,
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
  downloadTransactionsCSV,
  type TransactionExportItem,
} from "@/utils/adminExports";

// ── TYPES ────────────────────────────────────────────────────────────────────

export interface LedgerTransaction {
  id: string;
  gatewayPaymentId: string;
  orderId: string;
  order: OrderRecord;
  date: string;
  customerName: string;
  customerPhone: string;
  type: "capture" | "refund";
  paymentMethod: "UPI" | "Card" | "Netbanking" | "COD";
  grossAmount: number;
  gatewayFee: number;
  gstOnFee: number;
  netAmount: number;
  status: "settled" | "settling" | "refunded" | "pending";
  utr: string;
  settlementBatch: string;
}

type DirectionFilter = "all" | "captures" | "refunds" | "settled";

const PAYMENT_RAIL_OPTIONS = [
  { value: "all", label: "All Payment Rails" },
  { value: "UPI", label: "UPI (Instant Transfer)" },
  { value: "Card", label: "Credit / Debit Cards" },
  { value: "Netbanking", label: "Net Banking" },
  { value: "COD", label: "Cash on Delivery" },
];

const SETTLEMENT_STATUS_OPTIONS = [
  { value: "all", label: "All Settlement States" },
  { value: "settled", label: "Settled (UTR Verified)" },
  { value: "settling", label: "Settling (T+1 Escrow)" },
  { value: "refunded", label: "Refund Processed" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Date: Newest First" },
  { value: "oldest", label: "Date: Oldest First" },
  { value: "amount_high", label: "Gross: High to Low" },
  { value: "amount_low", label: "Gross: Low to High" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDecimals(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function TransactionsLedgerPage() {
  const { orders } = useUser();

  // Filters state
  const [activeTab, setActiveTab] = useState<DirectionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [railFilter, setRailFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOption, setSortOption] = useState("newest");

  // Drawer & Copy state
  const [inspectingTxn, setInspectingTxn] = useState<LedgerTransaction | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // Synthesize double-entry financial ledger from orders state
  const allTransactions = useMemo<LedgerTransaction[]>(() => {
    const list: LedgerTransaction[] = [];

    (orders || []).forEach((order) => {
      const isCod = (order.paymentMethod || "").toLowerCase() === "cod";
      const normalizedRail: "UPI" | "Card" | "Netbanking" | "COD" = isCod
        ? "COD"
        : (order.paymentMethod || "UPI").toLowerCase().includes("card")
        ? "Card"
        : (order.paymentMethod || "UPI").toLowerCase().includes("net")
        ? "Netbanking"
        : "UPI";

      // Gateway fee calculations (1.8% gateway fee + 18% GST on fee, 0 for COD until remitted)
      const feeRate = isCod ? 0.015 : 0.018;
      const rawFee = Math.round(order.total * feeRate);
      const gstOnFee = Math.round(rawFee * 0.18);
      const totalDeduction = rawFee + gstOnFee;
      const netSettled = order.total - totalDeduction;

      // Settlement status & UTR
      const isSettled = order.status === "Delivered" || order.status === "Shipped";
      const settlementStatus: "settled" | "settling" | "refunded" | "pending" = isSettled
        ? "settled"
        : order.status === "Returned"
        ? "refunded"
        : "settling";

      const orderSuffix = order.id.replace(/^VEY-/, "");
      const utr = `UTR-HDFC-${orderSuffix.slice(-5)}`;
      const batch = `BATCH-TIR-2026-${orderSuffix.slice(0, 4)}`;

      // 1. Inward Payment Capture (Credit)
      const captureTxn: LedgerTransaction = {
        id: `TXN-${orderSuffix}-CAP`,
        gatewayPaymentId: `pay_in_${orderSuffix.toLowerCase()}`,
        orderId: order.id,
        order,
        date: order.date,
        customerName: order.shippingAddress?.name || "Customer",
        customerPhone: order.shippingAddress?.phone || "N/A",
        type: "capture",
        paymentMethod: normalizedRail,
        grossAmount: order.total,
        gatewayFee: rawFee,
        gstOnFee,
        netAmount: netSettled,
        status: settlementStatus,
        utr,
        settlementBatch: batch,
      };
      list.push(captureTxn);

      // 2. If order has been returned/refunded, generate the Debit Refund event
      if (order.status === "Returned" || order.returnRequest?.status === "approved") {
        const refundTxn: LedgerTransaction = {
          id: `TXN-${orderSuffix}-RFND`,
          gatewayPaymentId: `rfnd_in_${orderSuffix.toLowerCase()}`,
          orderId: order.id,
          order,
          date: order.returnRequest?.requestedAt || order.date,
          customerName: order.shippingAddress?.name || "Customer",
          customerPhone: order.shippingAddress?.phone || "N/A",
          type: "refund",
          paymentMethod: normalizedRail,
          grossAmount: -order.total,
          gatewayFee: 0,
          gstOnFee: 0,
          netAmount: -order.total,
          status: "refunded",
          utr: `REV-${utr}`,
          settlementBatch: `${batch}-REV`,
        };
        list.push(refundTxn);
      }
    });

    return list;
  }, [orders]);

  // Overall Financial KPIs
  const kpis = useMemo(() => {
    let grossVolume = 0;
    let netSettled = 0;
    let refundTotal = 0;
    let totalGatewayFees = 0;
    let settledCount = 0;
    let capturesCount = 0;
    let refundsCount = 0;

    allTransactions.forEach((txn) => {
      if (txn.type === "capture") {
        grossVolume += txn.grossAmount;
        totalGatewayFees += txn.gatewayFee + txn.gstOnFee;
        capturesCount++;
        if (txn.status === "settled") {
          netSettled += txn.netAmount;
          settledCount++;
        }
      } else if (txn.type === "refund") {
        refundTotal += Math.abs(txn.grossAmount);
        refundsCount++;
      }
    });

    return {
      grossVolume,
      netSettled,
      refundTotal,
      totalGatewayFees,
      settledCount,
      capturesCount,
      refundsCount,
      totalCount: allTransactions.length,
    };
  }, [allTransactions]);

  // Filtered & Sorted Ledger
  const filteredTransactions = useMemo(() => {
    let list = [...allTransactions];

    // Direction tab filter
    if (activeTab === "captures") {
      list = list.filter((t) => t.type === "capture");
    } else if (activeTab === "refunds") {
      list = list.filter((t) => t.type === "refund");
    } else if (activeTab === "settled") {
      list = list.filter((t) => t.status === "settled");
    }

    // Payment rail filter
    if (railFilter !== "all") {
      list = list.filter((t) => t.paymentMethod === railFilter);
    }

    // Settlement status filter
    if (statusFilter !== "all") {
      list = list.filter((t) => t.status === statusFilter);
    }

    // Search filter
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter((t) => {
        return (
          t.id.toLowerCase().includes(query) ||
          t.gatewayPaymentId.toLowerCase().includes(query) ||
          t.orderId.toLowerCase().includes(query) ||
          t.customerName.toLowerCase().includes(query) ||
          t.utr.toLowerCase().includes(query)
        );
      });
    }

    // Sort order
    list.sort((a, b) => {
      if (sortOption === "amount_high") return Math.abs(b.grossAmount) - Math.abs(a.grossAmount);
      if (sortOption === "amount_low") return Math.abs(a.grossAmount) - Math.abs(b.grossAmount);
      if (sortOption === "oldest") {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    return list;
  }, [allTransactions, activeTab, railFilter, statusFilter, searchQuery, sortOption]);

  const handleExportCSV = () => {
    const exportItems: TransactionExportItem[] = filteredTransactions.map((t) => ({
      id: t.id,
      gatewayPaymentId: t.gatewayPaymentId,
      orderId: t.orderId,
      date: t.date,
      customerName: t.customerName,
      type: t.type,
      paymentMethod: t.paymentMethod,
      grossAmount: t.grossAmount,
      gatewayFee: t.gatewayFee,
      gstOnFee: t.gstOnFee,
      netAmount: t.netAmount,
      status: t.status,
      utr: t.utr,
    }));
    downloadTransactionsCSV(exportItems);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Finances &amp; Treasury"
        title="Transactions &amp; Gateway Ledger"
        subtitle="Real-time payment captures, gateway fee deductions, bank settlements, and customer refund payouts."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleExportCSV}
              className="cursor-pointer"
            >
              <Download size={15} />
              <span>Export Settlement Ledger (CSV)</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. OPERATIONAL KPI METRICS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross Payment Volume"
          value={formatCurrency(kpis.grossVolume)}
          hint={`${kpis.capturesCount} total payment capture events`}
          icon={CreditCard}
        />
        <StatCard
          label="Net Bank Settled"
          value={formatCurrency(kpis.netSettled)}
          hint="Directly deposited via HDFC UTR batches"
          icon={Building}
        />
        <StatCard
          label="Refunds Processed"
          value={formatCurrency(kpis.refundTotal)}
          hint={`${kpis.refundsCount} debit returns credited to customers`}
          icon={ArrowDownLeft}
        />
        <StatCard
          label="Gateway Processing Fees"
          value={formatCurrency(kpis.totalGatewayFees)}
          hint="1.8% gateway charges + 18% GST"
          icon={Wallet}
        />
      </div>

      {/* ── 3. FILTERING & SEARCH TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full sm:w-[190px]">
              <AdminSelect
                options={PAYMENT_RAIL_OPTIONS}
                value={railFilter}
                onValueChange={setRailFilter}
              />
            </div>
            <div className="w-full sm:w-[190px]">
              <AdminSelect
                options={SETTLEMENT_STATUS_OPTIONS}
                value={statusFilter}
                onValueChange={setStatusFilter}
              />
            </div>
            <div className="w-full sm:w-[200px]">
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
              { value: "all", label: "All Flows", count: kpis.totalCount },
              { value: "captures", label: "Captures (Credits)", count: kpis.capturesCount },
              { value: "refunds", label: "Refunds (Debits)", count: kpis.refundsCount },
              { value: "settled", label: "Settled to Bank", count: kpis.settledCount },
            ]}
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as DirectionFilter)}
            variant="segmented"
          />

          <div className="w-full sm:w-64">
            <Input
              leadingIcon={Search}
              placeholder="Search Txn ID, pay_id, UTR, or order..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              inputSize="sm"
            />
          </div>
        </div>
      </Toolbar>

      {/* ── 4. FINANCIAL LEDGER TABLE ────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        {filteredTransactions.length === 0 ? (
          <div className="py-12">
            <EmptyState
              title="No transactions found"
              description="No ledger records match your current filter and search parameters."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveTab("all");
                    setSearchQuery("");
                    setRailFilter("all");
                    setStatusFilter("all");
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
                <TH>Txn ID &amp; Gateway Ref</TH>
                <TH>Order Ref</TH>
                <TH>Timestamp</TH>
                <TH>Customer &amp; Rail</TH>
                <TH>Flow</TH>
                <TH className="text-right">Gross Amount</TH>
                <TH className="text-right">Gateway Fee</TH>
                <TH className="text-right">Net Bank Payout</TH>
                <TH>Settlement State</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {filteredTransactions.map((txn) => {
                const isCredit = txn.type === "capture";

                return (
                  <TR key={txn.id}>
                    {/* Txn ID & Gateway Ref */}
                    <TD>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[12px] font-semibold text-[var(--admin-text-primary)]">
                          {txn.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(txn.id, txn.id)}
                          className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)] transition-colors"
                          aria-label={`Copy transaction id ${txn.id}`}
                        >
                          {copiedId === txn.id ? (
                            <Check size={12} className="text-[var(--admin-success)]" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--admin-text-faint)]">
                        {txn.gatewayPaymentId}
                      </span>
                    </TD>

                    {/* Order Reference */}
                    <TD>
                      <Link
                        href={`/admin/orders`}
                        className="group inline-flex items-center gap-1 font-mono text-[12px] font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-primary)] transition-colors"
                      >
                        <span>{txn.orderId}</span>
                        <ExternalLink size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    </TD>

                    {/* Date */}
                    <TD>
                      <span className="tabular-nums text-[12px] text-[var(--admin-text-primary)]">
                        {txn.date}
                      </span>
                    </TD>

                    {/* Customer & Rail */}
                    <TD>
                      <span className="block font-medium text-[13px] text-[var(--admin-text-primary)] truncate max-w-[140px]">
                        {txn.customerName}
                      </span>
                      <div className="mt-0.5 flex items-center gap-1">
                        <Badge
                          variant={
                            txn.paymentMethod === "UPI"
                              ? "accent"
                              : txn.paymentMethod === "COD"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {txn.paymentMethod}
                        </Badge>
                      </div>
                    </TD>

                    {/* Flow Direction */}
                    <TD>
                      {isCredit ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--admin-success)]">
                          <ArrowUpRight size={13} />
                          <span>Capture</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--admin-danger)]">
                          <ArrowDownLeft size={13} />
                          <span>Refund</span>
                        </span>
                      )}
                    </TD>

                    {/* Gross Amount */}
                    <TD className="text-right">
                      <span
                        className={`tabular-nums font-semibold text-[13px] ${
                          isCredit ? "text-[var(--admin-text-primary)]" : "text-[var(--admin-danger)]"
                        }`}
                      >
                        {isCredit ? formatCurrency(txn.grossAmount) : `-${formatCurrency(Math.abs(txn.grossAmount))}`}
                      </span>
                    </TD>

                    {/* Gateway Fee */}
                    <TD className="text-right">
                      <span className="tabular-nums text-[12px] text-[var(--admin-text-muted)]">
                        {txn.gatewayFee > 0 ? `-${formatCurrency(txn.gatewayFee + txn.gstOnFee)}` : "—"}
                      </span>
                    </TD>

                    {/* Net Bank Payout */}
                    <TD className="text-right">
                      <span
                        className={`tabular-nums font-semibold text-[13px] ${
                          isCredit ? "text-[var(--admin-primary)]" : "text-[var(--admin-danger)]"
                        }`}
                      >
                        {isCredit ? formatCurrency(txn.netAmount) : `-${formatCurrency(Math.abs(txn.netAmount))}`}
                      </span>
                    </TD>

                    {/* Settlement State */}
                    <TD>
                      {txn.status === "settled" ? (
                        <div>
                          <Badge variant="success" dot>Settled</Badge>
                          <span className="mt-0.5 block font-mono text-[10px] text-[var(--admin-text-faint)] truncate max-w-[110px]">
                            {txn.utr}
                          </span>
                        </div>
                      ) : txn.status === "refunded" ? (
                        <Badge variant="danger" dot>Refunded</Badge>
                      ) : (
                        <div>
                          <Badge variant="warning" dot>Settling T+1</Badge>
                          <span className="mt-0.5 block text-[10px] text-[var(--admin-text-faint)]">
                            Pending Escrow
                          </span>
                        </div>
                      )}
                    </TD>

                    {/* Action */}
                    <TD className="text-right">
                      <IconButton
                        aria-label={`Inspect financial details for ${txn.id}`}
                        size="sm"
                        onClick={() => setInspectingTxn(txn)}
                        className="cursor-pointer"
                        title="Inspect Treasury & Fee Details"
                      >
                        <Eye size={15} />
                      </IconButton>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>

      {/* ── 5. TRANSACTION DETAIL DRAWER ─────────────────────────────────────── */}
      <Drawer
        open={Boolean(inspectingTxn)}
        onClose={() => setInspectingTxn(null)}
        title={
          inspectingTxn ? (
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[var(--admin-text-primary)]">
                {inspectingTxn.id}
              </span>
              <Badge variant={inspectingTxn.type === "capture" ? "success" : "danger"}>
                {inspectingTxn.type === "capture" ? "Credit Capture" : "Debit Refund"}
              </Badge>
            </div>
          ) : null
        }
        description={
          inspectingTxn ? (
            <span>Treasury &amp; Gateway Settlement Audit Record</span>
          ) : null
        }
        size="lg"
        footer={
          inspectingTxn && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  handleCopy(
                    `Txn: ${inspectingTxn.id}\nGateway: ${inspectingTxn.gatewayPaymentId}\nOrder: ${inspectingTxn.orderId}\nUTR: ${inspectingTxn.utr}\nGross: ${inspectingTxn.grossAmount}\nNet: ${inspectingTxn.netAmount}`,
                    "audit-record"
                  )
                }
                className="cursor-pointer"
              >
                {copiedId === "audit-record" ? (
                  <>
                    <Check size={14} className="text-[var(--admin-success)]" />
                    <span>Audit Data Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copy Audit Record</span>
                  </>
                )}
              </Button>
              <Link href="/admin/orders">
                <Button variant="primary" size="sm" className="cursor-pointer">
                  <span>View Linked Order</span>
                </Button>
              </Link>
            </div>
          )
        }
      >
        {inspectingTxn && (
          <div className="space-y-6 text-[13px]">
            {/* Bank Deposit Overview */}
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-text-muted)]">
                    <Building size={14} />
                    <span>Receiving Treasury Account</span>
                  </div>
                  <h4 className="mt-1 font-heading font-bold text-[15px] text-[var(--admin-text-primary)]">
                    HDFC Bank Current Account •••• 9821
                  </h4>
                  <p className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                    Branch: Tirupur Main Textile Hub • IFSC: HDFC0001892
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant={inspectingTxn.status === "settled" ? "success" : "warning"}>
                    {inspectingTxn.status === "settled" ? "Funds Wired to Bank" : "Pending Settlement"}
                  </Badge>
                  <p className="mt-1.5 tabular-nums text-[11px] text-[var(--admin-text-muted)]">
                    {inspectingTxn.date}
                  </p>
                </div>
              </div>
            </div>

            {/* Reconciliation Reference Metadata */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-[10px] border border-[var(--admin-border)] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                  Gateway &amp; Banking References
                </p>
                <div className="mt-2 space-y-2 text-[12px]">
                  <div>
                    <span className="text-[var(--admin-text-muted)]">Gateway Payment ID:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-[var(--admin-text-primary)]">
                        {inspectingTxn.gatewayPaymentId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(inspectingTxn.gatewayPaymentId, "gw-id")}
                        className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)]"
                        aria-label="Copy gateway payment id"
                      >
                        {copiedId === "gw-id" ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[var(--admin-text-muted)]">Bank Settlement UTR:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-[var(--admin-text-primary)]">
                        {inspectingTxn.utr}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(inspectingTxn.utr, "utr-id")}
                        className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)]"
                        aria-label="Copy bank UTR"
                      >
                        {copiedId === "utr-id" ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[var(--admin-text-muted)]">Settlement Batch:</span>
                    <span className="block font-mono text-[var(--admin-text-primary)]">
                      {inspectingTxn.settlementBatch}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[10px] border border-[var(--admin-border)] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                  Payer / Order Particulars
                </p>
                <div className="mt-2 space-y-1.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Customer:</span>
                    <span className="font-semibold text-[var(--admin-text-primary)]">
                      {inspectingTxn.customerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Phone:</span>
                    <span className="text-[var(--admin-text-primary)]">
                      {inspectingTxn.customerPhone}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Payment Rail:</span>
                    <span className="font-semibold uppercase text-[var(--admin-primary)]">
                      {inspectingTxn.paymentMethod}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Order ID:</span>
                    <span className="font-mono text-[var(--admin-text-primary)]">
                      {inspectingTxn.orderId}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Waterfall Financial Reconciliation */}
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)]">
                Waterfall Treasury Reconciliation
              </p>
              <div className="space-y-2 text-[12px]">
                <div className="flex justify-between text-[var(--admin-text-primary)]">
                  <span>Gross Transaction Captured</span>
                  <span className="tabular-nums font-semibold">
                    {formatDecimals(inspectingTxn.grossAmount)}
                  </span>
                </div>

                {inspectingTxn.gatewayFee > 0 && (
                  <>
                    <div className="flex justify-between text-[var(--admin-text-muted)]">
                      <span>Gateway Commission (1.8% Razorpay Rate)</span>
                      <span className="tabular-nums">
                        -{formatDecimals(inspectingTxn.gatewayFee)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[var(--admin-text-muted)]">
                      <span>Statutory GST on Commission (18%)</span>
                      <span className="tabular-nums">
                        -{formatDecimals(inspectingTxn.gstOnFee)}
                      </span>
                    </div>

                    <div className="flex justify-between border-t border-[var(--admin-border)] pt-1 text-[11px] text-[var(--admin-text-faint)]">
                      <span>Total Processor Deductions</span>
                      <span className="tabular-nums">
                        -{formatDecimals(inspectingTxn.gatewayFee + inspectingTxn.gstOnFee)}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between border-t border-[var(--admin-border-strong)] pt-2.5 text-[15px] font-bold text-[var(--admin-text-primary)]">
                  <span>Net Credited to HDFC Bank A/c</span>
                  <span className="tabular-nums font-heading text-[var(--admin-primary)]">
                    {formatDecimals(inspectingTxn.netAmount)}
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
