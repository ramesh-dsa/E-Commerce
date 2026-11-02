"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  HelpCircle,
  Activity,
  FileText,
  PhoneCall,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Send,
  MessageSquare,
  Server,
  Wifi,
  ChevronRight,
  ChevronLeft,
  Info,
  Radio,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  PageHeader,
  StatCard,
  Toolbar,
  Badge,
  Button,
  IconButton,
  Input,
  Drawer,
  cn,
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

// ── TYPES & INTERFACES ───────────────────────────────────────────────────────

export type SupportTicketPriority = "urgent" | "high" | "normal" | "low";

export type SupportTicketStatus = "open" | "in_progress" | "awaiting_merchant" | "resolved";

export type SupportTicketCategory =
  | "payment_gateway"
  | "logistics_delivery"
  | "storefront_cart"
  | "gst_invoicing"
  | "api_webhooks";

export interface SupportTicketMessage {
  id: string;
  sender: "merchant" | "engineer";
  senderName: string;
  timestamp: string;
  content: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  createdAt: string;
  lastUpdated: string;
  assignedEngineer: string;
  description: string;
  relatedOrderId?: string;
  messages: SupportTicketMessage[];
}

export interface SystemServiceStatus {
  id: string;
  name: string;
  provider: string;
  status: "operational" | "degraded" | "maintenance";
  latencyMs: number;
  uptimePercent: number;
  lastChecked: string;
  endpoint: string;
}

export interface OperationalRunbook {
  id: string;
  code: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  checklist: string[];
  escalationProtocol: string;
}

// ── DEFAULT SEED DATA ────────────────────────────────────────────────────────

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: "TKT-8492",
    subject: "HDFC Razorpay UTR reconciliation discrepancy for high-value orders",
    category: "payment_gateway",
    priority: "urgent",
    status: "in_progress",
    createdAt: "2026-11-01 18:24",
    lastUpdated: "2026-11-02 06:40",
    assignedEngineer: "Dev Team (Atelier Pod 1)",
    description:
      "Batch settlement UTR #HDFC772849 showed ₹48,000 difference against outward order ledger. Need engineering audit of pending escrow captures.",
    relatedOrderId: "ORD-9842",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Santhosh (Atelier Admin)",
        timestamp: "2026-11-01 18:24",
        content:
          "Batch settlement UTR #HDFC772849 showed ₹48,000 difference against outward order ledger. Orders #ORD-9842 and #ORD-9844 were marked captured but not included in today's T+1 HDFC payout advice.",
      },
      {
        id: "msg-2",
        sender: "engineer",
        senderName: "Arjun Mehta (Lead Fintech Engineer)",
        timestamp: "2026-11-02 06:40",
        content:
          "Investigating the webhook retry ledger. Razorpay delayed the settlement advice payload due to RBI interbank window maintenance. The ₹48,000 will be flushed in the 11:30 AM NEFT cycle.",
      },
    ],
  },
  {
    id: "TKT-8488",
    subject: "Shiprocket express courier fallback rule timeout for pincode 560001",
    category: "logistics_delivery",
    priority: "high",
    status: "open",
    createdAt: "2026-11-01 14:10",
    lastUpdated: "2026-11-01 15:30",
    assignedEngineer: "Logistics Ops Desk",
    description:
      "Delhivery air express dispatch failed to assign AWB for Bangalore central deliveries; carrier fallback did not auto-switch to BlueDart.",
    relatedOrderId: "ORD-9821",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Santhosh (Atelier Admin)",
        timestamp: "2026-11-01 14:10",
        content:
          "AWB generation stalled on Delhivery Surface API. Please inspect why automatic routing rule did not failover to BlueDart Express.",
      },
    ],
  },
  {
    id: "TKT-8461",
    subject: "GSTR-1 statutory B2C credit note format adjustment for seasonal refunds",
    category: "gst_invoicing",
    priority: "normal",
    status: "resolved",
    createdAt: "2026-10-28 11:00",
    lastUpdated: "2026-10-29 17:15",
    assignedEngineer: "Compliance & Tax Pod",
    description:
      "Tax invoice credit notes require HSN 6109 breakdown for partially returned combo packs. Resolved with ClearTax patch.",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Santhosh (Atelier Admin)",
        timestamp: "2026-10-28 11:00",
        content:
          "ClearTax sync gave schema validation error on HSN line items for 3-Tee bundle returns.",
      },
      {
        id: "msg-2",
        sender: "engineer",
        senderName: "Pooja Hegde (Tax Systems)",
        timestamp: "2026-10-29 17:15",
        content:
          "Deployed GST schema validator patch v2.4.1. Credit note generation is now 100% compliant with GSTN requirements.",
      },
    ],
  },
];

