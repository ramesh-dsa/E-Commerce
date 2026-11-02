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
  Code2,
  Terminal,
  GitBranch,
  Wrench,
  Laptop,
  Bug,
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

export type TicketTargetTeam = "developer" | "operations";

export type DeveloperTaskType =
  | "storefront_customization"
  | "cart_checkout_logic"
  | "custom_section_component"
  | "api_webhook_integration"
  | "bug_glitch_fix"
  | "speed_performance";

export type DeveloperEnvironment = "production" | "staging_sandbox";

export const DEV_TASK_TYPE_LABELS: Record<DeveloperTaskType, string> = {
  storefront_customization: "Storefront UI & CSS Modification",
  cart_checkout_logic: "Cart Drawer & Checkout Flow Logic",
  custom_section_component: "Custom Section / Layout Component",
  api_webhook_integration: "API, Webhook & ERP Integration",
  bug_glitch_fix: "Bug Report & Technical Glitch Fix",
  speed_performance: "Store Speed & Asset Optimization",
};

export const DEV_SCOPE_OPTIONS = [
  "Storefront Homepage (/)",
  "Product Detail Page (/product/[slug])",
  "Cart Drawer & Mini-Cart",
  "Checkout & Payment Step",
  "Custom Homepage Section (/section/[slug])",
  "Header Navigation & Announcement Bar",
  "API & Webhook Rails (/api/webhooks/*)",
  "Admin Dashboard & Operations Portal",
];

export type SupportTicketCategory =
  | "storefront_sections"
  | "discounts_bundles"
  | "orders_shipping"
  | "payments_refunds"
  | "inventory_products"
  | "admin_account";

export interface SupportTicketMessage {
  id: string;
  sender: "merchant" | "support" | "developer";
  senderName: string;
  timestamp: string;
  content: string;
}

