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
  Tag,
  SlidersHorizontal,
  FileText,
  ThumbsUp,
  ThumbsDown,
  ArrowUpRight,
  CheckSquare,
  Square,
  AlertCircle,
  Headphones,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  PageHeader,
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
import { EASE_EXPO } from "@/components/admin/motion/motion-tokens";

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
  deepLink?: {
    label: string;
    href: string;
  };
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
    deepLink: {
      label: "Open Bundle Rules",
      href: "/admin/discounts/bundles",
    },
  },
  {
    id: "gd-sections",
    code: "GUIDE-02",
    title: "Configuring Custom Homepage Sections & Filter Groups",
    category: "Storefront & Sections",
    readTime: "4 min read",
    summary:
      "How to use the multi-topic filter manager to create custom collection categories with interactive filter sub-options for customers.",
    prerequisites: [
      "Prepare your main category topics (e.g. Fit Silhouette, Price Range, or Color Palette).",
      "Ensure products have matching tags or categories in the catalog.",
    ],
    checklist: [
      "Navigate to Admin > Custom Sections and click '+ Create New Section'.",
      "Fill in Section Title (e.g. 'Oversized Streetwear Edit') and URL slug (e.g. 'oversized-edit').",
      "In the Filter Manager, use 1-click Starter Templates or add custom topics.",
      "Add sub-option choices (e.g. 'Boxy Drop', 'Relaxed Cut', 'Heavyweight 280gsm').",
      "Inspect the live stacked storefront preview on the right side of the screen.",
      "Click 'Save All Filters' to immediately deploy the filterable collection page to the storefront.",
    ],
    proTip:
      "Use our 1-click Starter Presets (Fit Silhouette, Color Palette, Price Range) to instantly populate consistent sub-options across your store.",
    deepLink: {
      label: "Open Custom Sections",
      href: "/admin/custom-sections",
    },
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
      "Open Admin > Orders to review incoming customer orders and return requests.",
      "Click 'Inspect Return' on any open request to check customer reason and photos.",
      "Verify the item's delivery date and eligibility criteria.",
      "Click 'Approve Return' to generate an automated reverse pickup request with Delhivery / Shiprocket.",
      "When the physical item reaches the warehouse, perform QC inspection and mark as 'Quality Verified'.",
      "Trigger refund to customer's original payment method via the Returns ledger.",
    ],
    proTip:
      "Always verify customer-uploaded photos before approving reverse logistics to prevent invalid claims on worn or washed apparel.",
    deepLink: {
      label: "Open Orders Desk",
      href: "/admin/orders",
    },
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
    deepLink: {
      label: "Open Products Catalog",
      href: "/admin/products",
    },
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
    deepLink: {
      label: "Open Sales & Settlement",
      href: "/admin/analytics/sales",
    },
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
    deepLink: {
      label: "View Order Tax Invoices",
      href: "/admin/orders",
    },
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
      "Yes! Navigate to Admin > Custom Sections, click 'Edit' on any section, and use the unified Filter Manager. You can add new filter topics, edit choices, reorder options, or remove items in one place. Changes update immediately on your storefront collection page without restarting or rebuilding the app.",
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