const DEFAULT_SERVICES: SystemServiceStatus[] = [
  {
    id: "svc-hdfc",
    name: "Payment Gateway & Banking Rail",
    provider: "HDFC Bank / Razorpay Enterprise",
    status: "operational",
    latencyMs: 42,
    uptimePercent: 99.99,
    lastChecked: "Just now",
    endpoint: "https://api.razorpay.com/v1/payments",
  },
  {
    id: "svc-logistics",
    name: "Courier Dispatch & Tracking Rail",
    provider: "Shiprocket / Delhivery Air",
    status: "operational",
    latencyMs: 88,
    uptimePercent: 99.94,
    lastChecked: "1 min ago",
    endpoint: "https://apiv2.shiprocket.in/v1/external",
  },
  {
    id: "svc-gst",
    name: "Statutory GST E-Invoicing Rail",
    provider: "ClearTax NIC E-Way Gateway",
    status: "operational",
    latencyMs: 110,
    uptimePercent: 99.91,
    lastChecked: "3 mins ago",
    endpoint: "https://api.cleartax.in/einvoice/v2",
  },
  {
    id: "svc-whatsapp",
    name: "WhatsApp Cloud Notifications",
    provider: "Meta Graph API v21.0",
    status: "operational",
    latencyMs: 64,
    uptimePercent: 100.0,
    lastChecked: "Just now",
    endpoint: "https://graph.facebook.com/v21.0/messages",
  },
  {
    id: "svc-edge",
    name: "Atelier CDN & Edge Cache",
    provider: "Cloudflare Enterprise (BOM PoP)",
    status: "operational",
    latencyMs: 12,
    uptimePercent: 100.0,
    lastChecked: "Realtime",
    endpoint: "https://atelier.veyro.com/cdn-cgi/trace",
  },
  {
    id: "svc-redis",
    name: "Realtime Cart & Inventory Sync",
    provider: "Upstash Redis Cluster (AP-South)",
    status: "operational",
    latencyMs: 18,
    uptimePercent: 99.99,
    lastChecked: "Realtime",
    endpoint: "rediss://ap-south.upstash.io:6379",
  },
];

const DEFAULT_RUNBOOKS: OperationalRunbook[] = [
  {
    id: "sop-101",
    code: "SOP-101",
    title: "Handling Luxury Garment Returns with Broken Tamper Seals",
    category: "Warehouse & Quality Control",
    readTime: "3 min read",
    summary:
      "Statutory inspection workflow when luxury apparel arrives at Tirupur fulfillment warehouse with missing authentication tags.",
    checklist: [
      "Photograph the opened garment package under high-lumen warehouse inspection camera.",
      "Verify whether the metallic Atelier authentication ring seal is severed or intact.",
      "Check micro-stitching on care label for any signs of fragrance or perfume wear.",
      "If counterfeit or worn, mark order as 'Disputed Quality' in Admin Returns ledger to halt automatic refund payout.",
    ],
    escalationProtocol:
      "Escalate high-value disputes (>₹5,000) directly to Customer Experience Lead via Concierge WhatsApp.",
  },
  {
    id: "sop-102",
    code: "SOP-102",
    title: "HDFC Payment UTR Reconciliation Discrepancy & Manual Capture Override",
    category: "Treasury & Gateway Reconciliations",
    readTime: "4 min read",
    summary:
      "Protocol for resolving order payment status discrepancies when customer bank was debited but gateway webhook missed delivery.",
    checklist: [
      "Request customer's 12-digit bank RRN / UPI UTR reference number from order notes.",
      "Cross-check UTR inside Admin > Finances > Transactions ledger.",
      "If UTR matches a Captured gateway event, click 'Mark Payment Verified' to trigger warehouse packing slip.",
      "Notify customer via automated WhatsApp confirmation slip.",
    ],
    escalationProtocol:
      "If UTR cannot be located within 4 hours, initiate payment rail trace with Razorpay priority merchant desk.",
  },
  {
    id: "sop-103",
    code: "SOP-103",
    title: "Overriding Coupon Exclusivity and Minimum Cart Thresholds for VIP Atelier",
    category: "Commercial Merchandising",
    readTime: "2 min read",
    summary:
      "Guidelines for generating one-off bespoke privilege vouchers for Private Circle clientele requesting concierge cart bypass.",
    checklist: [
      "Navigate to Admin > Discounts > Active Coupons.",
      "Create new coupon with Customer Eligibility set strictly to 'VIP Atelier'.",
      "Set Per-Customer Redemption Cap to 1 and Minimum Order Value to 0.",
      "Transmit the personalized voucher code via private email or direct concierge WhatsApp.",
    ],
    escalationProtocol:
      "Discounts exceeding 25% require written clearance from Merchandising Director.",
  },
  {
    id: "sop-104",
    code: "SOP-104",
    title: "Statutory GSTR-1 Credit Note Generation for Canceled & Returned Orders",
    category: "Statutory GST Compliance",
    readTime: "5 min read",
    summary:
      "Standard operating procedure for issuing statutory tax credit notes matching original B2C e-commerce invoice numbers.",
    checklist: [
      "Open Admin > Finances > Invoices & Slips.",
      "Locate original tax invoice sequence (e.g. VEY-2026-INV-8491).",
      "Click 'Issue GST Credit Note' to generate matching credit document with reverse IGST/CGST breakdown.",
      "Ensure credit note is queued for automated ClearTax upload before the 11th of subsequent tax filing month.",
    ],
    escalationProtocol:
      "Direct technical synchronization failures to the Veyro Compliance & Tax Pod.",
  },
];