export interface SupportTicket {
  id: string;
  targetTeam: TicketTargetTeam;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  createdAt: string;
  lastUpdated: string;
  assignedTo: string;
  description: string;
  relatedOrderId?: string;
  // Developer-specific modification fields
  devTaskType?: DeveloperTaskType;
  devEnvironment?: DeveloperEnvironment;
  devScope?: string;
  devGitReference?: string;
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
    id: "DEV-1042",
    targetTeam: "developer",
    subject: "Add sticky 'Add to Bag' bar on mobile product detail pages",
    category: "storefront_sections",
    priority: "high",
    status: "in_progress",
    createdAt: "2026-11-02 08:30",
    lastUpdated: "2026-11-02 09:15",
    assignedTo: "Siddharth (Frontend Engineer)",
    devTaskType: "storefront_customization",
    devEnvironment: "staging_sandbox",
    devScope: "Product Detail Page (/product/[slug])",
    devGitReference: "branch: feat/mobile-sticky-cta",
    description:
      "When shoppers scroll past the primary Add to Cart button on mobile devices, display a persistent bottom bar with variant selector and immediate checkout button.",
    messages: [
      {
        id: "msg-101",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-11-02 08:30",
        content:
          "We want a sticky bottom CTA bar on mobile screens when users scroll past the primary Add to Cart button, with size selector pill to reduce bounce rate on long product descriptions.",
      },
      {
        id: "msg-102",
        sender: "developer",
        senderName: "Siddharth (Frontend Dev)",
        timestamp: "2026-11-02 09:15",
        content:
          "PR #88 created with intersection observer logic. Currently deployed on staging sandbox for your review. Size selection synchronizes bidirectionally with the main PDP form.",
      },
    ],
  },
  {
    id: "DEV-1038",
    targetTeam: "developer",
    subject: "Custom tier discount script: Free Express Shipping above ₹2,500",
    category: "discounts_bundles",
    priority: "normal",
    status: "resolved",
    createdAt: "2026-10-31 16:45",
    lastUpdated: "2026-11-01 11:20",
    assignedTo: "Preethi (Core Platform Dev)",
    devTaskType: "cart_checkout_logic",
    devEnvironment: "production",
    devScope: "Cart Drawer & Mini-Cart",
    devGitReference: "commit 4a9f1c (Merged)",
    description:
      "Auto-calculating free shipping progress meter in the slide-out cart drawer showing dynamic delta: 'Add ₹X more for Free Express Delivery'.",
    messages: [
      {
        id: "msg-103",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-10-31 16:45",
        content:
          "Can we have an auto-calculating free shipping progress meter in the slide-out cart drawer showing 'Add ₹X more for Free Express Delivery'?",
      },
      {
        id: "msg-104",
        sender: "developer",
        senderName: "Preethi (Platform Dev)",
        timestamp: "2026-11-01 11:20",
        content:
          "Implemented in cart drawer component with dynamic calculation against ₹2,500 threshold. Tested across desktop and iOS safari, merged and deployed to production storefront.",
      },
    ],
  },
  {
    id: "DEV-1051",
    targetTeam: "developer",
    subject: "Shiprocket order fulfillment webhook payload transformation",
    category: "orders_shipping",
    priority: "urgent",
    status: "open",
    createdAt: "2026-11-02 07:10",
    lastUpdated: "Just now",
    assignedTo: "Veyro Integrations Team",
    devTaskType: "api_webhook_integration",
    devEnvironment: "production",
    devScope: "API & Webhooks (/api/webhooks/shiprocket)",
    devGitReference: "issue #319",
    description:
      "Need custom metadata field 'gstin_number' forwarded in the outbound fulfillment webhook payload so invoices generate automatically with customer GST.",
    messages: [
      {
        id: "msg-105",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-11-02 07:10",
        content:
          "Need custom metadata field 'gstin_number' forwarded in the outbound fulfillment webhook payload so invoices generate with customer GST without manual tax correction.",
      },
    ],
  },
  {
    id: "OPS-8488",
    targetTeam: "operations",
    subject: "Courier pickup routing fallback for Bangalore central deliveries",
    category: "orders_shipping",
    priority: "high",
    status: "open",
    createdAt: "2026-11-01 14:10",
    lastUpdated: "2026-11-01 15:30",
    assignedTo: "Veyro Shipping Desk",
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
    id: "OPS-8492",
    targetTeam: "operations",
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
        id: "msg-3",
        sender: "merchant",
        senderName: "Store Admin",
        timestamp: "2026-11-01 18:24",
        content:
          "Orders #ORD-9842 and #ORD-9844 were marked captured on the storefront but not included in today's morning payout advice.",
      },
      {
        id: "msg-4",
        sender: "support",
        senderName: "Fintech Support",
        timestamp: "2026-11-02 06:40",
        content:
          "Razorpay delayed the settlement advice payload due to RBI interbank window maintenance. The ₹48,000 will be flushed in the upcoming 11:30 AM NEFT cycle.",
      },
    ],
  },
];