const GUIDE_CATEGORY_ICONS: Record<string, React.ElementType> = {
  "Discounts & Bundles": Tag,
  "Storefront & Sections": SlidersHorizontal,
  "Orders & Shipping": Package,
  "Inventory & Stock": Layers,
  "Payments & Refunds": CreditCard,
};

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────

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
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  // FAQs state
  const [faqCategoryFilter, setFaqCategoryFilter] = useState<string>("ALL");
  const [faqSearchQuery, setFaqSearchQuery] = useState("");
  const [expandedFaqs, setExpandedFaqs] = useState<Record<string, boolean>>({
    "faq-1": true,
  });
  const [faqFeedback, setFaqFeedback] = useState<Record<string, "yes" | "no">>({});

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

  // Reply Message State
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
    let list = DEFAULT_FAQS;
    if (faqCategoryFilter !== "ALL") {
      list = list.filter((f) => f.category === faqCategoryFilter);
    }
    if (faqSearchQuery.trim()) {
      const q = faqSearchQuery.toLowerCase().trim();
      list = list.filter(
        (f) =>
          f.question.toLowerCase().includes(q) ||
          f.answer.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [faqCategoryFilter, faqSearchQuery]);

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

  // Step toggle in guide
  const toggleStep = (guideId: string, idx: number) => {
    const k = `${guideId}-${idx}`;
    setCheckedSteps((prev) => ({ ...prev, [k]: !prev[k] }));
  };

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

  const completedStepsCount = useMemo(() => {
    if (!selectedGuide) return 0;
    return selectedGuide.checklist.filter((_, idx) => checkedSteps[`${selectedGuide.id}-${idx}`]).length;
  }, [selectedGuide, checkedSteps]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pt-3 sm:pt-5 pb-20 px-2 sm:px-4">
      {/* ── 1. HEADER & TOP CONCIERGE BANNER ───────────────────────────────── */}
      <div className="space-y-4">
        <PageHeader
          eyebrow="Merchant Operations Hub"
          title="Help &amp; Support Center"
          subtitle="Interactive operating checklists, architectural playbooks, and priority concierge escalation for Veyro merchants."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveTab("faqs")}
                className="gap-1.5 font-medium cursor-pointer"
              >
                <HelpCircle size={14} />
                <span>Search FAQs</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateDrawerOpen(true)}
                className="gap-1.5 font-medium cursor-pointer shadow-sm"
              >
                <Plus size={14} />
                <span>Open Priority Ticket</span>
              </Button>
            </div>
          }
        />

        {/* Dynamic Command Strip (High-craft system status & SLA highlight) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Health Signal */}
          <div className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping absolute" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 relative" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--admin-text-primary)]">Storefront Services Live</p>
                <p className="text-[11px] text-[var(--admin-text-muted)]">Cart, checkout, and webhook rails 100%</p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-[6px]">
              99.98%
            </span>
          </div>

          {/* Response SLA */}
          <div className="rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[var(--admin-primary)]/10 border border-[var(--admin-primary)]/20 text-[var(--admin-primary)]">
                <Clock size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--admin-text-primary)]">Concierge SLA</p>
                <p className="text-[11px] text-[var(--admin-text-muted)]">Average first response: ~12 mins</p>
              </div>
            </div>
            <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">
              Mon–Sat 9am–8pm
            </span>
          </div>

          {/* Active Desk Activity */}
          <div
            onClick={() => setActiveTab("tickets")}
            className="rounded-[12px] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-3.5 flex items-center justify-between cursor-pointer transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600">
                <MessageSquare size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors">
                  {ticketCounts.open + ticketCounts.in_progress} Active Inquiries
                </p>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {ticketCounts.open} open &bull; {ticketCounts.in_progress} in progress
                </p>
              </div>
            </div>
            <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      {/* ── 2. SEGMENTED FLOATING PILL TAB BAR ──────────────────────────────── */}
      <div className="bg-[var(--admin-surface)] p-1.5 rounded-[14px] border border-[var(--admin-border)] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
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
            label: "Direct Concierge & Health",
            icon: Headphones,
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
                "relative px-4 py-2.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap select-none flex items-center gap-2",
                isActive
                  ? "text-[var(--admin-text-primary)]"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeHelpTabPill"
                  className="absolute inset-0 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[10px] shadow-xs"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 450, damping: 35 }
                  }
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon
                  size={15}
                  className={isActive ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"}
                />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "tabular-nums text-[10px] rounded-full px-2 py-0.5 font-mono transition-colors",
                      isActive
                        ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-bold border border-[var(--admin-border-strong)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── 3. TAB CONTENT WITH ULTRA-SMOOTH MOTION TRANSITION ──────────────── */}
      <AnimatePresence mode="wait">
        {/* ─── TAB 1: STORE GUIDES & OPERATIONAL SOPS ───────────────────────── */}
        {activeTab === "guides" && (
          <motion.div
            key="tab-guides"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(2px)" }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_EXPO }}
            className="space-y-6"
          >
            {/* Spotlight Hero Playbook */}
            <div className="relative overflow-hidden rounded-[16px] border border-[var(--admin-border-strong)] bg-gradient-to-br from-[var(--admin-surface)] via-[var(--admin-surface)] to-[var(--admin-surface-2)] p-6 sm:p-7 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--admin-primary)] bg-[var(--admin-primary)]/10 border border-[var(--admin-primary)]/20 px-2 py-0.5 rounded-[6px]">
                      <Sparkles size={12} />
                      Featured Master Playbook
                    </span>
                    <span className="text-xs text-[var(--admin-text-muted)]">3 min read &bull; Margin Floor: 45%</span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-heading font-bold text-[var(--admin-text-primary)]">
                    Cart Auto-Apply Bundle Strategy: Deploy Volume Combos Without Friction
                  </h3>

                  <p className="text-xs sm:text-sm text-[var(--admin-text-muted)] leading-relaxed">
                    Learn how top Veyro apparel brands configure automated 3-for-₹1,199 combo triggers in the cart drawer. Boost Average Order Value (AOV) by 32% while protecting factory gross margins.
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    <span className="bg-[var(--admin-surface-2)] border border-[var(--admin-border)] px-2.5 py-1 rounded-[6px] text-[var(--admin-text-muted)]">
                      Scope: Clothing (T-Shirts)
                    </span>
                    <span className="bg-[var(--admin-surface-2)] border border-[var(--admin-border)] px-2.5 py-1 rounded-[6px] text-[var(--admin-text-muted)]">
                      Trigger: Minimum 3 items
                    </span>
                    <span className="bg-[var(--admin-surface-2)] border border-[var(--admin-border)] px-2.5 py-1 rounded-[6px] text-[var(--admin-text-muted)]">
                      Zero promo codes required
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setSelectedGuide(DEFAULT_GUIDES[0])}
                    className="gap-2 font-semibold cursor-pointer shadow-sm"
                  >
                    <span>Launch Step-by-Step SOP</span>
                    <ArrowRight size={14} />
                  </Button>
                  <a
                    href="/admin/discounts/bundles"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border-strong)] rounded-[8px] transition-colors"
                  >
                    <span>Open Bundle Rules</span>
                    <ArrowUpRight size={13} className="text-[var(--admin-text-muted)]" />
                  </a>
                </div>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {[
                  { value: "ALL", label: "All Guides" },
                  { value: "Discounts & Bundles", label: "Discounts & Pricing" },
                  { value: "Storefront & Sections", label: "Storefront Curation" },
                  { value: "Orders & Shipping", label: "Logistics & Returns" },
                  { value: "Payments & Refunds", label: "Payments & Tax" },
                  { value: "Inventory & Stock", label: "Stock Control" },
                ].map((item) => {
                  const isSelected = guideCategoryFilter === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setGuideCategoryFilter(item.value)}
                      className={cn(
                        "relative rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                        isSelected
                          ? "text-[var(--admin-text-primary)] font-semibold"
                          : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                      )}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="guideFilterPill"
                          className="absolute inset-0 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[8px]"
                          transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 450, damping: 35 }}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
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
                  className="pl-8 text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
                />
              </div>
            </div>

            {/* High-Craft Interactive Guides Directory */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGuides.map((guide) => {
                const CategoryIcon = GUIDE_CATEGORY_ICONS[guide.category] || BookOpen;
                return (
                  <div
                    key={guide.id}
                    onClick={() => setSelectedGuide(guide)}
                    className="group rounded-[14px] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-5 transition-all cursor-pointer shadow-xs hover:shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-[var(--admin-primary)]">
                            <CategoryIcon size={16} />
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-[var(--admin-text-primary)] block">
                              {guide.category}
                            </span>
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {guide.readTime} &bull; {guide.checklist.length} execution steps
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-semibold text-[var(--admin-text-muted)] group-hover:text-[var(--admin-primary)] transition-colors">
                          {guide.code}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-[var(--admin-text-primary)] leading-snug group-hover:text-[var(--admin-primary)] transition-colors">
                        {guide.title}
                      </h4>

                      <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2 leading-relaxed">
                        {guide.summary}
                      </p>

                      {/* Prerequisite Tags */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {guide.prerequisites.slice(0, 2).map((req, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] px-2 py-0.5 rounded-[5px] truncate max-w-[260px]"
                          >
                            {req}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[var(--admin-text-muted)] font-medium">
                        Click to view checklist &amp; SOP
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--admin-primary)] group-hover:translate-x-0.5 transition-transform">
                        <span>Open Guide</span>
                        <ChevronRight size={13} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ─── TAB 2: FREQUENTLY ASKED QUESTIONS ────────────────────────────── */}
        {activeTab === "faqs" && (
          <motion.div
            key="tab-faqs"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(2px)" }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_EXPO }}
            className="space-y-6 max-w-4xl"
          >
            {/* Filter Pills & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {[
                  { value: "ALL", label: "All Questions" },
                  { value: "Promotions & Bundles", label: "Bundles & Promos" },
                  { value: "Custom Sections", label: "Custom Sections" },
                  { value: "Orders & Pickups", label: "Orders & Shipping" },
                  { value: "Refunds & Gateway", label: "Refunds & Payments" },
                  { value: "Catalog & Stock", label: "Catalog & Inventory" },
                ].map((cat) => {
                  const isSelected = faqCategoryFilter === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setFaqCategoryFilter(cat.value)}
                      className={cn(
                        "relative rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                        isSelected
                          ? "text-[var(--admin-text-primary)] font-semibold"
                          : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                      )}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="faqFilterPill"
                          className="absolute inset-0 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[8px]"
                          transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 450, damping: 35 }}
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)]"
                />
                <Input
                  placeholder="Search FAQ answers..."
                  value={faqSearchQuery}
                  onChange={(e) => setFaqSearchQuery(e.target.value)}
                  className="pl-8 text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
                />
              </div>
            </div>

            {/* Accordion Questions */}
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isExpanded = Boolean(expandedFaqs[faq.id]);
                const feedback = faqFeedback[faq.id];

                return (
                  <div
                    key={faq.id}
                    className="rounded-[14px] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] bg-[var(--admin-surface)] overflow-hidden transition-colors shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--admin-surface-hover)] transition-colors select-none"
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--admin-primary)]">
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

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: EASE_EXPO }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-2 text-xs text-[var(--admin-text-muted)] leading-relaxed border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/30 space-y-3.5">
                            <p>{faq.answer}</p>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--admin-border)]">
                              {faq.relatedLink ? (
                                <a
                                  href={faq.relatedLink.href}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
                                >
                                  <span>{faq.relatedLink.label}</span>
                                  <ArrowRight size={13} />
                                </a>
                              ) : <span />}

                              {/* Interactive Helpful Feedback */}
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-[var(--admin-text-muted)]">Was this helpful?</span>
                                {feedback ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--admin-success)]">
                                    <Check size={12} />
                                    <span>Thank you!</span>
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setFaqFeedback((prev) => ({ ...prev, [faq.id]: "yes" }))}
                                      className="p-1 rounded hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                                      aria-label="Mark FAQ as helpful"
                                    >
                                      <ThumbsUp size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setFaqFeedback((prev) => ({ ...prev, [faq.id]: "no" }))}
                                      className="p-1 rounded hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                                      aria-label="Mark FAQ as unhelpful"
                                    >
                                      <ThumbsDown size={13} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ─── TAB 3: SUPPORT TICKETS & ESCALATION DESK ─────────────────────── */}
        {activeTab === "tickets" && (
          <motion.div
            key="tab-tickets"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(2px)" }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_EXPO }}
            className="space-y-4"
          >
            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {[
                  { value: "ALL", label: `All Tickets (${tickets.length})` },
                  { value: "open", label: `Open (${ticketCounts.open})` },
                  { value: "in_progress", label: `In Progress (${ticketCounts.in_progress})` },
                  { value: "resolved", label: `Resolved (${ticketCounts.resolved})` },
                ].map((item) => {
                  const isSelected = ticketStatusFilter === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setTicketStatusFilter(item.value)}
                      className={cn(
                        "relative rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                        isSelected
                          ? "text-[var(--admin-text-primary)] font-semibold"
                          : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                      )}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="ticketFilterPill"
                          className="absolute inset-0 bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[8px]"
                          transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 450, damping: 35 }}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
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
                  className="pl-8 text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
                />
              </div>
            </div>

            {/* High-Craft Animated Tickets Table */}
            <div className="overflow-hidden rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs min-h-[420px] flex flex-col justify-between">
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
                      <TH className="w-[110px] text-center">Priority</TH>
                      <TH className="w-[120px] text-center">Status</TH>
                      <TH className="w-[140px]">Last Update</TH>
                      <TH className="w-[110px] text-right">Actions</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {paginatedTickets.length === 0 ? (
                      <TR>
                        <TD colSpan={7} className="py-20 text-center text-sm text-[var(--admin-text-muted)]">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Info size={24} className="text-[var(--admin-text-faint)]" />
                            <span className="font-semibold text-[var(--admin-text-primary)]">No support tickets found</span>
                            <span className="text-xs">Adjust your search or filter criteria above.</span>
                            {(ticketSearchQuery || ticketStatusFilter !== "ALL") && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setTicketSearchQuery("");
                                  setTicketStatusFilter("ALL");
                                }}
                                className="mt-3 text-xs"
                              >
                                Reset Ticket Filters
                              </Button>
                            )}
                          </div>
                        </TD>
                      </TR>
                    ) : (
                      paginatedTickets.map((tkt, idx) => (
                        <TR
                          key={tkt.id}
                          onClick={() => setSelectedTicket(tkt)}
                          className="hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer group"
                        >
                          {/* 1. Ticket ID */}
                          <TD className="align-middle">
                            <span className="font-mono text-xs font-bold text-[var(--admin-primary)] px-2 py-0.5 rounded-[5px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)]">
                              {tkt.id}
                            </span>
                          </TD>

                          {/* 2. Subject & Order */}
                          <TD className="align-middle">
                            <div className="flex flex-col gap-0.5 py-1">
                              <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug line-clamp-1 group-hover:text-[var(--admin-primary)] transition-colors">
                                {tkt.subject}
                              </span>
                              <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)]">
                                <span>Assigned: {tkt.assignedTo}</span>
                                {tkt.relatedOrderId && (
                                  <>
                                    <span>&bull;</span>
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

                          {/* 4. Priority with Live Dot */}
                          <TD className="align-middle text-center">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full",
                                  tkt.priority === "urgent" && "bg-red-500 animate-pulse",
                                  tkt.priority === "high" && "bg-amber-500",
                                  tkt.priority === "normal" && "bg-sky-500",
                                  tkt.priority === "low" && "bg-slate-400"
                                )}
                              />
                              <span className="capitalize">{tkt.priority}</span>
                            </span>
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
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTicket(tkt);
                              }}
                              className="gap-1 text-xs cursor-pointer group-hover:border-[var(--admin-border-strong)]"
                            >
                              <span>Inspect</span>
                              <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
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
                        const isCurrent = currentPage === pageNum;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            className={cn(
                              "inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-[6px] border text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                              isCurrent
                                ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white"
                                : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                            )}
                            aria-label={`Page ${pageNum}`}
                            aria-current={isCurrent ? "page" : undefined}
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

        {/* ─── TAB 4: DIRECT CONCIERGE & STORE PLATFORM HEALTH ──────────────── */}
        {activeTab === "contact" && (
          <motion.div
            key="tab-contact"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(2px)" }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_EXPO }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {/* Direct Channels Card */}
            <div className="rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text-primary)]">
                    Direct Merchant Support Desk
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Live priority assistance for orders, integrations, and checkout escalations
                  </p>
                </div>
                <Badge variant="success">Desk Online</Badge>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between p-3.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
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

                <div className="flex items-center justify-between p-3.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60">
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

                <div className="p-4 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/30 text-xs text-[var(--admin-text-muted)] space-y-2">
                  <span className="font-semibold text-[var(--admin-text-primary)] block">
                    Operating Hours &amp; Response SLAs:
                  </span>
                  <p className="leading-relaxed">
                    &bull; <strong>Standard Inquiries:</strong> Monday through Saturday, 9:00 AM – 8:00 PM IST (guaranteed response &lt; 15 mins).
                  </p>
                  <p className="leading-relaxed">
                    &bull; <strong>Critical Checkout Issues:</strong> 24/7 automated monitoring with immediate engineer on-call bridge.
                  </p>
                </div>
              </div>
            </div>

            {/* Platform Infrastructure Health */}
            <div className="rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 space-y-5 shadow-xs">
              <div className="pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text-primary)]">
                    Store Platform Health &amp; Services
                  </h3>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Live operational telemetry of your store&apos;s customer-facing services
                  </p>
                </div>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-[6px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  100% Operational
                </span>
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
                    className="flex items-center justify-between p-3.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40"
                  >
                    <div>
                      <span className="font-semibold text-[var(--admin-text-primary)] block">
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

      {/* ── 4. INTERACTIVE GUIDE DETAIL DRAWER WITH LIVE CHECKLISTS ─────────── */}
      {selectedGuide && (
        <Drawer
          open={Boolean(selectedGuide)}
          onClose={() => setSelectedGuide(null)}
          size="lg"
          title={`${selectedGuide.code}: ${selectedGuide.title}`}
          description={`Store Operational Guide • Category: ${selectedGuide.category}`}
          footer={
            <div className="flex items-center justify-between w-full">
              {selectedGuide.deepLink ? (
                <a
                  href={selectedGuide.deepLink.href}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--admin-primary)] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] rounded-[6px] hover:bg-[var(--admin-surface-hover)] transition-colors"
                >
                  <span>{selectedGuide.deepLink.label}</span>
                  <ArrowUpRight size={13} />
                </a>
              ) : <span />}

              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedGuide(null)}
                className="cursor-pointer"
              >
                Done Reading
              </Button>
            </div>
          }
        >
          <div className="space-y-6 text-xs text-[var(--admin-text-primary)]">
            <div className="p-4 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 leading-relaxed text-[var(--admin-text-muted)]">
              {selectedGuide.summary}
            </div>

            {/* Checklist Progress Bar */}
            <div className="p-4 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[var(--admin-text-primary)]">
                  Interactive SOP Progress
                </span>
                <span className="font-mono font-semibold text-[var(--admin-primary)]">
                  {completedStepsCount} of {selectedGuide.checklist.length} completed
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--admin-surface-2)] border border-[var(--admin-border)] overflow-hidden">
                <div
                  className="h-full bg-[var(--admin-primary)] transition-all duration-300 rounded-full"
                  style={{
                    width: `${(completedStepsCount / selectedGuide.checklist.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {selectedGuide.prerequisites.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-primary)] block">
                  Prerequisites
                </span>
                <div className="space-y-1.5">
                  {selectedGuide.prerequisites.map((req, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 p-2.5 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--admin-primary)] shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{req}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step-by-Step Interactive Checklist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text-primary)]">
                  Step-by-Step Checklist (Click to mark done)
                </span>
              </div>
              <div className="space-y-2">
                {selectedGuide.checklist.map((step, idx) => {
                  const isChecked = Boolean(checkedSteps[`${selectedGuide.id}-${idx}`]);
                  return (
                    <div
                      key={idx}
                      onClick={() => toggleStep(selectedGuide.id, idx)}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-[10px] border transition-colors cursor-pointer select-none",
                        isChecked
                          ? "bg-emerald-500/5 border-emerald-500/30 text-[var(--admin-text-muted)] line-through"
                          : "bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] text-[var(--admin-text-primary)]"
                      )}
                    >
                      <button
                        type="button"
                        className={cn(
                          "mt-0.5 shrink-0 transition-colors",
                          isChecked ? "text-emerald-500" : "text-[var(--admin-text-muted)]"
                        )}
                        aria-label={isChecked ? "Mark incomplete" : "Mark complete"}
                      >
                        {isChecked ? <CheckSquare size={16} /> : <Square size={16} />}
                      </button>
                      <span className="leading-relaxed text-xs">{step}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] space-y-1.5">
              <span className="font-semibold block text-[var(--admin-primary)]">Pro Operator Tip:</span>
              <p className="leading-relaxed text-xs text-[var(--admin-text-muted)]">{selectedGuide.proTip}</p>
            </div>
          </div>
        </Drawer>
      )}

      {/* ── 5. SUPPORT TICKET INSPECTION DRAWER ──────────────────────────────── */}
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
            <div className="p-3.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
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

              <div className="space-y-3 max-h-[350px] overflow-y-auto scrollbar-none pr-1">
                {selectedTicket.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "p-3.5 rounded-[10px] border text-xs space-y-1.5",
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
                    className="text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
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
                    className="shrink-0 gap-1 text-xs cursor-pointer shadow-sm"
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

      {/* ── 6. OPEN NEW SUPPORT TICKET DRAWER ───────────────────────────────── */}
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
                className="cursor-pointer shadow-sm"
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
                className="text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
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
                  className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="orders_shipping">Orders &amp; Logistics</option>
                  <option value="discounts_bundles">Discounts &amp; Bundle Rules</option>
                  <option value="storefront_sections">Custom Homepage Sections</option>
                  <option value="payments_refunds">Payments &amp; Refunds</option>
                  <option value="inventory_products">Inventory &amp; Products</option>
                  <option value="admin_account">Admin &amp; Account</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                  Priority Level *
                </label>
                <select
                  value={newTicketForm.priority}
                  onChange={(e) =>
                    setNewTicketForm((prev) => ({
                      ...prev,
                      priority: e.target.value as SupportTicketPriority,
                    }))
                  }
                  className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                >
                  <option value="normal">Normal (Routine Inquiry)</option>
                  <option value="high">High (Impacting Orders)</option>
                  <option value="urgent">Urgent (Checkout Disrupted)</option>
                  <option value="low">Low (General Feedback)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                Related Order ID (Optional)
              </label>
              <Input
                placeholder="e.g. ORD-9821"
                value={newTicketForm.relatedOrderId}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, relatedOrderId: e.target.value }))
                }
                className="text-xs h-9 bg-[var(--admin-surface)] rounded-[8px] font-mono"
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
                className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] font-sans resize-none"
              />
            </div>
          </form>
        </Drawer>
      )}
    </div>
  );
}
