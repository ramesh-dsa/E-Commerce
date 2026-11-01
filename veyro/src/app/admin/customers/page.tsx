"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  ArrowUpDown,
  Download,
  ExternalLink,
  Eye,
  Copy,
  Check,
  MapPin,
  Phone,
  Mail,
  Calendar,
  ShoppingBag,
  IndianRupee,
  ChevronRight,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import type { OrderRecord } from "@/types";
import type { CustomerRecord } from "@/types/admin";
import {
  Button,
  IconButton,
  Input,
  PageHeader,
  StatCard,
  Table,
  TBody,
  TD,
  TH,
  THead,
  Toolbar,
  TR,
  Drawer,
  EmptyState,
} from "@/components/admin/ui";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { downloadCustomersCSV } from "@/utils/adminExports";

// ── SEGMENT TABS CONFIG ────────────────────────────────────────────────────────
const SEGMENT_TABS = [
  { value: "all", label: "All Customers" },
  { value: "VIP", label: "VIP" },
  { value: "Returning", label: "Returning" },
  { value: "New", label: "First-Time" },
] as const;

type SegmentFilter = (typeof SEGMENT_TABS)[number]["value"];

// ── SORT OPTIONS ─────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: "highest_spend", label: "Highest Spend (LTV)" },
  { value: "most_orders", label: "Most Orders" },
  { value: "recent", label: "Most Recently Active" },
  { value: "name_asc", label: "Name (A → Z)" },
];

// Helper to parse city & state from Indian address strings
function parseCityState(addressStr: string): { city: string; state: string } {
  if (!addressStr) return { city: "—", state: "" };
  const parts = addressStr
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const state = parts[parts.length - 1];
    const city = parts[parts.length - 2];
    return { city, state };
  }
  if (parts.length === 1) {
    return { city: parts[0], state: "" };
  }
  return { city: "—", state: "" };
}

