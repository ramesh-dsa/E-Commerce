"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  HelpCircle,
  BookOpen,
  PhoneCall,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  Send,
  MessageSquare,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Info,
  Copy,
  Check,
  Sparkles,
  ShoppingBag,
  CreditCard,
  Package,
  Layers,
  ArrowRight,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  PageHeader,
  StatCard,
  Badge,
  Button,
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

// ── TYPES & INTERFACES ───────────────────────────────────────────────────────

export type SupportTicketPriority = "urgent" | "high" | "normal" | "low";

export type SupportTicketStatus = "open" | "in_progress" | "resolved";

export type SupportTicketCategory =
  | "storefront_sections"
  | "discounts_bundles"
  | "orders_shipping"
  | "payments_refunds"
  | "inventory_products"
  | "admin_account";

export interface SupportTicketMessage {
  id: string;
  sender: "merchant" | "support";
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
  assignedTo: string;
  description: string;
  relatedOrderId?: string;
  messages: SupportTicketMessage[];
}

export interface StoreGuide {
  id: string;
  code: string;
  title: string;
  category: "Discounts & Bundles" | "Storefront & Sections" | "Orders & Shipping" | "Payments & Refunds" | "Inventory & Stock";
  readTime: string;
  summary: string;
  prerequisites: string[];
  checklist: string[];
  proTip: string;
}

export interface FAQItem {
  id: string;
  category: "Promotions & Bundles" | "Custom Sections" | "Orders & Pickups" | "Refunds & Gateway" | "Catalog & Stock";
  question: string;
  answer: string;
  relatedLink?: {
    label: string;
    href: string;
  };
}

// ── SEED DATA (AUTHENTIC E-COMMERCE CONTEXT) ─────────────────────────────────

