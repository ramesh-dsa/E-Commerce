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
  Wallet,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  Banknote,
  Sparkles,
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

const PAGE_SIZE_OPTIONS = [
  { value: "8", label: "8 per page" },
  { value: "15", label: "15 per page" },
  { value: "25", label: "25 per page" },
  { value: "50", label: "50 per page" },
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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Drawer & Copy state
  const [inspectingTxn, setInspectingTxn] = useState<LedgerTransaction | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // Reset pagination on filter or search updates
  const handleTabChange = (val: DirectionFilter) => {
    setActiveTab(val);
    setCurrentPage(1);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const handleRailChange = (val: string) => {
    setRailFilter(val);
    setCurrentPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const handleSortChange = (val: string) => {
    setSortOption(val);
    setCurrentPage(1);
  };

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
    let inTransitEscrow = 0;
    let refundTotal = 0;
    let totalGatewayFees = 0;
    let settledCount = 0;
    let settlingCount = 0;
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
        } else if (txn.status === "settling") {
          inTransitEscrow += txn.netAmount;
          settlingCount++;
        }
      } else if (txn.type === "refund") {
        refundTotal += Math.abs(txn.grossAmount);
        refundsCount++;
      }
    });

    return {
      grossVolume,
      netSettled,
      inTransitEscrow,
      refundTotal,
      totalGatewayFees,
      settledCount,
      settlingCount,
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

  // Paginated subset
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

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

  // Helper for Payment Rail Icon
  const getRailIcon = (rail: LedgerTransaction["paymentMethod"]) => {
    switch (rail) {
      case "UPI":
        return <Smartphone size={11} className="text-[var(--admin-primary)]" />;
      case "Card":
        return <CreditCard size={11} className="text-[var(--admin-text-muted)]" />;
      case "Netbanking":
        return <Building size={11} className="text-[var(--admin-text-muted)]" />;
      case "COD":
      default:
        return <Banknote size={11} className="text-amber-600" />;
    }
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

      {/* ── 2B. TREASURY LIQUIDITY & ESCROW STATUS STRIP ─────────────────────── */}
      <div className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-[var(--admin-text-primary)]">
              Treasury Liquidity Balance:
            </span>
            <span className="font-mono font-bold text-[var(--admin-primary)]">
              {formatCurrency(kpis.netSettled + kpis.inTransitEscrow)}
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[var(--admin-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--admin-success)]" />
              <span>Settled in HDFC Bank: <strong>{formatCurrency(kpis.netSettled)}</strong></span>
            </span>
            <span className="text-[var(--admin-text-faint)]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Pending Escrow (T+1): <strong>{formatCurrency(kpis.inTransitEscrow)}</strong></span>
            </span>
            <span className="text-[var(--admin-text-faint)]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--admin-danger)]" />
              <span>Refund Outflow: <strong>{formatCurrency(kpis.refundTotal)}</strong></span>
            </span>
          </div>
        </div>

        {/* Visual Multi-Segment Liquidity Track */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--admin-surface-2)] flex">
          <div
            className="h-full bg-[var(--admin-success)] transition-all duration-300"
            style={{
              width: kpis.grossVolume > 0 ? `${(kpis.netSettled / kpis.grossVolume) * 100}%` : "0%",
            }}
            title={`Settled: ${formatCurrency(kpis.netSettled)}`}
          />
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{
              width: kpis.grossVolume > 0 ? `${(kpis.inTransitEscrow / kpis.grossVolume) * 100}%` : "0%",
            }}
            title={`Escrow In-Transit: ${formatCurrency(kpis.inTransitEscrow)}`}
          />
          <div
            className="h-full bg-[var(--admin-danger)] transition-all duration-300"
            style={{
              width: kpis.grossVolume > 0 ? `${(kpis.refundTotal / kpis.grossVolume) * 100}%` : "0%",
            }}
            title={`Refunded: ${formatCurrency(kpis.refundTotal)}`}
          />
        </div>
      </div>

      {/* ── 3. FILTERING & SEARCH TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full sm:w-[170px]">
              <AdminSelect
                options={PAYMENT_RAIL_OPTIONS}
                value={railFilter}
                onValueChange={handleRailChange}
              />
            </div>
            <div className="w-full sm:w-[170px]">
              <AdminSelect
                options={SETTLEMENT_STATUS_OPTIONS}
                value={statusFilter}
                onValueChange={handleStatusChange}
              />
            </div>
            <div className="w-full sm:w-[180px]">
              <AdminSelect
                options={SORT_OPTIONS}
                value={sortOption}
                onValueChange={handleSortChange}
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
            onValueChange={(val) => handleTabChange(val as DirectionFilter)}
            variant="segmented"
          />

          <div className="w-full sm:w-64">
            <Input
              leadingIcon={Search}
              placeholder="Search Txn ID, Gateway ID, Order, UTR..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              inputSize="sm"
            />
          </div>
        </div>
      </Toolbar>

      {/* ── 4. FINANCIAL LEDGER TABLE WITH PRECISE ALIGNMENT & PAGINATION ───── */}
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
                    setCurrentPage(1);
                  }}
                  className="mt-3 cursor-pointer"
                >
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <Table density="comfortable">
              <THead>
                <TR hover={false}>
                  <TH className="w-48">Transaction Reference</TH>
                  <TH className="w-36">Order ID</TH>
                  <TH className="w-36">Timestamp</TH>
                  <TH className="w-44">Customer &amp; Rail</TH>
                  <TH className="w-28 text-center">Flow</TH>
                  <TH className="w-32 text-right">Gross Amount</TH>
                  <TH className="w-28 text-right">Gateway Fee</TH>
                  <TH className="w-32 text-right">Net Payout</TH>
                  <TH className="w-44">Settlement State</TH>
                  <TH className="w-20 text-right">Action</TH>
                </TR>
              </THead>
              <TBody>
                {paginatedTransactions.map((txn) => {
                  const isCredit = txn.type === "capture";

                  return (
                    <TR key={txn.id} className="transition-colors hover:bg-[var(--admin-surface-hover)]">
                      {/* 1. Txn ID & Gateway Ref (Consistent 2-line layout) */}
                      <TD className="align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[12px] font-bold text-[var(--admin-text-primary)]">
                            {txn.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(txn.id, txn.id)}
                            className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)] transition-colors p-0.5 rounded"
                            title="Copy Transaction ID"
                            aria-label={`Copy transaction id ${txn.id}`}
                          >
                            {copiedId === txn.id ? (
                              <Check size={11} className="text-[var(--admin-success)]" />
                            ) : (
                              <Copy size={11} />
                            )}
                          </button>
                        </div>
                        <span className="block font-mono text-[10px] text-[var(--admin-text-muted)] truncate max-w-[170px]">
                          {txn.gatewayPaymentId}
                        </span>
                      </TD>

                      {/* 2. Order Reference (Consistent 2-line layout) */}
                      <TD className="align-middle">
                        <Link
                          href={`/admin/orders`}
                          className="group inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[var(--admin-text-primary)] hover:text-[var(--admin-primary)] transition-colors"
                        >
                          <span>{txn.orderId}</span>
                          <ExternalLink size={11} className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--admin-primary)]" />
                        </Link>
                        <span className="block text-[10px] text-[var(--admin-text-muted)]">
                          Order Checkouts
                        </span>
                      </TD>

                      {/* 3. Timestamp (Consistent 2-line layout) */}
                      <TD className="align-middle">
                        <span className="block tabular-nums text-[12px] font-medium text-[var(--admin-text-primary)]">
                          {txn.date.split(",")[0] || txn.date}
                        </span>
                        <span className="block text-[10px] text-[var(--admin-text-muted)]">
                          {txn.date.split(",")[1]?.trim() || "Recorded"}
                        </span>
                      </TD>

                      {/* 4. Customer & Rail (Consistent 2-line layout) */}
                      <TD className="align-middle">
                        <span className="block font-semibold text-[13px] text-[var(--admin-text-primary)] truncate max-w-[150px]">
                          {txn.customerName}
                        </span>
                        <div className="mt-0.5 inline-flex items-center gap-1 rounded-[5px] bg-[var(--admin-surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--admin-text-muted)]">
                          {getRailIcon(txn.paymentMethod)}
                          <span>{txn.paymentMethod}</span>
                        </div>
                      </TD>

                      {/* 5. Flow Direction (Clean pill) */}
                      <TD className="align-middle text-center">
                        {isCredit ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                            <ArrowUpRight size={11} />
                            <span>Capture</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                            <ArrowDownLeft size={11} />
                            <span>Refund</span>
                          </span>
                        )}
                      </TD>

                      {/* 6. Gross Amount (Consistent 2-line layout) */}
                      <TD className="align-middle text-right">
                        <span
                          className={`block tabular-nums font-bold text-[13px] ${
                            isCredit ? "text-[var(--admin-text-primary)]" : "text-[var(--admin-danger)]"
                          }`}
                        >
                          {isCredit ? `+${formatCurrency(txn.grossAmount)}` : `-${formatCurrency(Math.abs(txn.grossAmount))}`}
                        </span>
                        <span className="block text-[10px] text-[var(--admin-text-muted)]">
                          {isCredit ? "Gross Inward" : "Customer Credit"}
                        </span>
                      </TD>

                      {/* 7. Gateway Fee (Consistent 2-line layout) */}
                      <TD className="align-middle text-right">
                        <span className="block tabular-nums text-[12px] font-medium text-[var(--admin-text-muted)]">
                          {txn.gatewayFee > 0 ? `-${formatCurrency(txn.gatewayFee + txn.gstOnFee)}` : "₹0"}
                        </span>
                        <span className="block text-[10px] text-[var(--admin-text-faint)]">
                          {txn.gatewayFee > 0 ? "1.8% + GST" : "Zero Fee"}
                        </span>
                      </TD>

                      {/* 8. Net Bank Payout (Consistent 2-line layout) */}
                      <TD className="align-middle text-right">
                        <span
                          className={`block tabular-nums font-heading font-bold text-[13px] ${
                            isCredit ? "text-[var(--admin-primary)]" : "text-[var(--admin-danger)]"
                          }`}
                        >
                          {isCredit ? formatCurrency(txn.netAmount) : `-${formatCurrency(Math.abs(txn.netAmount))}`}
                        </span>
                        <span className="block text-[10px] font-medium text-[var(--admin-text-muted)]">
                          {isCredit ? "Net Credited" : "Net Debited"}
                        </span>
                      </TD>

                      {/* 9. Settlement State (Consistent 2-line layout across all rows) */}
                      <TD className="align-middle">
                        {txn.status === "settled" ? (
                          <div>
                            <Badge variant="success" dot>Settled</Badge>
                            <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-[var(--admin-text-muted)]">
                              <span className="truncate max-w-[110px]">{txn.utr}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(txn.utr, `utr-${txn.id}`)}
                                className="cursor-pointer text-[var(--admin-text-faint)] hover:text-[var(--admin-text-primary)] transition-colors"
                                title="Copy UTR"
                                aria-label="Copy UTR"
                              >
                                {copiedId === `utr-${txn.id}` ? (
                                  <Check size={10} className="text-[var(--admin-success)]" />
                                ) : (
                                  <Copy size={10} />
                                )}
                              </button>
                            </div>
                          </div>
                        ) : txn.status === "refunded" ? (
                          <div>
                            <Badge variant="danger" dot>Refunded</Badge>
                            <span className="mt-0.5 block font-mono text-[10px] text-[var(--admin-text-muted)] truncate max-w-[125px]">
                              {txn.utr}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <Badge variant="warning" dot>Settling T+1</Badge>
                            <span className="mt-0.5 block text-[10px] text-[var(--admin-text-muted)]">
                              Pending Escrow
                            </span>
                          </div>
                        )}
                      </TD>

                      {/* 10. Action */}
                      <TD className="align-middle text-right">
                        <IconButton
                          aria-label={`Inspect financial details for ${txn.id}`}
                          size="sm"
                          variant="secondary"
                          onClick={() => setInspectingTxn(txn)}
                          className="cursor-pointer"
                          title="Inspect Treasury & Fee Details"
                        >
                          <Eye size={14} />
                        </IconButton>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>

            {/* ── 5. CLEAN TABLE FOOTER WITH INTEGRATED PAGINATION ─────────── */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 px-5 py-3 text-xs">
              <div className="text-[var(--admin-text-muted)]">
                Showing{" "}
                <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                  {filteredTransactions.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                </span>
                –
                <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                  {Math.min(currentPage * pageSize, filteredTransactions.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                  {filteredTransactions.length}
                </span>{" "}
                transactions
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
                  <span className="text-[11px]">Rows:</span>
                  <select
                    value={pageSize.toString()}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--admin-text-primary)] focus:outline-hidden cursor-pointer"
                    aria-label="Rows per page"
                  >
                    {PAGE_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value}
                      </option>
                    ))}
                  </select>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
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
                          className={`inline-flex h-7 min-w-[28px] px-2 items-center justify-center rounded-[6px] text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                            isActive
                              ? "bg-[var(--admin-primary)] text-white shadow-xs font-bold"
                              : "border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                          }`}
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
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                      aria-label="Next Page"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── 6. TRANSACTION DETAIL DRAWER ─────────────────────────────────────── */}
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
                      <span>Gateway Commission (1.8% Standard Rate)</span>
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