// Generate deterministic initials for avatar
function getMonogram(name: string): string {
  if (!name) return "CU";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// Deterministic subtle avatar background hue based on name
function getAvatarBg(name: string): string {
  const hues = [
    "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)]",
    "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]",
    "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-ink)]",
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return hues[sum % hues.length];
}

export default function AdminCustomersPage() {
  const { orders, user } = useUser();

  const [search, setSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>("all");
  const [sortKey, setSortKey] = useState("highest_spend");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // ── AGGREGATE ORDERS INTO CUSTOMER RECORDS ───────────────────────────────────
  const customerList = useMemo<CustomerRecord[]>(() => {
    const customerMap = new Map<string, { name: string; phone: string; addressStr: string; pincode: string; orders: OrderRecord[]; email: string }>();

    (orders || []).forEach((o) => {
      const rawName = (o.shippingAddress?.name || "Anonymous Customer").trim();
      const phone = (o.shippingAddress?.phone || "").trim();
      // Primary group key: normalized phone if available, otherwise lowercase name
      const groupKey = phone ? phone.replace(/[^\d]/g, "") : rawName.toLowerCase();

      const existing = customerMap.get(groupKey);
      const email =
        o.guestEmail ||
        existing?.email ||
        `${rawName.toLowerCase().replace(/[^a-z0-9]/g, "")}@example.com`;

      if (existing) {
        existing.orders.push(o);
        if (o.shippingAddress?.address) existing.addressStr = o.shippingAddress.address;
        if (o.shippingAddress?.pincode) existing.pincode = o.shippingAddress.pincode;
      } else {
        customerMap.set(groupKey, {
          name: rawName,
          phone: phone || "+91 98450 00000",
          addressStr: o.shippingAddress?.address || "",
          pincode: o.shippingAddress?.pincode || "",
          orders: [o],
          email,
        });
      }
    });

    // If logged-in user exists and has a profile, merge or include them
    if (user && user.name) {
      const userKey = user.phone ? user.phone.replace(/[^\d]/g, "") : user.name.toLowerCase();
      if (!customerMap.has(userKey)) {
        customerMap.set(userKey, {
          name: user.name,
          phone: user.phone || "+91 99999 00000",
          addressStr: user.address ? `${user.address.line1}, ${user.address.city}, ${user.address.state}` : "",
          pincode: user.address?.pincode || "",
          orders: [],
          email: user.email,
        });
      }
    }

    // Convert map to CustomerRecord array
    const records: CustomerRecord[] = [];
    let idx = 1;

    customerMap.forEach((entry) => {
      const customerOrders = entry.orders;
      const totalOrders = customerOrders.length;

      const completedOrders = customerOrders.filter(
        (o) => o.status !== "Cancelled" && o.status !== "Returned"
      ).length;

      const returnedOrders = customerOrders.filter(
        (o) => o.status === "Returned" || o.status === "Return Requested"
      ).length;

      const totalSpent = customerOrders.reduce(
        (sum, o) => sum + (o.status !== "Cancelled" ? o.total : 0),
        0
      );

      const averageOrderValue = totalOrders > 0 ? Math.round(totalSpent / totalOrders) : 0;

      // Segment determination based on spend & order frequency
      let segment: "VIP" | "Returning" | "New" = "New";
      if (totalSpent >= 3000 || totalOrders >= 3) {
        segment = "VIP";
      } else if (totalOrders >= 2) {
        segment = "Returning";
      }

      // Sort customer orders by newest first
      const sortedCustomerOrders = [...customerOrders].sort((a, b) => {
        const da = new Date(a.date).getTime() || 0;
        const db = new Date(b.date).getTime() || 0;
        return db - da;
      });

      const firstOrderDate =
        sortedCustomerOrders[sortedCustomerOrders.length - 1]?.date || "Recent";
      const lastOrderDate = sortedCustomerOrders[0]?.date || "Recent";

      const { city, state } = parseCityState(entry.addressStr);

      records.push({
        id: `CUST-${String(idx).padStart(3, "0")}`,
        name: entry.name,
        email: entry.email,
        phone: entry.phone,
        address: {
          line: entry.addressStr,
          city,
          state,
          pincode: entry.pincode,
        },
        totalOrders,
        completedOrders,
        returnedOrders,
        totalSpent,
        averageOrderValue,
        segment,
        firstOrderDate,
        lastOrderDate,
        orders: sortedCustomerOrders,
      });

      idx++;
    });

    return records;
  }, [orders, user]);

  // ── STATS CALCULATION ────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalCount = customerList.length;
    const repeatCount = customerList.filter((c) => c.totalOrders >= 2).length;
    const repeatRate = totalCount > 0 ? Math.round((repeatCount / totalCount) * 100) : 0;
    const totalRevenue = customerList.reduce((sum, c) => sum + c.totalSpent, 0);
    const avgLtv = totalCount > 0 ? Math.round(totalRevenue / totalCount) : 0;

    return {
      totalCount,
      repeatCount,
      repeatRate,
      totalRevenue,
      avgLtv,
    };
  }, [customerList]);

  // ── FILTER & SORT ────────────────────────────────────────────────────────────
  const filteredCustomers = useMemo(() => {
    let result = customerList;

    // Segment tab filter
    if (segmentFilter !== "all") {
      result = result.filter((c) => c.segment === segmentFilter);
    }

    // Search query filter
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((c) => {
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.address.city.toLowerCase().includes(q) ||
          c.address.state.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      });
    }

    // Sorting
    return [...result].sort((a, b) => {
      if (sortKey === "highest_spend") return b.totalSpent - a.totalSpent;
      if (sortKey === "most_orders") return b.totalOrders - a.totalOrders;
      if (sortKey === "name_asc") return a.name.localeCompare(b.name);
      if (sortKey === "recent") {
        const da = new Date(a.lastOrderDate).getTime() || 0;
        const db = new Date(b.lastOrderDate).getTime() || 0;
        return db - da;
      }
      return 0;
    });
  }, [customerList, segmentFilter, search, sortKey]);

  // Segment counts for tab badges
  const segmentCounts = useMemo(() => {
    return {
      all: customerList.length,
      VIP: customerList.filter((c) => c.segment === "VIP").length,
      Returning: customerList.filter((c) => c.segment === "Returning").length,
      New: customerList.filter((c) => c.segment === "New").length,
    };
  }, [customerList]);

  // Handlers
  const handleOpenCustomer = useCallback((customer: CustomerRecord) => {
    setSelectedCustomer(customer);
    setIsDrawerOpen(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const handleCopy = useCallback((text: string, field: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      {/* ── 1. PAGE HEADER ──────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Directory & Insights"
        title="Customers"
        subtitle="Manage customer profiles, lifetime spend, order history, and retention segments."
        actions={
          <Button
            variant="secondary"
            size="md"
            onClick={() => downloadCustomersCSV(customerList)}
            className="gap-2"
          >
            <Download size={14} strokeWidth={2} />
            Export CSV
          </Button>
        }
      />

      {/* ── 2. STATS STRIP ──────────────────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <StatCard
          label="Total Customers"
          value={stats.totalCount.toLocaleString("en-IN")}
          hint="Active client directory"
          icon={Users}
        />
        <StatCard
          label="Repeat Buyers"
          value={stats.repeatCount.toLocaleString("en-IN")}
          hint={`${stats.repeatRate}% retention rate`}
          icon={UserCheck}
        />
        <StatCard
          label="Cumulative LTV"
          value={`₹${stats.totalRevenue.toLocaleString("en-IN")}`}
          hint="Total customer revenue"
          icon={IndianRupee}
        />
        <StatCard
          label="Average Spend / User"
          value={`₹${stats.avgLtv.toLocaleString("en-IN")}`}
          hint="Average customer LTV"
          icon={TrendingUp}
        />
      </div>

      {/* ── 3. TOOLBAR (SEARCH + SEGMENT FILTER + SORT) ────────────────────── */}
      <div className="mb-4 flex flex-col gap-3 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 sm:p-4">
        {/* Top toolbar row: Segment tabs & Sort selector */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Segment selection tabs */}
          <div
            role="tablist"
            aria-label="Customer segments"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SEGMENT_TABS.map((tab) => {
              const active = segmentFilter === tab.value;
              const count = segmentCounts[tab.value];
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSegmentFilter(tab.value)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--admin-primary)] text-[var(--admin-on-primary)]"
                      : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? "text-white/80" : "text-[var(--admin-text-faint)]"
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-medium text-[var(--admin-text-muted)] whitespace-nowrap">
              Sort by:
            </span>
            <div className="w-[200px]">
              <AdminSelect
                value={sortKey}
                onValueChange={setSortKey}
                options={SORT_OPTIONS}
                aria-label="Sort customers"
              />
            </div>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative w-full">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, phone, city, or ID..."
            className="h-10 w-full rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-canvas)] pl-10 pr-4 text-[13px] text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-faint)] focus:border-[var(--admin-border-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-accent)] transition-colors"
          />
        </div>
      </div>

      {/* ── 4. CUSTOMER DATA TABLE ────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {filteredCustomers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="No customers match your criteria"
              description={
                search
                  ? `No customer matches the query "${search}". Try resetting the search or selecting another segment.`
                  : "No customers found in this segment."
              }
              action={
                search ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setSegmentFilter("all");
                    }}
                  >
                    Clear Search
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table density="comfortable">
            <THead>
              <TR hover={false}>
                <TH>Customer</TH>
                <TH>Segment</TH>
                <TH>Orders</TH>
                <TH>Total Spend (LTV)</TH>
                <TH>Average Order (AOV)</TH>
                <TH>Location</TH>
                <TH>Last Order</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filteredCustomers.map((customer) => (
                <TR
                  key={customer.id}
                  onClick={() => handleOpenCustomer(customer)}
                  className="cursor-pointer transition-colors"
                >
                  {/* Customer Monogram & Name */}
                  <TD>
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--admin-border)] text-xs font-semibold ${getAvatarBg(
                          customer.name
                        )}`}
                      >
                        {getMonogram(customer.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--admin-text-primary)] hover:underline truncate">
                          {customer.name}
                        </div>
                        <div className="text-[12px] text-[var(--admin-text-muted)] truncate">
                          {customer.email}
                        </div>
                      </div>
                    </div>
                  </TD>

                  {/* Segment Badge */}
                  <TD>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        customer.segment === "VIP"
                          ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-ink)] border border-[var(--admin-accent-ink)]/20"
                          : customer.segment === "Returning"
                          ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)]"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {customer.segment}
                    </span>
                  </TD>

                  {/* Orders Count */}
                  <TD>
                    <span className="font-mono tabular-nums text-[13px] font-medium text-[var(--admin-text-primary)]">
                      {customer.totalOrders} {customer.totalOrders === 1 ? "order" : "orders"}
                    </span>
                    {customer.returnedOrders > 0 && (
                      <span className="ml-1.5 text-[11px] text-[var(--admin-text-muted)]">
                        ({customer.returnedOrders} ret)
                      </span>
                    )}
                  </TD>

                  {/* Total Spend */}
                  <TD>
                    <span className="font-mono tabular-nums text-[13px] font-semibold text-[var(--admin-text-primary)]">
                      ₹{customer.totalSpent.toLocaleString("en-IN")}
                    </span>
                  </TD>

                  {/* Average Order Value */}
                  <TD>
                    <span className="font-mono tabular-nums text-[13px] text-[var(--admin-text-muted)]">
                      ₹{customer.averageOrderValue.toLocaleString("en-IN")}
                    </span>
                  </TD>

                  {/* Location */}
                  <TD>
                    <div className="text-[13px] text-[var(--admin-text-primary)] truncate max-w-[180px]">
                      {customer.address.city || "—"}
                    </div>
                    {customer.address.state && (
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate max-w-[180px]">
                        {customer.address.state}
                      </div>
                    )}
                  </TD>

                  {/* Last Order Date */}
                  <TD>
                    <div className="text-[12px] text-[var(--admin-text-muted)] whitespace-nowrap">
                      {customer.lastOrderDate}
                    </div>
                  </TD>

                  {/* Actions Column */}
                  <TD className="text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenCustomer(customer);
                      }}
                      className="gap-1.5"
                    >
                      <Eye size={13} strokeWidth={2} />
                      Inspect
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      {/* ── 5. CUSTOMER 360° INSPECTION DRAWER ────────────────────────────── */}
      <Drawer
        open={isDrawerOpen}
        onClose={handleCloseDrawer}
        size="lg"
        title={
          selectedCustomer ? (
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--admin-border)] text-sm font-semibold ${getAvatarBg(
                  selectedCustomer.name
                )}`}
              >
                {getMonogram(selectedCustomer.name)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--admin-text-primary)]">
                    {selectedCustomer.name}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      selectedCustomer.segment === "VIP"
                        ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-ink)] border border-[var(--admin-accent-ink)]/20"
                        : selectedCustomer.segment === "Returning"
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)]"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {selectedCustomer.segment}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                  {selectedCustomer.id}
                </div>
              </div>
            </div>
          ) : (
            "Customer Profile"
          )
        }
        description="Detailed client metrics, shipping addresses, and full order ledger."
        footer={
          <div className="flex w-full items-center justify-between">
            <span className="text-[12px] text-[var(--admin-text-muted)]">
              {selectedCustomer?.orders.length || 0} lifetime transactions recorded
            </span>
            <Button variant="secondary" size="sm" onClick={handleCloseDrawer}>
              Close Panel
            </Button>
          </div>
        }
      >
        {selectedCustomer && (
          <div className="space-y-6">
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-3 gap-3 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-3">
              <div>
                <span className="text-[11px] font-medium text-[var(--admin-text-muted)] uppercase tracking-wider block">
                  Lifetime Value
                </span>
                <span className="font-mono text-[17px] font-bold text-[var(--admin-text-primary)]">
                  ₹{selectedCustomer.totalSpent.toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-[var(--admin-text-muted)] uppercase tracking-wider block">
                  Total Orders
                </span>
                <span className="font-mono text-[17px] font-bold text-[var(--admin-text-primary)]">
                  {selectedCustomer.totalOrders}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-[var(--admin-text-muted)] uppercase tracking-wider block">
                  Avg. Ticket Size
                </span>
                <span className="font-mono text-[17px] font-bold text-[var(--admin-text-primary)]">
                  ₹{selectedCustomer.averageOrderValue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Contact & Address Section */}
            <div className="space-y-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                Contact & Shipping Details
              </h3>

              <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
                {/* Email */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px] text-[var(--admin-text-primary)]">
                    <Mail size={15} className="text-[var(--admin-text-muted)] shrink-0" />
                    <span>{selectedCustomer.email}</span>
                  </div>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label="Copy email"
                    onClick={() => handleCopy(selectedCustomer.email, "email")}
                  >
                    {copiedField === "email" ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </IconButton>
                </div>

                {/* Phone */}
                <div className="flex items-center justify-between border-t border-[var(--admin-border)] pt-3">
                  <div className="flex items-center gap-2 text-[13px] text-[var(--admin-text-primary)]">
                    <Phone size={15} className="text-[var(--admin-text-muted)] shrink-0" />
                    <span className="font-mono">{selectedCustomer.phone}</span>
                  </div>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label="Copy phone"
                    onClick={() => handleCopy(selectedCustomer.phone, "phone")}
                  >
                    {copiedField === "phone" ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </IconButton>
                </div>

                {/* Address */}
                <div className="flex items-start gap-2 border-t border-[var(--admin-border)] pt-3 text-[13px] text-[var(--admin-text-primary)]">
                  <MapPin size={15} className="text-[var(--admin-text-muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="leading-snug">
                      {selectedCustomer.address.line || "No street address on file."}
                    </p>
                    {selectedCustomer.address.pincode && (
                      <p className="font-mono text-[12px] text-[var(--admin-text-muted)] mt-0.5">
                        PIN: {selectedCustomer.address.pincode}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Order Ledger Timeline */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Order Ledger ({selectedCustomer.orders.length})
                </h3>
                <Link
                  href="/admin/orders"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--admin-text-primary)] hover:underline"
                >
                  All Store Orders
                  <ExternalLink size={12} />
                </Link>
              </div>

              {selectedCustomer.orders.length === 0 ? (
                <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-4 text-center text-[12px] text-[var(--admin-text-muted)]">
                  No orders placed yet.
                </div>
              ) : (
                <div className="divide-y divide-[var(--admin-border)] rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface)] overflow-hidden">
                  {selectedCustomer.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between p-3.5 hover:bg-[var(--admin-surface-hover)] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href="/admin/orders"
                            className="font-mono text-[13px] font-semibold text-[var(--admin-text-primary)] hover:underline"
                          >
                            {ord.id}
                          </Link>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              ord.status === "Delivered"
                                ? "bg-emerald-50 text-emerald-700"
                                : ord.status === "Shipped" || ord.status === "Packed"
                                ? "bg-blue-50 text-blue-700"
                                : ord.status === "Return Requested" || ord.status === "Returned"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-neutral-100 text-neutral-700"
                            }`}
                          >
                            {ord.status}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)]">
                          <span>{ord.date}</span>
                          <span>•</span>
                          <span>
                            {ord.itemsCount || ord.items?.length || 1}{" "}
                            {ord.itemsCount === 1 ? "item" : "items"}
                          </span>
                          <span>•</span>
                          <span className="uppercase">{ord.paymentMethod || "UPI"}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-[13px] font-bold text-[var(--admin-text-primary)]">
                          ₹{ord.total.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