const DEFAULT_GUIDES: StoreGuide[] = [
  {
    id: "gd-bundles",
    code: "GUIDE-01",
    title: "Setting Up Cart Auto-Apply Bundle Rules (e.g., Buy 3 for ₹1,199)",
    category: "Discounts & Bundles",
    readTime: "3 min read",
    summary:
      "Step-by-step procedure for configuring tiered volume pricing formulas and fixed-price combo deals that trigger automatically inside customer carts.",
    prerequisites: [
      "Target products must belong to the selected Category Scope (e.g. Clothing T-Shirts).",
      "Ensure minimum cart quantity threshold is set (e.g., minimum 3 items).",
    ],
    checklist: [
      "Open Admin > Discounts > Bundle Rules and click '+ Create Bundle Rule'.",
      "Set an internal name (e.g. Signature 3-Tee Atelier Box) and a compelling storefront badge.",
      "Select Bundle Mechanism: choose 'Fixed Price' (e.g. ₹1,199) or 'Volume % OFF'.",
      "Set Qualifying Quantity Trigger to 3 and select Category Scope: 'Clothing (T-Shirts)'.",
      "Toggle 'Automatically apply in cart' so customers receive the discount without typing codes.",
      "Review the simulated Factory Margin to ensure profitability exceeds your 45% floor.",
      "Click 'Deploy Bundle Algorithm' and test the bundle in the storefront cart drawer.",
    ],
    proTip:
      "Enable Cart Auto-Apply so shoppers immediately see their savings breakdown in the slide-out cart drawer without having to remember a coupon code.",
  },
  {
    id: "gd-sections",
    code: "GUIDE-02",
    title: "Configuring Custom Homepage Sections & Filter Groups",
    category: "Storefront & Sections",
    readTime: "4 min read",
    summary:
      "How to use the 2-step structured filter builder to create custom collection categories with interactive filter sub-options for customers.",
    prerequisites: [
      "Prepare your main category topic (e.g. Fit Silhouette, Price Range, or Color Palette).",
      "Ensure products have matching tags or categories in the catalog.",
    ],
    checklist: [
      "Navigate to Admin > Custom Sections and click '+ Create New Section'.",
      "Fill in Section Title (e.g. 'Oversized Streetwear Edit') and URL slug (e.g. 'oversized-edit').",
      "In the Filter Builder, select a 1-click Starter Preset or define your own Main Topic.",
      "Add sub-option chips (e.g. 'Boxy Drop', 'Relaxed Cut', 'Heavyweight 280gsm').",
      "Inspect the live interactive storefront preview on the right side of the screen.",
      "Click 'Create Section' to immediately deploy the filterable collection page to the storefront.",
    ],
    proTip:
      "Use our 1-click Starter Presets (Fit Silhouette, Color Palette, Price Range) to instantly populate consistent sub-options across your store.",
  },
  {
    id: "gd-returns",
    code: "GUIDE-03",
    title: "Processing Customer Returns, Quality Checks & Pickups",
    category: "Orders & Shipping",
    readTime: "3 min read",
    summary:
      "Standard operating workflow for inspecting return requests, verifying customer photo evidence, and issuing automated reverse courier pick-ups.",
    prerequisites: [
      "Customer must have submitted an order return request within the 7-day return window.",
      "Return items must retain brand tags and tamper seals.",
    ],
    checklist: [
      "Open Admin > Returns to review incoming return requests.",
      "Click 'Inspect Return' on any open request to check customer reason and photos.",
      "Verify the item's delivery date and eligibility criteria.",
      "Click 'Approve Return' to generate an automated reverse pickup request with Delhivery / Shiprocket.",
      "When the physical item reaches the warehouse, perform QC inspection and mark as 'Quality Verified'.",
      "Trigger refund to customer's original payment method via the Returns ledger.",
    ],
    proTip:
      "Always verify customer-uploaded photos before approving reverse logistics to prevent invalid claims on worn or washed apparel.",
  },
  {
    id: "gd-inventory",
    code: "GUIDE-04",
    title: "Managing Low-Stock Thresholds & Variant Inventory",
    category: "Inventory & Stock",
    readTime: "3 min read",
    summary:
      "How to monitor inventory levels, configure safety stock buffers, and prevent sold-out disruptions on core tees, footwear, and accessories.",
    prerequisites: [
      "Product SKUs must be created with sizes/variants.",
    ],
    checklist: [
      "Navigate to Admin > Products and filter by 'Low Stock' or 'Out of Stock'.",
      "Review stock levels across sizes (S, M, L, XL, XXL) for active styles.",
      "Click 'Edit Product' to adjust available units or set custom stock alerts.",
      "Recommended: Maintain a minimum safety buffer of 10 units for fast-moving Classic Tees.",
      "Save adjustments; inventory counters sync in real-time with customer storefront badges.",
    ],
    proTip:
      "Products with fewer than 5 units left automatically display an 'Only few left' urgency tag on the storefront to boost purchase conversion.",
  },
  {
    id: "gd-payments",
    code: "GUIDE-05",
    title: "Reconciling Gateway Payments & Resolving UTR Queries",
    category: "Payments & Refunds",
    readTime: "4 min read",
    summary:
      "Protocol for resolving payment status questions when a customer's bank was debited but the order shows pending verification.",
    prerequisites: [
      "Ask customer for their 12-digit bank RRN / UPI UTR reference number.",
    ],
    checklist: [
      "Obtain the 12-digit UTR reference number from the customer.",
      "Open Admin > Orders, locate the customer order, and open 'Order Inspection'.",
      "Cross-check the UTR against the Razorpay / HDFC captured webhook ledger.",
      "If captured, click 'Mark Payment Verified' to immediately queue packing and fulfillment.",
      "If the bank debited funds during an interbank maintenance window, advise customer that automatic bank reversal occurs within 48 hours.",
    ],
    proTip:
      "UPI payments that fail due to bank server timeouts are automatically reversed to the customer's account by NPCI within 24 to 48 hours.",
  },
  {
    id: "gd-gst",
    code: "GUIDE-06",
    title: "Generating Statutory GST Invoices & Customer Credit Notes",
    category: "Payments & Refunds",
    readTime: "3 min read",
    summary:
      "Guidelines for generating GST-compliant tax invoices with HSN breakdown and issuing statutory credit notes for customer order cancellations.",
    prerequisites: [
      "Store GSTIN and business address must be configured in Admin > Settings.",
    ],
    checklist: [
      "Open Admin > Orders and select any completed or dispatched order.",
      "Review the tax breakdown: HSN 6109 (T-Shirts) with CGST + SGST (intra-state) or IGST (inter-state).",
      "Click 'Download Tax Invoice' to generate a customer-ready PDF invoice with statutory QR code.",
      "For returned or refunded items, click 'Issue GST Credit Note' to adjust outward tax liability.",
      "Export monthly sales ledger via 'Export Orders CSV' for your monthly GSTR-1 accountant filing.",
    ],
    proTip:
      "All invoices generated through Veyro automatically comply with Indian E-Commerce statutory tax rules, including reverse charge and TCS disclosures.",
  },
];