const STORAGE_KEY_TICKETS = "veyro_admin_support_tickets_v3";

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
  const [ticketTeamFilter, setTicketTeamFilter] = useState<"ALL" | "developer" | "operations">("ALL");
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

  // New Ticket Form State (Supports Developer Code Change & Operations Desk)
  const [newTicketForm, setNewTicketForm] = useState({
    targetTeam: "developer" as TicketTargetTeam,
    subject: "",
    category: "storefront_sections" as SupportTicketCategory,
    priority: "normal" as SupportTicketPriority,
    description: "",
    relatedOrderId: "",
    devTaskType: "storefront_customization" as DeveloperTaskType,
    devEnvironment: "staging_sandbox" as DeveloperEnvironment,
    devScope: "Storefront Homepage (/)",
    devGitReference: "",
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
          // Normalize legacy entries to include targetTeam
          const normalized = parsed.map((t) => ({
            ...t,
            targetTeam: t.targetTeam || (t.id.startsWith("DEV-") ? "developer" : "operations"),
          }));
          setTickets(normalized);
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
      developer: tickets.filter((t) => t.targetTeam === "developer").length,
      operations: tickets.filter((t) => t.targetTeam === "operations").length,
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
    if (ticketTeamFilter !== "ALL") {
      list = list.filter((t) => t.targetTeam === ticketTeamFilter);
    }
    if (ticketStatusFilter !== "ALL") {
      list = list.filter((t) => t.status === ticketStatusFilter);
    }
    if (ticketSearchQuery.trim()) {
      const q = ticketSearchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q) ||
          (t.devScope && t.devScope.toLowerCase().includes(q)) ||
          (t.relatedOrderId && t.relatedOrderId.toLowerCase().includes(q))
      );
    }
    return list;
  }, [tickets, ticketTeamFilter, ticketStatusFilter, ticketSearchQuery]);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [ticketTeamFilter, ticketStatusFilter, ticketSearchQuery]);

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
      alert("Please enter a ticket subject or modification title.");
      return;
    }
    if (!newTicketForm.description.trim()) {
      alert("Please describe the technical requirements or issue.");
      return;
    }

    const isDev = newTicketForm.targetTeam === "developer";
    const newId = isDev
      ? `DEV-${Math.floor(1000 + Math.random() * 900)}`
      : `OPS-${Math.floor(8500 + Math.random() * 900)}`;

    const newTicket: SupportTicket = {
      id: newId,
      targetTeam: newTicketForm.targetTeam,
      subject: newTicketForm.subject.trim(),
      category: newTicketForm.category,
      priority: newTicketForm.priority,
      status: "open",
      createdAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      lastUpdated: "Just now",
      assignedTo: isDev ? "Siddharth (Frontend Dev)" : "Veyro Operations Desk",
      description: newTicketForm.description.trim(),
      relatedOrderId: newTicketForm.relatedOrderId.trim() || undefined,
      devTaskType: isDev ? newTicketForm.devTaskType : undefined,
      devEnvironment: isDev ? newTicketForm.devEnvironment : undefined,
      devScope: isDev ? newTicketForm.devScope : undefined,
      devGitReference: isDev
        ? `branch: feat/${newTicketForm.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20)}`
        : undefined,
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
      targetTeam: "developer",
      subject: "",
      category: "storefront_sections",
      priority: "normal",
      description: "",
      relatedOrderId: "",
      devTaskType: "storefront_customization",
      devEnvironment: "staging_sandbox",
      devScope: "Storefront Homepage (/)",
      devGitReference: "",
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
                variant="secondary"
                size="sm"
                onClick={() => {
                  setNewTicketForm((prev) => ({ ...prev, targetTeam: "operations" }));
                  setIsCreateDrawerOpen(true);
                }}
                className="gap-1.5 font-medium cursor-pointer"
              >
                <Headphones size={14} />
                <span>Open Ticket</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setNewTicketForm((prev) => ({ ...prev, targetTeam: "developer" }));
                  setIsCreateDrawerOpen(true);
                }}
                className="gap-1.5 font-semibold bg-[var(--admin-text-primary)] hover:bg-[var(--admin-text-primary)]/90 text-[var(--admin-surface)] border border-transparent shadow-xs cursor-pointer"
              >
                <Code2 size={14} />
                <span>Request Dev Change</span>
              </Button>
            </div>
          }
        />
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
            label: "Tickets & Dev Requests",
            count: ticketCounts.open + ticketCounts.in_progress,
            icon: MessageSquare,
          },
          {
            id: "contact" as ActiveTab,
            label: "Direct Concierge & Support",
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
            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            {/* ── UNIFIED TICKETS WORKSTATION CARD ── */}
            <div className="overflow-hidden rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs min-h-[420px] flex flex-col justify-between">
              <div>
                {/* Card Top Strip: Team Routing Tabs & Status Filter */}
                <div className="border-b border-[var(--admin-border)] px-4 sm:px-5 pt-3 pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--admin-surface)]">
                  {/* Team Routing Tabs (Underline style) */}
                  <div className="flex items-center gap-1 sm:gap-2 -mb-px overflow-x-auto scrollbar-none">
                    {[
                      { value: "ALL", label: "All Requests", count: ticketCounts.all, icon: Layers },
                      { value: "developer", label: "Developer Tasks", count: ticketCounts.developer, icon: Code2 },
                      { value: "operations", label: "Operations Desk", count: ticketCounts.operations, icon: Headphones },
                    ].map((item) => {
                      const isSelected = ticketTeamFilter === item.value;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => {
                            setTicketTeamFilter(item.value as any);
                            setCurrentPage(1);
                          }}
                          className={cn(
                            "pb-3 px-2 sm:px-3 text-xs font-medium transition-all border-b-2 cursor-pointer flex items-center gap-2 whitespace-nowrap",
                            isSelected
                              ? "border-[var(--admin-text-primary)] text-[var(--admin-text-primary)] font-semibold"
                              : "border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:border-[var(--admin-border)]"
                          )}
                        >
                          <Icon size={14} className="shrink-0" />
                          <span>{item.label}</span>
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-full text-[10px] tabular-nums font-mono",
                              isSelected
                                ? "bg-[var(--admin-text-primary)]/10 text-[var(--admin-text-primary)]"
                                : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]"
                            )}
                          >
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Status Filter (Segmented pill track on the right) */}
                  <div className="inline-flex items-center p-0.5 mb-2.5 rounded-lg bg-[var(--admin-surface-2)] border border-[var(--admin-border)] gap-0.5 shrink-0 self-start md:self-auto">
                    {[
                      { value: "ALL", label: "All", count: filteredTickets.length },
                      { value: "open", label: "Open", count: ticketCounts.open },
                      { value: "in_progress", label: "In Progress", count: ticketCounts.in_progress },
                      { value: "resolved", label: "Resolved", count: ticketCounts.resolved },
                    ].map((item) => {
                      const isSelected = ticketStatusFilter === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => {
                            setTicketStatusFilter(item.value);
                            setCurrentPage(1);
                          }}
                          className={cn(
                            "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-medium flex items-center gap-1.5",
                            isSelected
                              ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold shadow-xs"
                              : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
                          )}
                        >
                          <span>{item.label}</span>
                          <span className="text-[10px] tabular-nums text-[var(--admin-text-faint)]">
                            ({item.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card Sub-Strip: Search, SLA info & Showing count */}
                <div className="px-4 sm:px-5 py-2.5 bg-[var(--admin-surface-2)]/30 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Search Input */}
                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-faint)] pointer-events-none"
                    />
                    <Input
                      placeholder="Search by ticket ID, scope, branch..."
                      value={ticketSearchQuery}
                      onChange={(e) => {
                        setTicketSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="pl-8 text-xs h-8 bg-[var(--admin-surface)]"
                    />
                  </div>

                  {/* Right: Showing Count & SLA benchmark */}
                  <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
                    <span className="text-xs text-[var(--admin-text-muted)] tabular-nums hidden sm:inline">
                      Showing <span className="font-semibold text-[var(--admin-text-primary)]">{paginatedTickets.length}</span> of {filteredTickets.length} tickets
                    </span>

                    <div className="h-4 w-px bg-[var(--admin-border)] hidden sm:block" />

                    <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--admin-text-muted)]">
                      <span>Dev SLA: ~4h</span>
                      <span className="text-[var(--admin-text-faint)]">&bull;</span>
                      <span>Ops SLA: ~12m</span>
                    </div>
                  </div>
                </div>

                <Table density="comfortable">
                  <THead>
                    <TR>
                      <TH className="w-[110px]">Ticket ID</TH>
                      <TH className="w-[160px]">Routing &amp; Type</TH>
                      <TH className="w-[280px]">Subject &amp; Scope</TH>
                      <TH className="w-[150px]">Assigned Lead</TH>
                      <TH className="w-[110px] text-center">Priority</TH>
                      <TH className="w-[120px] text-center">Status</TH>
                      <TH className="w-[110px]">Last Update</TH>
                      <TH className="w-[90px] text-right">Actions</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {paginatedTickets.length === 0 ? (
                      <TR>
                        <TD colSpan={8} className="py-20 text-center text-sm text-[var(--admin-text-muted)]">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Info size={24} className="text-[var(--admin-text-faint)]" />
                            <span className="font-semibold text-[var(--admin-text-primary)]">No support tickets found</span>
                            <span className="text-xs">Adjust your search or filter criteria above.</span>
                            {(ticketSearchQuery || ticketStatusFilter !== "ALL" || ticketTeamFilter !== "ALL") && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setTicketSearchQuery("");
                                  setTicketStatusFilter("ALL");
                                  setTicketTeamFilter("ALL");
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
                      paginatedTickets.map((tkt) => {
                        const isDev = tkt.targetTeam === "developer";
                        return (
                          <TR
                            key={tkt.id}
                            onClick={() => setSelectedTicket(tkt)}
                            className="hover:bg-[var(--admin-surface-hover)] transition-colors cursor-pointer group"
                          >
                            {/* 1. Ticket ID - Clean uniform monospace badge */}
                            <TD className="align-middle">
                              <span className="font-mono text-xs font-semibold text-[var(--admin-text-primary)] px-2 py-0.5 rounded-[5px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] inline-block">
                                {tkt.id}
                              </span>
                            </TD>

                            {/* 2. Routing & Type - High contrast readable typography */}
                            <TD className="align-middle">
                              <div className="flex flex-col gap-0.5">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-text-primary)]">
                                  {isDev ? (
                                    <Code2 size={13} className="text-[var(--admin-text-muted)] shrink-0" />
                                  ) : (
                                    <Headphones size={13} className="text-[var(--admin-text-muted)] shrink-0" />
                                  )}
                                  <span>{isDev ? "Developer Task" : "Operations Desk"}</span>
                                </span>
                                <span className="text-[11px] text-[var(--admin-text-muted)] line-clamp-1">
                                  {isDev
                                    ? (tkt.devTaskType ? DEV_TASK_TYPE_LABELS[tkt.devTaskType] : "Storefront Code")
                                    : CATEGORY_LABELS[tkt.category]}
                                </span>
                              </div>
                            </TD>

                            {/* 3. Subject & Scope - Clean, legible typography and subtle scope chips */}
                            <TD className="align-middle">
                              <div className="flex flex-col gap-1 py-1">
                                <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug line-clamp-1 group-hover:text-[var(--admin-primary)] transition-colors">
                                  {tkt.subject}
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)]">
                                  {isDev ? (
                                    <>
                                      {tkt.devScope && (
                                        <span className="font-mono text-[10px] text-[var(--admin-text-muted)] bg-[var(--admin-surface-2)] px-1.5 py-0.5 rounded border border-[var(--admin-border)]">
                                          {tkt.devScope}
                                        </span>
                                      )}
                                      {tkt.devEnvironment && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-[var(--admin-text-muted)] px-1.5 py-0.5 rounded bg-[var(--admin-surface-2)] border border-[var(--admin-border)]">
                                          <span
                                            className={cn(
                                              "w-1.5 h-1.5 rounded-full shrink-0",
                                              tkt.devEnvironment === "staging_sandbox"
                                                ? "bg-amber-500"
                                                : "bg-emerald-500"
                                            )}
                                          />
                                          <span>{tkt.devEnvironment === "staging_sandbox" ? "Staging" : "Prod"}</span>
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      <span>{CATEGORY_LABELS[tkt.category]}</span>
                                      {tkt.relatedOrderId && (
                                        <>
                                          <span>&bull;</span>
                                          <span className="font-mono font-medium text-[var(--admin-text-primary)]">
                                            Ref: {tkt.relatedOrderId}
                                          </span>
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            </TD>

                            {/* 4. Assigned Lead */}
                            <TD className="align-middle">
                              <span className="text-xs font-medium text-[var(--admin-text-primary)]">
                                {tkt.assignedTo}
                              </span>
                            </TD>

                            {/* 5. Priority - Subtle dot with high-contrast text */}
                            <TD className="align-middle text-center">
                              <div className="inline-flex items-center gap-1.5 justify-center">
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full shrink-0",
                                    tkt.priority === "urgent" && "bg-rose-500",
                                    tkt.priority === "high" && "bg-amber-500",
                                    tkt.priority === "normal" && "bg-slate-400",
                                    tkt.priority === "low" && "bg-slate-300"
                                  )}
                                />
                                <span className="text-xs font-medium text-[var(--admin-text-primary)] capitalize">
                                  {tkt.priority}
                                </span>
                              </div>
                            </TD>

                            {/* 6. Status - Accessible, harmonious badges */}
                            <TD className="align-middle text-center">
                              {tkt.status === "open" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border)]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-text-muted)]" />
                                  <span>Open</span>
                                </span>
                              )}
                              {tkt.status === "in_progress" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  <span>In Progress</span>
                                </span>
                              )}
                              {tkt.status === "resolved" && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  <span>Resolved</span>
                                </span>
                              )}
                            </TD>

                            {/* 7. Last Update */}
                            <TD className="align-middle">
                              <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                                {tkt.lastUpdated}
                              </span>
                            </TD>

                            {/* 8. Action */}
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
                        );
                      })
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
          title={
            selectedTicket.targetTeam === "developer"
              ? `Dev Ticket ${selectedTicket.id}: ${selectedTicket.subject}`
              : `Support Ticket ${selectedTicket.id}: ${selectedTicket.subject}`
          }
          description={
            selectedTicket.targetTeam === "developer"
              ? `Engineering Team • ${DEV_TASK_TYPE_LABELS[selectedTicket.devTaskType || "storefront_customization"]} • Priority: ${selectedTicket.priority.toUpperCase()}`
              : `Operations Desk • ${CATEGORY_LABELS[selectedTicket.category]} • Priority: ${selectedTicket.priority.toUpperCase()}`
          }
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
              <div className="flex items-center gap-2">
                <span className="text-[var(--admin-text-muted)]">Status:</span>
                <Badge variant={selectedTicket.status === "resolved" ? "success" : "warning"}>
                  {selectedTicket.status.toUpperCase()}
                </Badge>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-[5px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] font-semibold inline-flex items-center gap-1">
                  {selectedTicket.targetTeam === "developer" ? <Code2 size={11} className="text-[var(--admin-text-muted)]" /> : <Headphones size={11} className="text-[var(--admin-text-muted)]" />}
                  <span>{selectedTicket.targetTeam === "developer" ? "Developer Ticket" : "Operations Desk"}</span>
                </span>
              </div>
              <div className="flex items-center gap-3 text-[var(--admin-text-muted)]">
                <span>Opened: <strong>{selectedTicket.createdAt}</strong></span>
                {selectedTicket.relatedOrderId && (
                  <span>Order Ref: <strong className="font-mono text-[var(--admin-text-primary)]">{selectedTicket.relatedOrderId}</strong></span>
                )}
              </div>
            </div>

            {/* If Developer Task, Show Technical Specification Card */}
            {selectedTicket.targetTeam === "developer" && (
              <div className="p-4 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]/40 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                  <div className="flex items-center gap-2 text-[var(--admin-text-primary)] font-semibold text-xs">
                    <Terminal size={14} className="text-[var(--admin-text-muted)]" />
                    <span>Technical Modification Specification</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)]">
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full shrink-0",
                        selectedTicket.devEnvironment === "staging_sandbox"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      )}
                    />
                    <span>{selectedTicket.devEnvironment === "staging_sandbox" ? "Staging Sandbox" : "Production"}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] block">Change Type:</span>
                    <span className="font-medium text-[var(--admin-text-primary)]">
                      {selectedTicket.devTaskType ? DEV_TASK_TYPE_LABELS[selectedTicket.devTaskType] : "Storefront Code"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] block">Target Scope:</span>
                    <span className="font-mono text-[11px] text-[var(--admin-text-primary)]">
                      {selectedTicket.devScope || "Storefront Homepage (/)"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] block">Assigned Engineer:</span>
                    <span className="font-medium text-[var(--admin-text-primary)]">
                      {selectedTicket.assignedTo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] block">Git Branch Reference:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono text-[11px] text-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] px-2 py-0.5 rounded border border-[var(--admin-border)] truncate max-w-[200px]">
                        {selectedTicket.devGitReference || "branch: feat/custom-mod"}
                      </span>
                      {selectedTicket.devGitReference && (
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedTicket.devGitReference!, selectedTicket.id)}
                          className="p-1 rounded hover:bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer transition-colors"
                          title="Copy Git Branch"
                        >
                          {copiedKey === selectedTicket.id ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Conversation Thread */}
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-muted)] block">
                Conversation History
              </span>

              <div className="space-y-3 max-h-[350px] overflow-y-auto scrollbar-none pr-1">
                {selectedTicket.messages.map((msg) => {
                  const isDevMsg = msg.sender === "developer";
                  const isSupportMsg = msg.sender === "support";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "p-3.5 rounded-[10px] border text-xs space-y-1.5",
                        isDevMsg
                          ? "border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)]/50 text-[var(--admin-text-primary)]"
                          : isSupportMsg
                          ? "border-[var(--admin-primary)]/20 bg-[var(--admin-info-soft)] text-[var(--admin-text-primary)]"
                          : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)]"
                      )}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <div className="flex items-center gap-1.5">
                          {isDevMsg ? (
                            <span className="inline-flex items-center gap-1 text-[var(--admin-text-primary)] font-bold">
                              <Code2 size={12} className="text-[var(--admin-text-muted)]" />
                              {msg.senderName}
                            </span>
                          ) : isSupportMsg ? (
                            <span className="inline-flex items-center gap-1 text-[var(--admin-primary)] font-bold">
                              <Headphones size={12} />
                              {msg.senderName}
                            </span>
                          ) : (
                            <span className="text-[var(--admin-text-primary)]">
                              {msg.senderName}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-normal text-[var(--admin-text-muted)]">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="leading-relaxed text-[var(--admin-text-primary)]">{msg.content}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reply Input */}
            {selectedTicket.status !== "resolved" && (
              <div className="pt-2 border-t border-[var(--admin-border)] space-y-2">
                <label className="block text-xs font-semibold text-[var(--admin-text-primary)]">
                  {selectedTicket.targetTeam === "developer" ? "Add Note or Technical Clarification for Engineer" : "Add Follow-Up Note"}
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder={
                      selectedTicket.targetTeam === "developer"
                        ? "Type feedback, CSS adjustment notes, or code clarification..."
                        : "Type a follow-up reply for support..."
                    }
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

      {/* ── 6. OPEN NEW SUPPORT TICKET & DEV REQUEST DRAWER ─────────────────── */}
      {isCreateDrawerOpen && (
        <Drawer
          open={isCreateDrawerOpen}
          onClose={() => setIsCreateDrawerOpen(false)}
          size="lg"
          title={newTicketForm.targetTeam === "developer" ? "Request Developer Modification" : "Open Support Ticket"}
          description={
            newTicketForm.targetTeam === "developer"
              ? "Submit technical code changes, layout customizations, or bug fixes directly to Veyro engineers."
              : "Send an operational inquiry, order escalation, or issue report to the Veyro support desk."
          }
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
                className="cursor-pointer shadow-xs gap-1.5 bg-[var(--admin-text-primary)] hover:bg-[var(--admin-text-primary)]/90 text-[var(--admin-surface)] border border-transparent font-medium"
              >
                {newTicketForm.targetTeam === "developer" ? (
                  <>
                    <Code2 size={14} />
                    <span>Submit to Engineering Team</span>
                  </>
                ) : (
                  <>
                    <Headphones size={14} />
                    <span>Submit Support Ticket</span>
                  </>
                )}
              </Button>
            </div>
          }
        >
          <form onSubmit={handleCreateTicket} className="space-y-5 text-sm">
            {/* Target Team Routing Selector Cards */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-2">
                Routing Destination &amp; Target Team *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNewTicketForm((prev) => ({ ...prev, targetTeam: "developer" }))}
                  className={cn(
                    "p-3 rounded-[10px] border text-left transition-all cursor-pointer flex items-start gap-3",
                    newTicketForm.targetTeam === "developer"
                      ? "border-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] ring-1 ring-[var(--admin-text-primary)]"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                  )}
                >
                  <div
                    className={cn(
                      "p-2 rounded-[8px] shrink-0",
                      newTicketForm.targetTeam === "developer"
                        ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] shadow-xs border border-[var(--admin-border)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]"
                    )}
                  >
                    <Code2 size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--admin-text-primary)] flex items-center gap-1.5">
                      <span>Engineering Team</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] rounded font-semibold">
                        DEV
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-snug">
                      Custom code, storefront CSS, checkout logic, components &amp; bug fixes
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setNewTicketForm((prev) => ({ ...prev, targetTeam: "operations" }))}
                  className={cn(
                    "p-3 rounded-[10px] border text-left transition-all cursor-pointer flex items-start gap-3",
                    newTicketForm.targetTeam === "operations"
                      ? "border-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] ring-1 ring-[var(--admin-text-primary)]"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                  )}
                >
                  <div
                    className={cn(
                      "p-2 rounded-[8px] shrink-0",
                      newTicketForm.targetTeam === "operations"
                        ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] shadow-xs border border-[var(--admin-border)]"
                        : "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]"
                    )}
                  >
                    <Headphones size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--admin-text-primary)] flex items-center gap-1.5">
                      <span>Operations Desk</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] rounded font-semibold">
                        OPS
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-snug">
                      Orders, couriers, payment reconciliations, refunds &amp; store setup
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Title / Subject */}
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                {newTicketForm.targetTeam === "developer" ? "Modification Title / Technical Objective *" : "Ticket Subject *"}
              </label>
              <Input
                required
                placeholder={
                  newTicketForm.targetTeam === "developer"
                    ? "e.g. Add 3-item volume bundle trigger in Cart Drawer"
                    : "e.g. Courier dispatch stalled on order ORD-9921"
                }
                value={newTicketForm.subject}
                onChange={(e) =>
                  setNewTicketForm((prev) => ({ ...prev, subject: e.target.value }))
                }
                className="text-xs h-9 bg-[var(--admin-surface)] rounded-[8px]"
              />
            </div>

            {/* Developer-Specific Fields */}
            {newTicketForm.targetTeam === "developer" ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Modification Type *
                    </label>
                    <select
                      value={newTicketForm.devTaskType}
                      onChange={(e) =>
                        setNewTicketForm((prev) => ({
                          ...prev,
                          devTaskType: e.target.value as DeveloperTaskType,
                        }))
                      }
                      className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                    >
                      {Object.entries(DEV_TASK_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>{label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Target Storefront Scope *
                    </label>
                    <select
                      value={newTicketForm.devScope}
                      onChange={(e) =>
                        setNewTicketForm((prev) => ({
                          ...prev,
                          devScope: e.target.value,
                        }))
                      }
                      className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] cursor-pointer"
                    >
                      {DEV_SCOPE_OPTIONS.map((scope) => (
                        <option key={scope} value={scope}>{scope}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                      Target Deployment Environment *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewTicketForm((prev) => ({ ...prev, devEnvironment: "staging_sandbox" }))}
                        className={cn(
                          "px-2.5 py-1.5 rounded-[6px] text-xs font-medium border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5",
                          newTicketForm.devEnvironment === "staging_sandbox"
                            ? "bg-[var(--admin-surface-2)] border-[var(--admin-text-primary)] text-[var(--admin-text-primary)] font-semibold ring-1 ring-[var(--admin-text-primary)]"
                            : "bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:border-[var(--admin-border-strong)]"
                        )}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Staging Sandbox</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewTicketForm((prev) => ({ ...prev, devEnvironment: "production" }))}
                        className={cn(
                          "px-2.5 py-1.5 rounded-[6px] text-xs font-medium border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5",
                          newTicketForm.devEnvironment === "production"
                            ? "bg-[var(--admin-surface-2)] border-[var(--admin-text-primary)] text-[var(--admin-text-primary)] font-semibold ring-1 ring-[var(--admin-text-primary)]"
                            : "bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:border-[var(--admin-border-strong)]"
                        )}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Production Live</span>
                      </button>
                    </div>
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
                      <option value="normal">Normal (Feature Enhancement)</option>
                      <option value="high">High (Impacting Conversion / UX)</option>
                      <option value="urgent">Urgent (Checkout Disrupted / Store Down)</option>
                      <option value="low">Low (Minor Style Polish)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text-primary)] mb-1">
                    Technical Requirements &amp; Expected Behavior *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe exact behavior, styling requirements, component details, or steps to reproduce if this is a bug fix..."
                    value={newTicketForm.description}
                    onChange={(e) =>
                      setNewTicketForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full rounded-[8px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-primary)] font-sans resize-none"
                  />
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                    Veyro engineers will review this request, spin up an isolated Git branch, and reply in this thread with a preview URL.
                  </p>
                </div>
              </>
            ) : (
              /* Operations-Specific Fields */
              <>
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
              </>
            )}
          </form>
        </Drawer>
      )}
    </div>
  );
}
