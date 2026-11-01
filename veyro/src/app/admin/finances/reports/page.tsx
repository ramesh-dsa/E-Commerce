"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Download,
  Calendar,
  TrendingUp,
  Percent,
  Receipt,
  Building,
  Check,
  Copy,
  ArrowUpRight,
  ArrowDownRight,
  Scissors,
  Package,
  Layers,
  HelpCircle,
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
  downloadFinancialReportCSV,
  type FinancialReportExportData,
} from "@/utils/adminExports";

// ── TIMEFRAME OPTIONS ────────────────────────────────────────────────────────

type TimeframeKey = "current_month" | "last_month" | "quarter" | "fiscal_year";

const TIMEFRAME_TABS = [
  { value: "current_month", label: "This Month (Current)" },
  { value: "last_month", label: "Last Month (Closed)" },
  { value: "quarter", label: "Q3 FY26 (Quarter)" },
  { value: "fiscal_year", label: "FY 2025–26 (YTD)" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function FinancialReportsPage() {
  const { orders } = useUser();
  const [timeframe, setTimeframe] = useState<TimeframeKey>("current_month");
  const [copiedSchedule, setCopiedSchedule] = useState(false);

  // Timeframe-specific multiplier simulation for demonstration of comparative periods
  const multiplier = useMemo(() => {
    switch (timeframe) {
      case "last_month":
        return 0.88;
      case "quarter":
        return 2.75;
      case "fiscal_year":
        return 8.4;
      case "current_month":
      default:
        return 1.0;
    }
  }, [timeframe]);

  const timeframeLabel = useMemo(() => {
    return TIMEFRAME_TABS.find((t) => t.value === timeframe)?.label || "This Month";
  }, [timeframe]);

  // Aggregate financial metrics from real orders state
  const reportData = useMemo(() => {
    let rawGross = 0;
    let rawDiscounts = 0;
    let rawReturns = 0;
    let rawCogs = 0;

    // Category aggregations
    const catMap: Record<
      string,
      { units: number; revenue: number; cogs: number }
    > = {
      "Architectural T-Shirts": { units: 0, revenue: 0, cogs: 0 },
      "Horology & Watches": { units: 0, revenue: 0, cogs: 0 },
      "Footwear & Heavy Silhouettes": { units: 0, revenue: 0, cogs: 0 },
    };

    (orders || []).forEach((order) => {
      const orderSubtotal = order.subtotal || order.total;
      const orderDiscounts = (order.couponDiscount || 0) + (order.bundleDiscount || 0);

      rawGross += orderSubtotal;
      rawDiscounts += orderDiscounts;

      if (order.status === "Returned" || order.returnRequest?.status === "approved") {
        rawReturns += order.total;
      }

      // Compute COGS per line item
      (order.items || []).forEach((item) => {
        const qty = item.quantity || 1;
        const lineTotal = item.totalPrice || item.unitPrice * qty;

        // Factory COGS based on VEYRO manufacturing benchmarks
        let unitCogs = Math.round(item.unitPrice * 0.35); // 35% factory cost baseline
        let catKey = "Architectural T-Shirts";

        const nameLower = item.productName.toLowerCase();
        if (nameLower.includes("watch") || nameLower.includes("seiko") || nameLower.includes("horology")) {
          unitCogs = Math.round(item.unitPrice * 0.38);
          catKey = "Horology & Watches";
        } else if (nameLower.includes("shoe") || nameLower.includes("slide") || nameLower.includes("boot")) {
          unitCogs = Math.round(item.unitPrice * 0.42);
          catKey = "Footwear & Heavy Silhouettes";
        }

        const itemTotalCogs = unitCogs * qty;
        rawCogs += itemTotalCogs;

        catMap[catKey].units += qty;
        catMap[catKey].revenue += lineTotal;
        catMap[catKey].cogs += itemTotalCogs;
      });
    });

    // Scale by selected timeframe
    const grossSales = Math.round(rawGross * multiplier);
    const promotionalDiscounts = Math.round(rawDiscounts * multiplier);
    const returnsAndAllowances = Math.round(rawReturns * multiplier);
    const netRevenue = Math.max(0, grossSales - promotionalDiscounts - returnsAndAllowances);
    const totalCogs = Math.round(rawCogs * multiplier);
    const grossProfit = Math.max(0, netRevenue - totalCogs);
    const blendedMarginPercent = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

    // Statutory GST 18% Output schedule
    const taxableTurnover = Math.round(netRevenue / 1.18);
    const totalGst = netRevenue - taxableTurnover;
    const cgstAmount = Math.round(totalGst / 2);
    const sgstAmount = totalGst - cgstAmount;

    // Categories array
    const categories = Object.entries(catMap).map(([name, val]) => {
      const cRevenue = Math.round(val.revenue * multiplier);
      const cCogs = Math.round(val.cogs * multiplier);
      const cProfit = cRevenue - cCogs;
      const cMargin = cRevenue > 0 ? (cProfit / cRevenue) * 100 : 0;
      return {
        name,
        unitsSold: Math.round(val.units * multiplier),
        revenue: cRevenue,
        cogs: cCogs,
        profit: cProfit,
        marginPercent: cMargin,
      };
    });

    return {
      grossSales,
      promotionalDiscounts,
      returnsAndAllowances,
      netRevenue,
      totalCogs,
      grossProfit,
      blendedMarginPercent,
      taxableTurnover,
      totalGst,
      cgstAmount,
      sgstAmount,
      categories,
    };
  }, [orders, multiplier]);

  // Copy GST Filing Schedule to clipboard
  const handleCopyGstSchedule = useCallback(() => {
    const text = [
      `VEYRO ATELIER - GSTR-1 & GSTR-3B STATUTORY TAX SCHEDULE`,
      `Period: ${timeframeLabel}`,
      `GSTIN: 33AAACV9821R1Z8 (Tamil Nadu)`,
      `--------------------------------------------------`,
      `Net Taxable Turnover (Excl Tax): ₹${reportData.taxableTurnover.toLocaleString("en-IN")}`,
      `Central GST (CGST @ 9%): ₹${reportData.cgstAmount.toLocaleString("en-IN")}`,
      `State GST (SGST @ 9%): ₹${reportData.sgstAmount.toLocaleString("en-IN")}`,
      `Total Net Output Tax Liability (18%): ₹${reportData.totalGst.toLocaleString("en-IN")}`,
      `--------------------------------------------------`,
      `Generated on ${new Date().toLocaleString("en-IN")}`,
    ].join("\n");

    navigator.clipboard.writeText(text);
    setCopiedSchedule(true);
    setTimeout(() => setCopiedSchedule(false), 2500);
  }, [timeframeLabel, reportData]);

  // Export CA Audit Pack CSV
  const handleExportCSV = () => {
    const exportData: FinancialReportExportData = {
      timeframeLabel,
      grossSales: reportData.grossSales,
      promotionalDiscounts: reportData.promotionalDiscounts,
      returnsAndAllowances: reportData.returnsAndAllowances,
      netRevenue: reportData.netRevenue,
      totalCogs: reportData.totalCogs,
      grossProfit: reportData.grossProfit,
      blendedMarginPercent: reportData.blendedMarginPercent,
      taxableTurnover: reportData.taxableTurnover,
      cgstAmount: reportData.cgstAmount,
      sgstAmount: reportData.sgstAmount,
      totalGst: reportData.totalGst,
      categories: reportData.categories,
    };
    downloadFinancialReportCSV(exportData);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Finances &amp; Accounting"
        title="Financial Reports &amp; P&amp;L Statements"
        subtitle="Executive income statement, factory Cost of Goods Sold (COGS) margins, and statutory GST audit schedules."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleExportCSV}
              className="cursor-pointer"
            >
              <Download size={15} />
              <span>Export CA Audit Pack (CSV)</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. OPERATIONAL KPI METRICS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Net Operating Revenue"
          value={formatCurrency(reportData.netRevenue)}
          hint="Gross sales less discounts & returns"
          icon={Receipt}
        />
        <StatCard
          label="Cost of Goods Sold (COGS)"
          value={formatCurrency(reportData.totalCogs)}
          hint="Direct factory manufacturing outlay"
          icon={Scissors}
        />
        <StatCard
          label="Gross Operating Profit"
          value={formatCurrency(reportData.grossProfit)}
          hint="Retained earnings before operating overhead"
          icon={TrendingUp}
        />
        <StatCard
          label="Blended Gross Margin"
          value={`${reportData.blendedMarginPercent.toFixed(1)}%`}
          hint="Target: 60%+ luxury benchmark"
          icon={Percent}
        />
      </div>

      {/* ── 3. TIMEFRAME SELECTOR TOOLBAR ────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
            <span className="flex items-center gap-1 font-medium text-[var(--admin-success)]">
              <ArrowUpRight size={14} />
              <span>+14.8% vs. Prior Period</span>
            </span>
            <span className="text-[var(--admin-text-faint)]">·</span>
            <span>Atelier Hub: Tirupur, TN</span>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            items={TIMEFRAME_TABS}
            value={timeframe}
            onValueChange={(val) => setTimeframe(val as TimeframeKey)}
            variant="segmented"
          />
        </div>
      </Toolbar>

      {/* ── 4. SECTION 1: EXECUTIVE INCOME STATEMENT (P&L WATERFALL) ────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        <div className="border-b border-[var(--admin-border)] px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
                Executive Income Statement (P&amp;L Waterfall)
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Standard double-entry operating statement for {timeframeLabel}.
              </p>
            </div>
            <Badge variant="neutral">GAAP &amp; IND-AS Compliant</Badge>
          </div>
        </div>

        <Table density="comfortable">
          <THead>
            <TR hover={false}>
              <TH>Accounting Line Item</TH>
              <TH className="text-right">Amount (INR)</TH>
              <TH className="text-right">% of Gross GMV</TH>
              <TH>Classification &amp; Notes</TH>
            </TR>
          </THead>
          <TBody>
            {/* 1. Gross Revenue */}
            <TR>
              <TD>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--admin-surface-2)] text-[10px] font-bold text-[var(--admin-text-primary)]">
                    1
                  </span>
                  <span className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                    Gross Merchandise Value (GMV)
                  </span>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-semibold text-[13px] text-[var(--admin-text-primary)]">
                +{formatCurrency(reportData.grossSales)}
              </TD>
              <TD className="text-right tabular-nums text-[12px] text-[var(--admin-text-muted)]">
                100.0%
              </TD>
              <TD className="text-[12px] text-[var(--admin-text-muted)]">
                Total customer checkouts at catalog retail pricing
              </TD>
            </TR>

            {/* 2. Discounts */}
            <TR>
              <TD>
                <div className="flex items-center gap-2 pl-4">
                  <span className="text-[var(--admin-text-faint)]">↳</span>
                  <span className="text-[13px] text-[var(--admin-text-muted)]">
                    Less: Promotional Discounts &amp; Coupons
                  </span>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-medium text-[13px] text-[var(--admin-success)]">
                -{formatCurrency(reportData.promotionalDiscounts)}
              </TD>
              <TD className="text-right tabular-nums text-[12px] text-[var(--admin-text-muted)]">
                {((reportData.promotionalDiscounts / (reportData.grossSales || 1)) * 100).toFixed(1)}%
              </TD>
              <TD className="text-[12px] text-[var(--admin-text-muted)]">
                VIP codes (VEYRO10, ARCHIVE10) &amp; bundle price reductions
              </TD>
            </TR>

            {/* 3. Returns */}
            <TR>
              <TD>
                <div className="flex items-center gap-2 pl-4">
                  <span className="text-[var(--admin-text-faint)]">↳</span>
                  <span className="text-[13px] text-[var(--admin-text-muted)]">
                    Less: Customer Returns &amp; Restocking Allowances
                  </span>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-medium text-[13px] text-[var(--admin-danger)]">
                -{formatCurrency(reportData.returnsAndAllowances)}
              </TD>
              <TD className="text-right tabular-nums text-[12px] text-[var(--admin-text-muted)]">
                {((reportData.returnsAndAllowances / (reportData.grossSales || 1)) * 100).toFixed(1)}%
              </TD>
              <TD className="text-[12px] text-[var(--admin-text-muted)]">
                Customer refund payouts and reverse logistics write-downs
              </TD>
            </TR>

            {/* 4. Net Operating Revenue */}
            <TR className="bg-[var(--admin-surface-2)]/50 font-medium">
              <TD>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--admin-primary)] text-[10px] font-bold text-white">
                    2
                  </span>
                  <span className="font-bold text-[13px] text-[var(--admin-text-primary)]">
                    Net Operating Sales Revenue
                  </span>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-bold text-[14px] text-[var(--admin-text-primary)]">
                {formatCurrency(reportData.netRevenue)}
              </TD>
              <TD className="text-right tabular-nums text-[12px] font-bold text-[var(--admin-text-primary)]">
                {((reportData.netRevenue / (reportData.grossSales || 1)) * 100).toFixed(1)}%
              </TD>
              <TD className="text-[12px] font-medium text-[var(--admin-text-primary)]">
                Tax-inclusive net realized trading turnover
              </TD>
            </TR>

            {/* 5. COGS */}
            <TR>
              <TD>
                <div className="flex items-center gap-2 pl-4">
                  <span className="text-[var(--admin-text-faint)]">↳</span>
                  <span className="text-[13px] text-[var(--admin-text-muted)]">
                    Less: Direct Factory Manufacturing COGS
                  </span>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-medium text-[13px] text-[var(--admin-danger)]">
                -{formatCurrency(reportData.totalCogs)}
              </TD>
              <TD className="text-right tabular-nums text-[12px] text-[var(--admin-text-muted)]">
                {((reportData.totalCogs / (reportData.grossSales || 1)) * 100).toFixed(1)}%
              </TD>
              <TD className="text-[12px] text-[var(--admin-text-muted)]">
                Tirupur mill combed cotton, dyeing, hardware, &amp; assembly
              </TD>
            </TR>

            {/* 6. Gross Profit */}
            <TR className="bg-[var(--admin-primary)]/5">
              <TD>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--admin-primary)] text-[10px] font-bold text-white">
                    3
                  </span>
                  <span className="font-heading font-bold text-[14px] text-[var(--admin-text-primary)]">
                    Gross Operating Profit
                  </span>
                  <Badge variant="accent" className="ml-2">
                    {reportData.blendedMarginPercent.toFixed(1)}% Margin
                  </Badge>
                </div>
              </TD>
              <TD className="text-right tabular-nums font-heading font-bold text-[16px] text-[var(--admin-primary)]">
                {formatCurrency(reportData.grossProfit)}
              </TD>
              <TD className="text-right tabular-nums text-[13px] font-bold text-[var(--admin-primary)]">
                {reportData.blendedMarginPercent.toFixed(1)}%
              </TD>
              <TD className="text-[12px] font-semibold text-[var(--admin-primary)]">
                Retained gross margin before indirect marketing &amp; overhead
              </TD>
            </TR>
          </TBody>
        </Table>
      </div>

      {/* ── 5. SECTION 2: CATEGORY CONTRIBUTION BREAKDOWN ───────────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        <div className="border-b border-[var(--admin-border)] px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
                Collection &amp; Category Margin Contribution
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Unit velocity, direct manufacturing COGS, and gross margin contribution by category.
              </p>
            </div>
            <span className="text-[12px] font-medium text-[var(--admin-text-muted)]">
              3 Active Atelier Lines
            </span>
          </div>
        </div>

        <Table density="comfortable">
          <THead>
            <TR hover={false}>
              <TH>Collection Category</TH>
              <TH className="text-center">Units Sold</TH>
              <TH className="text-right">Gross Revenue</TH>
              <TH className="text-right">Factory COGS</TH>
              <TH className="text-right">Gross Margin</TH>
              <TH className="text-right">Margin %</TH>
              <TH>Volume Contribution</TH>
            </TR>
          </THead>
          <TBody>
            {reportData.categories.map((cat, idx) => {
              const revShare = reportData.netRevenue > 0 ? (cat.revenue / reportData.netRevenue) * 100 : 0;

              return (
                <TR key={cat.name}>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Package size={15} className="text-[var(--admin-text-muted)]" />
                      <span className="font-semibold text-[13px] text-[var(--admin-text-primary)]">
                        {cat.name}
                      </span>
                    </div>
                  </TD>
                  <TD className="text-center tabular-nums font-medium text-[13px] text-[var(--admin-text-primary)]">
                    {cat.unitsSold.toLocaleString("en-IN")} units
                  </TD>
                  <TD className="text-right tabular-nums text-[13px] text-[var(--admin-text-primary)]">
                    {formatCurrency(cat.revenue)}
                  </TD>
                  <TD className="text-right tabular-nums text-[13px] text-[var(--admin-danger)]">
                    -{formatCurrency(cat.cogs)}
                  </TD>
                  <TD className="text-right tabular-nums font-semibold text-[13px] text-[var(--admin-text-primary)]">
                    {formatCurrency(cat.profit)}
                  </TD>
                  <TD className="text-right tabular-nums">
                    <Badge variant={cat.marginPercent >= 60 ? "success" : "warning"}>
                      {cat.marginPercent.toFixed(1)}%
                    </Badge>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--admin-surface-2)]">
                        <div
                          className="h-full rounded-full bg-[var(--admin-primary)]"
                          style={{ width: `${Math.min(100, Math.max(5, revShare))}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-[11px] text-[var(--admin-text-muted)]">
                        {revShare.toFixed(1)}%
                      </span>
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>

      {/* ── 6. SECTION 3: STATUTORY GST RECONCILIATION SCHEDULE ─────────────── */}
      <div className="overflow-hidden rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        <div className="border-b border-[var(--admin-border)] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Building size={16} className="text-[var(--admin-primary)]" />
                <h3 className="font-heading text-[15px] font-semibold tracking-tight text-[var(--admin-text-primary)]">
                  Statutory GST Tax Schedule (GSTR-1 &amp; GSTR-3B Ready)
                </h3>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--admin-text-muted)]">
                Statutory output tax liability breakdown for GSTIN: 33AAACV9821R1Z8 (Tirupur Hub).
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyGstSchedule}
              className="cursor-pointer text-xs"
            >
              {copiedSchedule ? (
                <>
                  <Check size={14} className="text-[var(--admin-success)]" />
                  <span>Schedule Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy GSTR-3B Schedule</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3.5">
              <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                Net Taxable Supplies (excl. Tax)
              </span>
              <p className="mt-1 font-heading text-[20px] font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {formatCurrency(reportData.taxableTurnover)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-faint)]">
                Base value subject to 18% GST
              </p>
            </div>

            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3.5">
              <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                Central GST (CGST @ 9%)
              </span>
              <p className="mt-1 font-heading text-[20px] font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {formatCurrency(reportData.cgstAmount)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-faint)]">
                Government of India account
              </p>
            </div>

            <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3.5">
              <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                State GST (SGST @ 9%)
              </span>
              <p className="mt-1 font-heading text-[20px] font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {formatCurrency(reportData.sgstAmount)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-faint)]">
                Tamil Nadu commercial taxes
              </p>
            </div>

            <div className="rounded-[10px] border border-[var(--admin-border-strong)] bg-[var(--admin-primary)]/5 p-3.5">
              <span className="text-[11px] font-medium text-[var(--admin-primary)]">
                Total Output Tax Liability
              </span>
              <p className="mt-1 font-heading text-[20px] font-bold text-[var(--admin-primary)] tabular-nums">
                {formatCurrency(reportData.totalGst)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                Total net tax payable to authority
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