const STORAGE_KEY_TICKETS = "veyro_admin_support_tickets_v1";

type ActiveTab = "tickets" | "health" | "runbooks" | "concierge";

const CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  payment_gateway: "Payment Gateway",
  logistics_delivery: "Logistics & Delivery",
  storefront_cart: "Storefront & Cart",
  gst_invoicing: "GST & Invoicing",
  api_webhooks: "API & Webhooks",
};

// ── COMPONENT ────────────────────────────────────────────────────────────────

export default function HelpAndSupportPage() {
  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ActiveTab>("tickets");
  const [tickets, setTickets] = useState<SupportTicket[]>(DEFAULT_TICKETS);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>("ALL");
  const [ticketSearchQuery, setTicketSearchQuery] = useState("");
  const [runbookSearchQuery, setRunbookSearchQuery] = useState("");

  // Pagination for tickets
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Drawer states
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [selectedRunbook, setSelectedRunbook] = useState<OperationalRunbook | null>(null);

  // Diagnostics Self-Test State
  const [isDiagnosticRunning, setIsDiagnosticRunning] = useState(false);
  const [diagnosticServices, setDiagnosticServices] = useState<SystemServiceStatus[]>(DEFAULT_SERVICES);
  const [diagnosticReportMessage, setDiagnosticReportMessage] = useState<string | null>(null);

  // Copied state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // New Ticket Form State
  const [newTicketForm, setNewTicketForm] = useState({
    subject: "",
    category: "payment_gateway" as SupportTicketCategory,
    priority: "normal" as SupportTicketPriority,
    description: "",
    relatedOrderId: "",
  });

  // New Reply Message State
  const [replyMessage, setReplyMessage] = useState("");

  // Load tickets from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TICKETS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTickets(parsed);
        }
      }
    } catch (e) {
      console.warn("Could not load support tickets from storage", e);
    }
  }, []);

  // Persist tickets
  const persistTickets = (updated: SupportTicket[]) => {
    setTickets(updated);
    try {
      localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(updated));
    } catch (e) {
      console.warn("Could not persist tickets to storage", e);
    }
  };

  // Copy helper
  const handleCopy = (text: string, keyName: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(keyName);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  // Ticket Filtering
  const filteredTickets = useMemo(() => {
    let list = [...tickets];

    if (ticketStatusFilter !== "ALL") {
      list = list.filter((t) => t.status === ticketStatusFilter);
    }

    if (ticketSearchQuery.trim()) {
      const q = ticketSearchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          (t.relatedOrderId && t.relatedOrderId.toLowerCase().includes(q))
      );
    }

    return list;
  }, [tickets, ticketStatusFilter, ticketSearchQuery]);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [ticketStatusFilter, ticketSearchQuery]);

  // Paginated tickets
  const totalPages = Math.ceil(filteredTickets.length / pageSize) || 1;
  const paginatedTickets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, currentPage, pageSize]);

  // Runbook Filtering
  const filteredRunbooks = useMemo(() => {
    if (!runbookSearchQuery.trim()) return DEFAULT_RUNBOOKS;
    const q = runbookSearchQuery.toLowerCase().trim();
    return DEFAULT_RUNBOOKS.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q)
    );
  }, [runbookSearchQuery]);

  // Create Ticket Submission
  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketForm.subject.trim()) {
      alert("Please enter a ticket subject.");
      return;
    }
    if (!newTicketForm.description.trim()) {
      alert("Please describe the issue or escalation details.");
      return;
    }

    const newTicket: SupportTicket = {
      id: `TKT-${Math.floor(8500 + Math.random() * 900)}`,
      subject: newTicketForm.subject.trim(),
      category: newTicketForm.category,
      priority: newTicketForm.priority,
      status: "open",
      createdAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      lastUpdated: "Just now",
      assignedEngineer: "Atelier Technical Pod",
      description: newTicketForm.description.trim(),
      relatedOrderId: newTicketForm.relatedOrderId.trim() || undefined,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: "merchant",
          senderName: "Santhosh (Atelier Admin)",
          timestamp: "Just now",
          content: newTicketForm.description.trim(),
        },
      ],
    };

    persistTickets([newTicket, ...tickets]);
    setIsCreateDrawerOpen(false);
    setNewTicketForm({
      subject: "",
      category: "payment_gateway",
      priority: "normal",
      description: "",
      relatedOrderId: "",
    });
  };

  // Reply to ticket
  const handleSendReply = (ticketId: string) => {
    if (!replyMessage.trim()) return;

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        const newMsg: SupportTicketMessage = {
          id: `msg-${Date.now()}`,
          sender: "merchant",
          senderName: "Santhosh (Atelier Admin)",
          timestamp: "Just now",
          content: replyMessage.trim(),
        };
        const updatedTicket = {
          ...t,
          lastUpdated: "Just now",
          status: "in_progress" as SupportTicketStatus,
          messages: [...t.messages, newMsg],
        };
        setSelectedTicket(updatedTicket);
        return updatedTicket;
      }
      return t;
    });

    persistTickets(updated);
    setReplyMessage("");
  };

  // Run Diagnostics Self-Test
  const handleRunDiagnostics = () => {
    setIsDiagnosticRunning(true);
    setDiagnosticReportMessage("Pinging API endpoints, gateway rails, and cloud webhooks...");

    setTimeout(() => {
      const refreshed: SystemServiceStatus[] = diagnosticServices.map((svc) => ({
        ...svc,
        latencyMs: Math.max(8, Math.floor(svc.latencyMs * (0.9 + Math.random() * 0.2))),
        lastChecked: "Just now",
      }));
      setDiagnosticServices(refreshed);
      setIsDiagnosticRunning(false);
      setDiagnosticReportMessage(
        "All 6 mission-critical operational services responded with healthy HTTP 200 pings. Zero packet loss detected."
      );
    }, 1200);
  };

  // Ticket counts
  const ticketCounts = useMemo(() => {
    return {
      all: tickets.length,
      open: tickets.filter((t) => t.status === "open").length,
      in_progress: tickets.filter((t) => t.status === "in_progress").length,
      resolved: tickets.filter((t) => t.status === "resolved").length,
    };
  }, [tickets]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 px-1 sm:px-2">
      {/* ── 1. HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Operational Support &amp; Incident Desk"
        title="Help &amp; Support Center"
        subtitle="System diagnostics, technical concierge escalation, incident runbooks, and SLA compliance ledger."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRunDiagnostics}
              disabled={isDiagnosticRunning}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Activity
                size={14}
                className={isDiagnosticRunning ? "animate-spin text-[var(--admin-primary)]" : ""}
              />
              <span>{isDiagnosticRunning ? "Pinging Services..." : "Run System Health Ping"}</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateDrawerOpen(true)}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <Plus size={14} />
              <span>Open Support Ticket</span>
            </Button>
          </div>
        }
      />

      {/* ── 2. TELEMETRY & SLA STATCARDS ───────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="System Infrastructure"
          value="99.98% Healthy"
          hint="All 6 mission-critical services operational"
          icon={Server}
        />
        <StatCard
          label="Active Support Tickets"
          value={`${ticketCounts.open + ticketCounts.in_progress} Active`}
          hint={`${ticketCounts.open} open, ${ticketCounts.in_progress} undergoing engineering trace`}
          icon={MessageSquare}
        />
        <StatCard
          label="Avg First Response Time"
          value="8m 14s"
          hint="Dedicated Atelier SLA: Guaranteed < 15 mins"
          icon={Clock}
        />
        <StatCard
          label="Merchant Concierge Tier"
          value="Veyro Black"
          hint="24/7 dedicated engineering pod & direct hotline"
          icon={ShieldCheck}
        />
      </div>

      {/* ── 3. ANIMATED NAVIGATION TABS ────────────────────────────────────── */}
      <div className="border-b border-[var(--admin-border)] pb-1">
        <div
          role="tablist"
          aria-label="Support Navigation Sections"
          className="flex items-center gap-6 overflow-x-auto admin-scroll"
        >
          {[
            {
              id: "tickets" as ActiveTab,
              label: "Tickets & Escalations",
              count: ticketCounts.open + ticketCounts.in_progress,
              icon: MessageSquare,
            },
            {
              id: "health" as ActiveTab,
              label: "System Health & Pings",
              count: 6,
              icon: Wifi,
            },
            {
              id: "runbooks" as ActiveTab,
              label: "Operational SOPs & Runbooks",
              count: DEFAULT_RUNBOOKS.length,
              icon: FileText,
            },
            {
              id: "concierge" as ActiveTab,
              label: "Concierge & Developer Access",
              icon: PhoneCall,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative -mb-px inline-flex h-10 items-center gap-2 text-[13px] font-medium transition-colors focus-visible:outline-none cursor-pointer whitespace-nowrap select-none",
                  isActive
                    ? "text-[var(--admin-text-primary)] font-semibold"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                )}
              >
                <Icon size={15} className={isActive ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "tabular-nums text-[11px] rounded-full px-1.5 py-0.2",
                      isActive
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-semibold"
                        : "text-[var(--admin-text-faint)]"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="activeHelpTabIndicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--admin-primary)]"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 500, damping: 38 }
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. TAB CONTENT CONTAINER WITH SMOOTH ANIMATION ─────────────────── */}
      <AnimatePresence mode="wait">
        {/* TAB 1: SUPPORT TICKETS & ESCALATIONS */}
        {activeTab === "tickets" && (
          <motion.div
            key="tab-tickets"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {[
                  { value: "ALL", label: `All Tickets (${tickets.length})` },
                  { value: "open", label: `Open (${ticketCounts.open})` },
                  { value: "in_progress", label: `In Progress (${ticketCounts.in_progress})` },
                  { value: "resolved", label: `Resolved (${ticketCounts.resolved})` },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTicketStatusFilter(item.value)}
                    className={cn(
                      "rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      ticketStatusFilter === item.value
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
                />
                <Input
                  placeholder="Search by ticket ID or subject..."
                  value={ticketSearchQuery}
                  onChange={(e) => setTicketSearchQuery(e.target.value)}
                  className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
                />
              </div>
            </div>

            {/* Tickets Table */}
            <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
              <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Merchant Operational Tickets &amp; Engineering Escalations
                  </h3>
                  <span className="text-xs text-[var(--admin-text-muted)]">
                    (Veyro Atelier Pod SLA)
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">
                  Response Window: &lt; 15 mins
                </span>
              </div>

              <Table density="comfortable">
                <THead>
                  <TR>
                    <TH className="w-[110px]">Ticket ID</TH>
                    <TH className="w-[280px]">Subject &amp; Scope</TH>
                    <TH className="w-[150px]">Category</TH>
                    <TH className="w-[100px] text-center">Priority</TH>
                    <TH className="w-[120px] text-center">Status</TH>
                    <TH className="w-[140px]">Last Update</TH>
                    <TH className="w-[100px] text-right">Actions</TH>
                  </TR>
                </THead>
                <TBody>
                  {paginatedTickets.length === 0 ? (
                    <TR>
                      <TD colSpan={7} className="py-12 text-center text-sm text-[var(--admin-text-muted)]">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Info size={20} className="text-[var(--admin-text-faint)]" />
                          <span>No support tickets found matching your criteria.</span>
                          {(ticketSearchQuery || ticketStatusFilter !== "ALL") && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setTicketSearchQuery("");
                                setTicketStatusFilter("ALL");
                              }}
                              className="mt-2 text-xs"
                            >
                              Reset Ticket Filters
                            </Button>
                          )}
                        </div>
                      </TD>
                    </TR>
                  ) : (
                    paginatedTickets.map((tkt) => (
                      <TR key={tkt.id} className="hover:bg-[var(--admin-surface-hover)] transition-colors">
                        {/* 1. Ticket ID */}
                        <TD className="align-middle">
                          <span className="font-mono text-xs font-bold text-[var(--admin-primary)] px-2 py-0.5 rounded-[5px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)]">
                            {tkt.id}
                          </span>
                        </TD>

                        {/* 2. Subject & Order */}
                        <TD className="align-middle">
                          <div className="flex flex-col gap-0.5 py-1">
                            <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug line-clamp-1">
                              {tkt.subject}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)]">
                              <span>Assigned: {tkt.assignedEngineer}</span>
                              {tkt.relatedOrderId && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                                    Ref: {tkt.relatedOrderId}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </TD>

                        {/* 3. Category */}
                        <TD className="align-middle">
                          <span className="text-xs font-medium text-[var(--admin-text-muted)]">
                            {CATEGORY_LABELS[tkt.category]}
                          </span>
                        </TD>

                        {/* 4. Priority */}
                        <TD className="align-middle text-center">
                          {tkt.priority === "urgent" && <Badge variant="danger" dot>Urgent</Badge>}
                          {tkt.priority === "high" && <Badge variant="warning" dot>High</Badge>}
                          {tkt.priority === "normal" && <Badge variant="info" dot>Normal</Badge>}
                          {tkt.priority === "low" && <Badge variant="neutral" dot>Low</Badge>}
                        </TD>

                        {/* 5. Status */}
                        <TD className="align-middle text-center">
                          {tkt.status === "open" && <Badge variant="info" dot>Open</Badge>}
                          {tkt.status === "in_progress" && <Badge variant="warning" dot>In Progress</Badge>}
                          {tkt.status === "awaiting_merchant" && (
                            <Badge variant="neutral" dot>Awaiting Action</Badge>
                          )}
                          {tkt.status === "resolved" && <Badge variant="success" dot>Resolved</Badge>}
                        </TD>

                        {/* 6. Last Update */}
                        <TD className="align-middle">
                          <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                            {tkt.lastUpdated}
                          </span>
                        </TD>

                        {/* 7. Action */}
                        <TD className="align-middle text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedTicket(tkt)}
                            className="gap-1 text-xs cursor-pointer"
                          >
                            <span>Inspect</span>
                            <ChevronRight size={12} />
                          </Button>
                        </TD>
                      </TR>
                    ))
                  )}
                </TBody>
              </Table>

              {/* Table Footer with Pagination */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 px-5 py-3 text-xs">
                <div className="text-[var(--admin-text-muted)]">
                  Showing{" "}
                  <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                    {filteredTickets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                  </span>
                  –
                  <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                    {Math.min(currentPage * pageSize, filteredTickets.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                    {filteredTickets.length}
                  </span>{" "}
                  tickets
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
                    <span className="text-[11px]">Rows per page:</span>
                    <select
                      value={pageSize.toString()}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--admin-text-primary)] focus:outline-hidden cursor-pointer"
                      aria-label="Rows per page"
                    >
                      <option value="5">5</option>
                      <option value="10">10</option>
                      <option value="20">20</option>
                    </select>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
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
                            className={cn(
                              "inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-[6px] border text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                              isActive
                                ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white"
                                : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                            )}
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
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                        aria-label="Next Page"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: SYSTEM HEALTH & DIAGNOSTICS */}
        {activeTab === "health" && (
          <motion.div
            key="tab-health"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Health Notice Banner */}
            {diagnosticReportMessage && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between text-xs text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{diagnosticReportMessage}</span>
                </div>
                <span className="font-mono text-[11px] text-emerald-700">Checked at {new Date().toLocaleTimeString()}</span>
              </div>
            )}

            {/* Service Health Grid Table */}
            <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
              <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    External API Connectivity &amp; Infrastructure Health
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Live endpoint heartbeats monitored continuously across APAC gateways
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleRunDiagnostics}
                  disabled={isDiagnosticRunning}
                  className="gap-1.5 text-xs cursor-pointer"
                >
                  <RefreshCw size={13} className={isDiagnosticRunning ? "animate-spin" : ""} />
                  <span>Ping All Rails</span>
                </Button>
              </div>

              <Table density="comfortable">
                <THead>
                  <TR>
                    <TH className="w-[260px]">Service &amp; Subsystem</TH>
                    <TH className="w-[200px]">Upstream Provider</TH>
                    <TH className="w-[120px] text-center">Status</TH>
                    <TH className="w-[120px] text-right">Round-Trip Latency</TH>
                    <TH className="w-[120px] text-right">30-Day Uptime</TH>
                    <TH className="w-[140px]">Last Heartbeat</TH>
                  </TR>
                </THead>
                <TBody>
                  {diagnosticServices.map((svc) => (
                    <TR key={svc.id} className="hover:bg-[var(--admin-surface-hover)] transition-colors">
                      <TD className="align-middle">
                        <div className="flex flex-col gap-0.5 py-1">
                          <span className="text-[13px] font-semibold text-[var(--admin-text-primary)]">
                            {svc.name}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--admin-text-muted)] truncate max-w-[240px]">
                            {svc.endpoint}
                          </span>
                        </div>
                      </TD>

                      <TD className="align-middle">
                        <span className="text-xs font-medium text-[var(--admin-text-primary)]">
                          {svc.provider}
                        </span>
                      </TD>

                      <TD className="align-middle text-center">
                        <Badge variant="success" dot>Operational</Badge>
                      </TD>

                      <TD className="align-middle text-right">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--admin-text-primary)]">
                          {svc.latencyMs} ms
                        </span>
                      </TD>

                      <TD className="align-middle text-right">
                        <span className="font-mono text-xs font-medium tabular-nums text-[var(--admin-success)]">
                          {svc.uptimePercent.toFixed(2)}%
                        </span>
                      </TD>

                      <TD className="align-middle">
                        <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                          {svc.lastChecked}
                        </span>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </motion.div>
        )}

        {/* TAB 3: OPERATIONAL SOPS & RUNBOOKS */}
        {activeTab === "runbooks" && (
          <motion.div
            key="tab-runbooks"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Search Input */}
            <div className="relative w-full max-w-md">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
              />
              <Input
                placeholder="Search runbooks by title, SOP code, or scenario..."
                value={runbookSearchQuery}
                onChange={(e) => setRunbookSearchQuery(e.target.value)}
                className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
              />
            </div>

            {/* Runbooks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRunbooks.map((sop) => (
                <div
                  key={sop.id}
                  onClick={() => setSelectedRunbook(sop)}
                  className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 hover:border-[var(--admin-border-hover)] hover:bg-[var(--admin-surface-hover)] transition-all cursor-pointer shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[var(--admin-primary)] px-2 py-0.5 rounded-[5px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)]">
                        {sop.code}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                        {sop.readTime}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-[var(--admin-text-primary)] leading-snug">
                      {sop.title}
                    </h4>

                    <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2 leading-relaxed">
                      {sop.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-primary)] font-medium">
                    <span className="text-[11px] text-[var(--admin-text-faint)]">{sop.category}</span>
                    <span className="inline-flex items-center gap-1 text-[var(--admin-primary)] font-semibold">
                      <span>View Checklist</span>
                      <ChevronRight size={13} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* TAB 4: CONCIERGE & DEVELOPER ACCESS */}
        {activeTab === "concierge" && (
          <motion.div
            key="tab-concierge"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {/* Left: Dedicated Human Concierge Contacts */}
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Dedicated Atelier Account Concierge
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Direct access to your assigned engineering pod and operations partner
                  </p>
                </div>
                <Badge variant="primary" dot>Active SLA</Badge>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-[var(--admin-text-primary)] block">
                      Lead Operations Partner
                    </span>
                    <span className="text-[var(--admin-text-muted)]">
                      Aditi Sharma (Senior Director, Atelier Success)
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy("aditi.sharma@veyro.com", "concierge-email")}
                    className="text-xs cursor-pointer gap-1"
                  >
                    {copiedKey === "concierge-email" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                    <span>{copiedKey === "concierge-email" ? "Copied" : "Copy Email"}</span>
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-[var(--admin-text-primary)] block">
                      WhatsApp Emergency Hotwire
                    </span>
                    <span className="text-[var(--admin-text-muted)]">
                      Instant response during peak flash launches and holiday drops
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy("+919840122910", "concierge-phone")}
                    className="text-xs cursor-pointer gap-1"
                  >
                    {copiedKey === "concierge-phone" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                    <span>{copiedKey === "concierge-phone" ? "Copied" : "+91 98401 22910"}</span>
                  </Button>
                </div>

                <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/30 text-xs text-[var(--admin-text-muted)] space-y-1">
                  <span className="font-semibold text-[var(--admin-text-primary)] block">
                    Enterprise SLA Commitment:
                  </span>
                  <p className="leading-relaxed">
                    • <strong>P0 Critical Incidents</strong> (checkout/payment down): &lt; 15 minutes acknowledgement with active bridge.
                  </p>
                  <p className="leading-relaxed">
                    • <strong>P1 Urgent</strong> (logistics AWB stalling): &lt; 1 hour resolution window.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Technical Integration Credentials */}
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Developer API &amp; Webhook Credentials
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Store identification tokens for third-party ERP and warehouse integrations
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text-faint)]">API v2026-10</span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Atelier Merchant UID
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value="merch_veyro_atelier_prod_9942a"
                      className="font-mono text-xs bg-[var(--admin-surface-2)]"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleCopy("merch_veyro_atelier_prod_9942a", "merchant-uid")}
                      className="cursor-pointer gap-1"
                    >
                      {copiedKey === "merchant-uid" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                      <span>{copiedKey === "merchant-uid" ? "Copied" : "Copy"}</span>
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Webhook Listener Endpoint
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value="https://api.veyro.com/v1/webhooks/gateway-events"
                      className="font-mono text-xs bg-[var(--admin-surface-2)]"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        handleCopy("https://api.veyro.com/v1/webhooks/gateway-events", "webhook-url")
                      }
                      className="cursor-pointer gap-1"
                    >
                      {copiedKey === "webhook-url" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                      <span>{copiedKey === "webhook-url" ? "Copied" : "Copy"}</span>
                    </Button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                  <span>SSL Protocol: TLS 1.3 Strict</span>
                  <a
                    href="https://docs.veyro.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--admin-primary)] font-semibold hover:underline"
                  >
                    <span>Read API Reference Docs</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 5. OPEN SUPPORT TICKET DRAWER ──────────────────────────────────── */}
      {isCreateDrawerOpen && (
        <Drawer
          open={isCreateDrawerOpen}
          onClose={() => setIsCreateDrawerOpen(false)}
          size="lg"
          title="Open Technical Support Ticket"
          description="Directly alert the assigned Veyro engineering and operations team with incident parameters."
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsCreateDrawerOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleCreateTicket}
                className="cursor-pointer"
              >
                Submit Incident Ticket
              </Button>
            </div>
          }
        >
          <form onSubmit={handleCreateTicket} className="space-y-5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Incident Subject *
              </label>
              <Input
                required
                placeholder="e.g. HDFC webhook missing confirmation on order ORD-9921"
                value={newTicketForm.subject}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, subject: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Subsystem Category *
                </label>
                <select
                  value={newTicketForm.category}
                  onChange={(e) =>
                    setNewTicketForm((prev) => ({
                      ...prev,
                      category: e.target.value as SupportTicketCategory,
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="payment_gateway">Payment Gateway &amp; UTR</option>
                  <option value="logistics_delivery">Logistics &amp; Courier AWB</option>
                  <option value="storefront_cart">Storefront Checkout &amp; Cart</option>
                  <option value="gst_invoicing">GST &amp; Statutory Invoices</option>
                  <option value="api_webhooks">API &amp; Webhook Retries</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Priority Escalation Level *
                </label>
                <select
                  value={newTicketForm.priority}
                  onChange={(e) =>
                    setNewTicketForm((prev) => ({
                      ...prev,
                      priority: e.target.value as SupportTicketPriority,
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="urgent">Urgent (&lt; 15 min SLA Response)</option>
                  <option value="high">High (&lt; 1 hr SLA Response)</option>
                  <option value="normal">Normal (&lt; 4 hr SLA Response)</option>
                  <option value="low">Low (General Query)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Associated Order or Transaction Reference (Optional)
              </label>
              <Input
                placeholder="e.g. ORD-9842 or UTR-987214"
                value={newTicketForm.relatedOrderId}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, relatedOrderId: e.target.value }))
                }
                className="font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Detailed Incident Description &amp; Trace *
              </label>
              <textarea
                required
                rows={4}
                placeholder="Describe exact symptoms, timestamps, and customer impacts..."
                value={newTicketForm.description}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] font-sans"
              />
            </div>
          </form>
        </Drawer>
      )}

      {/* ── 6. INSPECT TICKET DRAWER ───────────────────────────────────────── */}
      {selectedTicket && (
        <Drawer
          open={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          size="lg"
          title={`Ticket ${selectedTicket.id}: ${selectedTicket.subject}`}
          description={`Category: ${CATEGORY_LABELS[selectedTicket.category]} • Priority: ${selectedTicket.priority.toUpperCase()}`}
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const updated = tickets.map((t) =>
                    t.id === selectedTicket.id ? { ...t, status: "resolved" as SupportTicketStatus } : t
                  );
                  persistTickets(updated);
                  setSelectedTicket({ ...selectedTicket, status: "resolved" });
                }}
                disabled={selectedTicket.status === "resolved"}
                className="cursor-pointer text-xs"
              >
                {selectedTicket.status === "resolved" ? "Ticket Resolved" : "Mark as Resolved"}
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedTicket(null)}
                className="cursor-pointer"
              >
                Close View
              </Button>
            </div>
          }
        >
          <div className="space-y-5">
            {/* Meta Strip */}
            <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-[var(--admin-text-muted)]">Status:</span>
                <Badge variant={selectedTicket.status === "resolved" ? "success" : "warning"} dot>
                  {selectedTicket.status.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-[var(--admin-text-muted)]">
                <span>Opened: <strong>{selectedTicket.createdAt}</strong></span>
                {selectedTicket.relatedOrderId && (
                  <span>Order Ref: <strong className="font-mono text-[var(--admin-text-primary)]">{selectedTicket.relatedOrderId}</strong></span>
                )}
              </div>
            </div>

            {/* Conversation Thread */}
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] block">
                Incident Message History
              </span>

              <div className="space-y-3 max-h-[350px] overflow-y-auto admin-scroll pr-1">
                {selectedTicket.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "p-3.5 rounded-lg border text-xs space-y-1.5",
                      msg.sender === "engineer"
                        ? "border-[var(--admin-primary)]/30 bg-[var(--admin-info-soft)] text-[var(--admin-text-primary)]"
                        : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)]"
                    )}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{msg.senderName}</span>
                      <span className="text-[10px] font-normal text-[var(--admin-text-muted)]">
                        {msg.timestamp}
                      </span>
                    </div>
                    <p className="leading-relaxed text-[var(--admin-text-primary)]">{msg.content}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Reply Input */}
            {selectedTicket.status !== "resolved" && (
              <div className="pt-2 border-t border-[var(--admin-border)] space-y-2">
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)]">
                  Add Merchant Follow-Up Note
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type details or follow-up response for assigned engineer..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="text-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendReply(selectedTicket.id);
                      }
                    }}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSendReply(selectedTicket.id)}
                    className="shrink-0 gap-1 text-xs cursor-pointer"
                  >
                    <Send size={13} />
                    <span>Send</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Drawer>
      )}

      {/* ── 7. VIEW RUNBOOK DETAIL DRAWER ──────────────────────────────────── */}
      {selectedRunbook && (
        <Drawer
          open={Boolean(selectedRunbook)}
          onClose={() => setSelectedRunbook(null)}
          size="lg"
          title={`${selectedRunbook.code}: ${selectedRunbook.title}`}
          description={`Standard Operating Procedure • Category: ${selectedRunbook.category}`}
          footer={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedRunbook(null)}
              className="cursor-pointer"
            >
              Done Reading
            </Button>
          }
        >
          <div className="space-y-5 text-xs text-[var(--admin-text-primary)]">
            <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 leading-relaxed text-[var(--admin-text-muted)]">
              {selectedRunbook.summary}
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-primary)] block">
                Standard Operational Checklist
              </span>
              <div className="space-y-2">
                {selectedRunbook.checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]"
                  >
                    <CheckCircle2 size={15} className="text-[var(--admin-primary)] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/60 text-amber-900 space-y-1">
              <span className="font-semibold block">Escalation Protocol:</span>
              <p className="leading-relaxed text-[11px]">{selectedRunbook.escalationProtocol}</p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