const DEFAULT_FAQS: FAQItem[] = [
  {
    id: "faq-1",
    category: "Promotions & Bundles",
    question: "How do Cart Auto-Apply bundles interact with manual coupon codes?",
    answer:
      "By default, bundle discounts auto-apply directly to qualifying items in the customer's cart. Regular coupon codes (created under Admin > Discounts > Active Coupons) can either be stacked with bundles or set to 'Exclusive' to prevent double-discounting on already discounted bundle packages.",
    relatedLink: {
      label: "Manage Bundle Rules",
      href: "/admin/discounts/bundles",
    },
  },
  {
    id: "faq-2",
    category: "Custom Sections",
    question: "Can I add or remove sub-options from an existing Custom Section at any time?",
    answer:
      "Yes! Navigate to Admin > Custom Sections, click 'Edit' on any section, and use the 2-step structured filter builder. You can add new filter sub-options, remove chips, or rename topics. Changes update immediately on your storefront collection page without restarting or rebuilding the app.",
    relatedLink: {
      label: "Open Custom Sections",
      href: "/admin/custom-sections",
    },
  },
  {
    id: "faq-3",
    category: "Refunds & Gateway",
    question: "How long do customer refunds take to reflect in bank accounts?",
    answer:
      "Refund timelines depend on the customer's original payment method: UPI and Netbanking refunds typically reflect within 24 to 48 hours. Credit card and debit card refunds usually take 3 to 5 business days to appear on the customer's billing statement.",
  },
  {
    id: "faq-4",
    category: "Catalog & Stock",
    question: "What happens when a product size or variant reaches 0 stock?",
    answer:
      "When a size runs out of stock, it is automatically marked as 'Sold Out' on the product page. Customers can still view other available sizes, and store operators can view low-stock alerts on Admin > Products to coordinate restocking.",
    relatedLink: {
      label: "View Products Inventory",
      href: "/admin/products",
    },
  },
  {
    id: "faq-5",
    category: "Orders & Pickups",
    question: "How do I export my orders or sales analytics to CSV?",
    answer:
      "Every major page in the Veyro admin (Orders, Products, Active Coupons, Bundle Rules, and Sales Analytics) features an 'Export CSV' button in the top action bar. Click it at any time to instantly download a spreadsheet of your filtered data.",
  },
];

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: "TKT-8488",
    subject: "Courier pickup routing fallback for Bangalore central deliveries",
    category: "orders_shipping",
    priority: "high",
    status: "open",
    createdAt: "2026-11-01 14:10",
    lastUpdated: "2026-11-01 15:30",
    assignedTo: "Veyro Shipping Concierge",
    description:
      "Delhivery air express dispatch experienced an API timeout for central Bangalore delivery hubs; carrier fallback did not auto-switch to BlueDart Express.",
    relatedOrderId: "ORD-9821",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-11-01 14:10",
        content:
          "AWB generation stalled on Delhivery Surface API for order ORD-9821. Please verify why automatic routing rule did not failover to BlueDart Express.",
      },
      {
        id: "msg-2",
        sender: "support",
        senderName: "Shipping Desk",
        timestamp: "2026-11-01 15:30",
        content:
          "We identified the pincode gateway latency. AWB has been manually routed to BlueDart Air Express (#BLU-9840218). Tracking is now active.",
      },
    ],
  },
  {
    id: "TKT-8492",
    subject: "Payment gateway auto-capture confirmation for high-value orders",
    category: "payments_refunds",
    priority: "normal",
    status: "in_progress",
    createdAt: "2026-11-01 18:24",
    lastUpdated: "2026-11-02 06:40",
    assignedTo: "Payments & Accounting Desk",
    description:
      "Batch settlement UTR showed ₹48,000 difference against outward order ledger. Verifying pending escrow captures.",
    relatedOrderId: "ORD-9842",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-11-01 18:24",
        content:
          "Orders #ORD-9842 and #ORD-9844 were marked captured on the storefront but not included in today's morning payout advice.",
      },
      {
        id: "msg-2",
        sender: "support",
        senderName: "Fintech Support",
        timestamp: "2026-11-02 06:40",
        content:
          "Razorpay delayed the settlement advice payload due to RBI interbank window maintenance. The ₹48,000 will be flushed in the upcoming 11:30 AM NEFT cycle.",
      },
    ],
  },
  {
    id: "TKT-8461",
    subject: "GST-1 tax credit note format for customer combo returns",
    category: "payments_refunds",
    priority: "normal",
    status: "resolved",
    createdAt: "2026-10-28 11:00",
    lastUpdated: "2026-10-29 17:15",
    assignedTo: "Tax & Compliance Support",
    description:
      "Tax invoice credit notes required HSN 6109 breakdown for partially returned combo packs. Resolved with updated credit note template.",
    messages: [
      {
        id: "msg-1",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-10-28 11:00",
        content:
          "Need credit note PDF format adjusted with HSN itemization for partially returned 3-Tee bundles.",
      },
      {
        id: "msg-2",
        sender: "support",
        senderName: "Tax Compliance",
        timestamp: "2026-10-29 17:15",
        content:
          "Updated template deployed. Credit notes now automatically calculate proportional HSN 6109 tax credits for returned bundle units.",
      },
    ],
  },
];

const STORAGE_KEY_TICKETS = "veyro_admin_support_tickets_v2";

type ActiveTab = "guides" | "faqs" | "tickets" | "contact";

const CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  storefront_sections: "Storefront & Sections",
  discounts_bundles: "Discounts & Bundles",
  orders_shipping: "Orders & Shipping",
  payments_refunds: "Payments & Refunds",
  inventory_products: "Inventory & Stock",
  admin_account: "Admin & Account",
};

// ── MAIN HELP & SUPPORT COMPONENT ────────────────────────────────────────────

export default function HelpAndSupportPage() {
  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ActiveTab>("guides");

  // Tickets state
  const [tickets, setTickets] = useState<SupportTicket[]>(DEFAULT_TICKETS);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>("ALL");
  const [ticketSearchQuery, setTicketSearchQuery] = useState("");

  // Guides state
  const [guideCategoryFilter, setGuideCategoryFilter] = useState<string>("ALL");
  const [guideSearchQuery, setGuideSearchQuery] = useState("");
  const [selectedGuide, setSelectedGuide] = useState<StoreGuide | null>(null);

  // FAQs state
  const [faqSearchQuery, setFaqSearchQuery] = useState("");
  const [expandedFaqs, setExpandedFaqs] = useState<Record<string, boolean>>({
    "faq-1": true,
    "faq-2": false,
  });

  // Ticket pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Drawers
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  // Copy state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // New Ticket Form State
  const [newTicketForm, setNewTicketForm] = useState({
    subject: "",
    category: "orders_shipping" as SupportTicketCategory,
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

  // Ticket counts
  const ticketCounts = useMemo(() => {
    return {
      all: tickets.length,
      open: tickets.filter((t) => t.status === "open").length,
      in_progress: tickets.filter((t) => t.status === "in_progress").length,
      resolved: tickets.filter((t) => t.status === "resolved").length,
    };
  }, [tickets]);

  // Filtered Guides
  const filteredGuides = useMemo(() => {
    let list = DEFAULT_GUIDES;
    if (guideCategoryFilter !== "ALL") {
      list = list.filter((g) => g.category === guideCategoryFilter);
    }
    if (guideSearchQuery.trim()) {
      const q = guideSearchQuery.toLowerCase().trim();
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.summary.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [guideCategoryFilter, guideSearchQuery]);

  // Filtered FAQs
  const filteredFaqs = useMemo(() => {
    if (!faqSearchQuery.trim()) return DEFAULT_FAQS;
    const q = faqSearchQuery.toLowerCase().trim();
    return DEFAULT_FAQS.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [faqSearchQuery]);

  // Filtered Tickets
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

  // Create Ticket Submission
  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketForm.subject.trim()) {
      alert("Please enter a ticket subject.");
      return;
    }
    if (!newTicketForm.description.trim()) {
      alert("Please describe the issue or question.");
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
      assignedTo: "Veyro Merchant Concierge",
      description: newTicketForm.description.trim(),
      relatedOrderId: newTicketForm.relatedOrderId.trim() || undefined,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: "merchant",
          senderName: "Store Operator",
          timestamp: "Just now",
          content: newTicketForm.description.trim(),
        },
      ],
    };

    persistTickets([newTicket, ...tickets]);
    setIsCreateDrawerOpen(false);
    setNewTicketForm({
      subject: "",
      category: "orders_shipping",
      priority: "normal",
      description: "",
      relatedOrderId: "",
    });
    setActiveTab("tickets");
  };

  // Reply to ticket
  const handleSendReply = (ticketId: string) => {
    if (!replyMessage.trim()) return;

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        const newMsg: SupportTicketMessage = {
          id: `msg-${Date.now()}`,
          sender: "merchant",
          senderName: "Store Operator",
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

  // Toggle FAQ accordion item
  const toggleFaq = (id: string) => {
    setExpandedFaqs((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pt-3 sm:pt-6 pb-16 px-1 sm:px-2">
      {/* ── 1. HEADER ──────────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Merchant Support &amp; Knowledge Base"
        title="Help &amp; Support Center"
        subtitle="Step-by-step store guides, operator FAQs, and priority concierge escalation for Veyro store operators."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab("faqs")}
              className="gap-1.5 font-medium cursor-pointer"
            >
              <HelpCircle size={14} />
              <span>Browse FAQs</span>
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

      {/* ── 2. HIGH-VALUE AUTHENTIC METRIC STATCARDS ───────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Storefront &amp; Checkout"
          value="100% Operational"
          hint="Catalog, cart &amp; payments active"
          icon={CheckCircle2}
        />
        <StatCard
          label="Support Response Time"
          value="~12 Mins"
          hint="Priority SLA: Mon–Sat 9am–8pm"
          icon={Clock}
        />
        <StatCard
          label="Operator Guides &amp; FAQs"
          value="11 Resources"
          hint="Bundles, sections, orders &amp; returns"
          icon={BookOpen}
        />
        <StatCard
          label="Active Support Tickets"
          value={`${ticketCounts.open + ticketCounts.in_progress} Active`}
          hint={`${ticketCounts.open} open, ${ticketCounts.in_progress} in progress`}
          icon={MessageSquare}
        />
      </div>

      {/* ── 3. SCROLLBAR-FREE ANIMATED NAVIGATION TABS ───────────────────────── */}
      <div className="border-b border-[var(--admin-border)] pb-1">
        <div
          role="tablist"
          aria-label="Help &amp; Support Navigation"
          className="flex items-center gap-4 sm:gap-6 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5"
        >
          {[
            {
              id: "guides" as ActiveTab,
              label: "Store Guides & SOPs",
              count: DEFAULT_GUIDES.length,
              icon: BookOpen,
            },
            {
              id: "faqs" as ActiveTab,
              label: "Frequently Asked Questions",
              count: DEFAULT_FAQS.length,
              icon: HelpCircle,
            },
            {
              id: "tickets" as ActiveTab,
              label: "Support Tickets",
              count: ticketCounts.open + ticketCounts.in_progress,
              icon: MessageSquare,
            },
            {
              id: "contact" as ActiveTab,
              label: "Direct Concierge & Contacts",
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
                <Icon
                  size={15}
                  className={isActive ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"}
                />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "tabular-nums text-[11px] rounded-full px-2 py-0.5 font-mono transition-colors",
                      isActive
                        ? "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] font-bold border border-[var(--admin-border-strong)]"
                        : "bg-[var(--admin-surface-2)]/60 text-[var(--admin-text-muted)]"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="activeHelpTabIndicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--admin-primary)] rounded-full"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 450, damping: 35 }
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. TAB CONTENTS WITH SMOOTH TRANSITION ─────────────────────────── */}
      <AnimatePresence mode="wait">
        {/* TAB 1: STORE GUIDES & SOPS */}
        {activeTab === "guides" && (
          <motion.div
            key="tab-guides"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
                {[
                  { value: "ALL", label: "All Guides" },
                  { value: "Discounts & Bundles", label: "Discounts & Bundles" },
                  { value: "Storefront & Sections", label: "Storefront & Sections" },
                  { value: "Orders & Shipping", label: "Orders & Shipping" },
                  { value: "Payments & Refunds", label: "Payments & Refunds" },
                  { value: "Inventory & Stock", label: "Inventory & Stock" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setGuideCategoryFilter(item.value)}
                    className={cn(
                      "rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      guideCategoryFilter === item.value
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
                  placeholder="Search store guides..."
                  value={guideSearchQuery}
                  onChange={(e) => setGuideSearchQuery(e.target.value)}
                  className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
                />
              </div>
            </div>

            {/* Guides Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGuides.map((guide) => (
                <div
                  key={guide.id}
                  onClick={() => setSelectedGuide(guide)}
                  className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)] transition-all cursor-pointer shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[var(--admin-primary)] px-2 py-0.5 rounded-[5px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)]">
                        {guide.code}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--admin-text-muted)]">
                        {guide.readTime}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-[var(--admin-text-primary)] leading-snug">
                      {guide.title}
                    </h4>

                    <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2 leading-relaxed">
                      {guide.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-primary)] font-medium">
                    <span className="text-[11px] text-[var(--admin-text-muted)]">{guide.category}</span>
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

        {/* TAB 2: FREQUENTLY ASKED QUESTIONS */}
        {activeTab === "faqs" && (
          <motion.div
            key="tab-faqs"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 max-w-4xl"
          >
            {/* Search Input */}
            <div className="relative w-full max-w-md">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
              />
              <Input
                placeholder="Search FAQs by question or keyword..."
                value={faqSearchQuery}
                onChange={(e) => setFaqSearchQuery(e.target.value)}
                className="pl-8 text-xs h-8.5 bg-[var(--admin-surface)]"
              />
            </div>

            {/* Accordion List */}
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isExpanded = Boolean(expandedFaqs[faq.id]);
                return (
                  <div
                    key={faq.id}
                    className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] overflow-hidden transition-all shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--admin-surface-hover)] transition-colors select-none"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-medium text-[var(--admin-primary)] block">
                          {faq.category}
                        </span>
                        <h4 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                          {faq.question}
                        </h4>
                      </div>
                      <ChevronDown
                        size={16}
                        className={cn(
                          "text-[var(--admin-text-muted)] shrink-0 transition-transform duration-200",
                          isExpanded && "rotate-180 text-[var(--admin-primary)]"
                        )}
                      />
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-1 text-xs text-[var(--admin-text-muted)] leading-relaxed border-t border-[var(--admin-border)]/60 bg-[var(--admin-surface-2)]/30 space-y-3">
                        <p>{faq.answer}</p>
                        {faq.relatedLink && (
                          <div className="pt-1">
                            <a
                              href={faq.relatedLink.href}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
                            >
                              <span>{faq.relatedLink.label}</span>
                              <ArrowRight size={12} />
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* TAB 3: SUPPORT TICKETS & INQUIRIES */}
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
            <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs min-h-[380px] flex flex-col justify-between">
              <div>
                <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      Merchant Support Tickets &amp; Inquiries
                    </h3>
                    <span className="text-xs text-[var(--admin-text-muted)]">
                      (Veyro Priority Desk)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                    Average response: ~12 mins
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
                        <TD colSpan={7} className="py-16 text-center text-sm text-[var(--admin-text-muted)]">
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
                                <span>Assigned: {tkt.assignedTo}</span>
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
                            {tkt.priority === "urgent" && <Badge variant="danger">Urgent</Badge>}
                            {tkt.priority === "high" && <Badge variant="warning">High</Badge>}
                            {tkt.priority === "normal" && <Badge variant="info">Normal</Badge>}
                            {tkt.priority === "low" && <Badge variant="neutral">Low</Badge>}
                          </TD>

                          {/* 5. Status */}
                          <TD className="align-middle text-center">
                            {tkt.status === "open" && <Badge variant="info">Open</Badge>}
                            {tkt.status === "in_progress" && <Badge variant="warning">In Progress</Badge>}
                            {tkt.status === "resolved" && <Badge variant="success">Resolved</Badge>}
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
              </div>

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

        {/* TAB 4: DIRECT CONCIERGE & CONTACTS */}
        {activeTab === "contact" && (
          <motion.div
            key="tab-contact"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {/* Left: Direct Support Channels */}
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Direct Merchant Support Desk
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Live assistance for orders, integrations, and storefront troubleshooting
                  </p>
                </div>
                <Badge variant="success">Online Now</Badge>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-[var(--admin-text-primary)] block">
                      Merchant Support Email
                    </span>
                    <span className="text-[var(--admin-text-muted)] font-mono">
                      support@veyro.com
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy("support@veyro.com", "support-email")}
                    className="text-xs cursor-pointer gap-1"
                  >
                    {copiedKey === "support-email" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                    <span>{copiedKey === "support-email" ? "Copied" : "Copy Email"}</span>
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-[var(--admin-text-primary)] block">
                      WhatsApp Priority Merchant Desk
                    </span>
                    <span className="text-[var(--admin-text-muted)]">
                      Instant chat for flash launches and fulfillment escalations
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy("+919840122910", "support-phone")}
                    className="text-xs cursor-pointer gap-1"
                  >
                    {copiedKey === "support-phone" ? <Check size={12} className="text-[var(--admin-success)]" /> : <Copy size={12} />}
                    <span>{copiedKey === "support-phone" ? "Copied" : "+91 98401 22910"}</span>
                  </Button>
                </div>

                <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/30 text-xs text-[var(--admin-text-muted)] space-y-1.5">
                  <span className="font-semibold text-[var(--admin-text-primary)] block">
                    Operating Hours &amp; Response SLAs:
                  </span>
                  <p className="leading-relaxed">
                    • <strong>Standard Inquiries:</strong> Monday through Saturday, 9:00 AM – 8:00 PM IST (guaranteed response &lt; 15 mins).
                  </p>
                  <p className="leading-relaxed">
                    • <strong>Critical Checkout Issues:</strong> 24/7 automated monitoring with immediate engineer on-call bridge.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Platform Health Summary */}
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Store Platform Health &amp; Services
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Live operational status of your store&apos;s customer-facing services
                  </p>
                </div>
                <Badge variant="success">100% Healthy</Badge>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  { name: "Storefront & Catalog Browsing", provider: "Global Edge Network", uptime: "100.0%" },
                  { name: "Cart & Realtime Inventory", provider: "In-Memory Session Store", uptime: "99.99%" },
                  { name: "Checkout & Payment Gateway", provider: "Razorpay / UPI Rails", uptime: "99.98%" },
                  { name: "Courier Tracking & Waybills", provider: "Shiprocket / Delhivery Air", uptime: "99.94%" },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40"
                  >
                    <div>
                      <span className="font-medium text-[var(--admin-text-primary)] block">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-[var(--admin-text-muted)]">
                        {item.provider}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-[var(--admin-success)]">
                        {item.uptime}
                      </span>
                      <span className="h-2 w-2 rounded-full bg-[var(--admin-success)]" />
                    </div>
                  </div>
                ))}

                <div className="pt-2 flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                  <span>Store Environment: Production</span>
                  <span className="font-mono text-[11px]">Veyro Core v2.4</span>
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
          title="Open Support Ticket"
          description="Send an inquiry or issue report directly to the Veyro merchant support team."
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
                Submit Support Ticket
              </Button>
            </div>
          }
        >
          <form onSubmit={handleCreateTicket} className="space-y-5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Ticket Subject *
              </label>
              <Input
                required
                placeholder="e.g. Courier dispatch stalled on order ORD-9921"
                value={newTicketForm.subject}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, subject: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Store Topic Category *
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
                  <option value="orders_shipping">Orders, Shipping &amp; Pickups</option>
                  <option value="payments_refunds">Payments, Refunds &amp; Invoices</option>
                  <option value="discounts_bundles">Discounts &amp; Bundle Pricing</option>
                  <option value="storefront_sections">Storefront &amp; Custom Sections</option>
                  <option value="inventory_products">Products &amp; Stock Inventory</option>
                  <option value="admin_account">Admin Settings &amp; Access</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Priority Urgency *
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
                  <option value="urgent">Urgent (Checkout or payments blocked)</option>
                  <option value="high">High (Order or dispatch delayed)</option>
                  <option value="normal">Normal (Standard inquiry or guidance)</option>
                  <option value="low">Low (Feature feedback or question)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Associated Order or Reference Number (Optional)
              </label>
              <Input
                placeholder="e.g. ORD-9842 or BNDL-3TEES"
                value={newTicketForm.relatedOrderId}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, relatedOrderId: e.target.value }))
                }
                className="font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Description of the Issue *
              </label>
              <textarea
                required
                rows={4}
                placeholder="Describe what happened, relevant order numbers, or questions you have..."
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

      {/* ── 6. INSPECT TICKET CONVERSATION DRAWER ───────────────────────────── */}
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
                <Badge variant={selectedTicket.status === "resolved" ? "success" : "warning"}>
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
                Conversation History
              </span>

              <div className="space-y-3 max-h-[350px] overflow-y-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pr-1">
                {selectedTicket.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "p-3.5 rounded-lg border text-xs space-y-1.5",
                      msg.sender === "support"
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
                  Add Follow-Up Note
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a follow-up reply for support..."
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

      {/* ── 7. VIEW STORE GUIDE DETAIL DRAWER ──────────────────────────────── */}
      {selectedGuide && (
        <Drawer
          open={Boolean(selectedGuide)}
          onClose={() => setSelectedGuide(null)}
          size="lg"
          title={`${selectedGuide.code}: ${selectedGuide.title}`}
          description={`Store Operational Guide • Category: ${selectedGuide.category}`}
          footer={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedGuide(null)}
              className="cursor-pointer"
            >
              Done Reading
            </Button>
          }
        >
          <div className="space-y-5 text-xs text-[var(--admin-text-primary)]">
            <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 leading-relaxed text-[var(--admin-text-muted)]">
              {selectedGuide.summary}
            </div>

            {selectedGuide.prerequisites.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-primary)] block">
                  Prerequisites
                </span>
                <div className="space-y-1.5">
                  {selectedGuide.prerequisites.map((req, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 p-2.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--admin-primary)] shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{req}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-primary)] block">
                Step-by-Step Checklist
              </span>
              <div className="space-y-2">
                {selectedGuide.checklist.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]"
                  >
                    <CheckCircle2 size={15} className="text-[var(--admin-primary)] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] space-y-1">
              <span className="font-semibold block text-[var(--admin-primary)]">Pro Operator Tip:</span>
              <p className="leading-relaxed text-[11px] text-[var(--admin-text-muted)]">{selectedGuide.proTip}</p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
