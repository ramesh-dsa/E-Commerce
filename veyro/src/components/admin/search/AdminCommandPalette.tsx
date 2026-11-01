"use client";

import React, { useState, useRef, useEffect, useDeferredValue, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { OrderRecord, Product } from "@/types";
import type { CustomSection } from "@/context/CustomSectionsContext";
import type { AdminCommandPaletteProps } from "@/types/admin";
import {
  searchProducts,
  searchOrders,
  searchSections,
  stripToAlphaNumeric,
} from "@/utils/searchEngine";
import {
  downloadAllOrdersCSV,
  printOrDownloadOrderSlip,
} from "@/utils/adminExports";
import { AdminPortal } from "@/components/admin/ui/AdminPortal";
import {
  Search,
  ShoppingCart,
  Package,
  ChevronRight,
  X,
  Plus,
  RotateCcw,
  Layers,
  User,
  FileSpreadsheet,
  Printer,
  Sparkles,
  Command,
  CornerDownLeft,
} from "lucide-react";

const getSearchStatusBadge = (status: string) => {
  switch (status) {
    case "Delivered":
      return "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border-[var(--admin-border-strong)]";
    case "Processing":
    case "Confirmed":
    case "Packed":
      return "bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border-[var(--admin-border-strong)]";
    case "Shipped":
    case "Out for Delivery":
      return "bg-[var(--admin-info)]/15 text-[var(--admin-info)] border-[var(--admin-border-strong)]";
    case "Cancelled":
      return "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border-[var(--admin-border-strong)]";
    case "Returned":
    case "Return Requested":
      return "bg-[var(--admin-surface-hover)] text-[var(--admin-primary)] border-[var(--admin-border-strong)]";
    default:
      return "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)] border-[var(--admin-border-strong)]";
  }
};

const OrderResultRow = React.memo(function OrderResultRow({
  order,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  order: OrderRecord;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  const customer = order.shippingAddress?.name || "Customer";
  const firstItem = order.items?.[0]?.productName || "Items";
  const extraItems = order.items && order.items.length > 1 ? ` +${order.items.length - 1} more` : "";

  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`px-3 py-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation transition-colors ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/50 ring-1 ring-[var(--admin-primary)]/20 text-[var(--admin-text-primary)]"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
      }`}
    >
      <div className="min-w-0 flex items-center gap-3">
        <div className="w-9 h-9 rounded-[10px] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] border border-[var(--admin-border-strong)] flex items-center justify-center shrink-0">
          <ShoppingCart size={15} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs text-[var(--admin-text-primary)]">
              {order.id}
            </span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getSearchStatusBadge(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>
          <div className="text-xs text-[var(--admin-text-muted)] truncate mt-0.5">
            <strong className="font-semibold text-[var(--admin-text-primary)]">{customer}</strong> • {firstItem}
            {extraItems}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            {order.date} • {order.shippingAddress?.address ? order.shippingAddress.address.split(",").slice(-2).join(",").trim() : "India"}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-2">
        <span className="text-xs font-bold text-[var(--admin-text-primary)] tabular-nums">
          ₹{order.total.toLocaleString("en-IN")}
        </span>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors" />
      </div>
    </div>
  );
});

const ProductResultRow = React.memo(function ProductResultRow({
  product,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  product: Product;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`px-3 py-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation transition-colors ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/50 ring-1 ring-[var(--admin-primary)]/20 text-[var(--admin-text-primary)]"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-[10px] bg-[var(--admin-surface-2)] overflow-hidden shrink-0 border border-[var(--admin-border-strong)] flex items-center justify-center">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          ) : (
            <Package size={16} className="text-[var(--admin-text-muted)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {product.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {product.category} • SKU: {product.sku || product.id}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-2">
        <div>
          <div className="text-xs font-bold text-[var(--admin-text-primary)] tabular-nums">
            ₹{product.price.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[var(--admin-success)] font-medium">In Stock</div>
        </div>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors" />
      </div>
    </div>
  );
});

const CustomerResultRow = React.memo(function CustomerResultRow({
  cust,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  cust: { name: string; phone: string; address: string; ordersCount: number; totalSpent: number };
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`px-3 py-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation transition-colors ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/50 ring-1 ring-[var(--admin-primary)]/20 text-[var(--admin-text-primary)]"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] font-bold text-xs flex items-center justify-center shrink-0">
          {cust.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {cust.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {cust.phone || "Verified Customer"} • {cust.address ? cust.address.split(",").slice(-2).join(",").trim() : "India"}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 flex items-center gap-2">
        <div>
          <div className="text-xs font-semibold text-[var(--admin-text-primary)] tabular-nums">
            {cust.ordersCount} {cust.ordersCount === 1 ? "order" : "orders"}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] font-medium tabular-nums">
            ₹{cust.totalSpent.toLocaleString("en-IN")} total
          </div>
        </div>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors" />
      </div>
    </div>
  );
});

const SectionResultRow = React.memo(function SectionResultRow({
  sec,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  sec: CustomSection;
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`px-3 py-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation transition-colors ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/50 ring-1 ring-[var(--admin-primary)]/20 text-[var(--admin-text-primary)]"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] font-bold text-xs flex items-center justify-center shrink-0">
          #
        </span>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)] truncate">
            {sec.name}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {sec.products?.length || 0} product{sec.products?.length === 1 ? "" : "s"} · /section/{sec.slug}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 flex items-center gap-1.5 text-xs text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] font-medium transition-colors">
        <span>Manage</span>
        <ChevronRight size={14} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]" />
      </div>
    </div>
  );
});

const QuickActionResultRow = React.memo(function QuickActionResultRow({
  action,
  isSelected,
  onSelect,
  onMouseMove,
}: {
  action: {
    id: string;
    label: string;
    description: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    badge?: string;
  };
  isSelected: boolean;
  onSelect: () => void;
  onMouseMove: () => void;
}) {
  const Icon = action.icon;
  return (
    <div
      data-selected={isSelected ? "true" : undefined}
      onClick={onSelect}
      onMouseMove={onMouseMove}
      className={`px-3 py-2.5 rounded-[12px] border cursor-pointer flex items-center justify-between gap-3 group touch-manipulation transition-colors ${
        isSelected
          ? "bg-[var(--admin-elevated)] border-[var(--admin-primary)]/50 ring-1 ring-[var(--admin-primary)]/20 text-[var(--admin-text-primary)]"
          : "border-transparent hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-surface-hover)]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] text-[var(--admin-primary)] flex items-center justify-center shrink-0">
          <Icon size={15} />
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-xs text-[var(--admin-text-primary)]">
            {action.label}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">
            {action.description}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action.badge && (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border border-[var(--admin-border-strong)] tabular-nums">
            {action.badge}
          </span>
        )}
        <CornerDownLeft size={13} className="text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors" />
      </div>
    </div>
  );
});

export function AdminCommandPalette({
  searchQuery,
  setSearchQuery,
  orders,
  products,
  sections,
  onSelectOrder,
  pendingReturnsCount = 0,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "orders" | "products" | "customers" | "actions">("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchDraft, setSearchDraft] = useState(searchQuery);

  const triggerInputRef = useRef<HTMLInputElement>(null);
  const modalInputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchDraft(searchQuery);
  }, [searchQuery]);

  const deferredQuery = useDeferredValue(searchDraft);

  // Global keyboard shortcut listeners (⌘K, Ctrl+K, /, ESC)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInputFocused =
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        (document.activeElement as HTMLElement)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "/" && !isInputFocused && !isOpen) {
        e.preventDefault();
        setIsOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Lock body scroll and autofocus input when opened
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const timer = requestAnimationFrame(() => {
        modalInputRef.current?.focus();
        modalInputRef.current?.select();
      });

      return () => {
        document.body.style.overflow = originalOverflow;
        cancelAnimationFrame(timer);
      };
    }
  }, [isOpen]);

  // Quick executive actions definition
  const quickActions = useMemo(() => {
    return [
      {
        id: "add-product",
        label: "Add New Product",
        description: "Create catalog item & pricing",
        icon: Plus,
        keywords: ["add", "product", "new", "create", "item", "catalog"],
        perform: () => router.push("/admin/products/add"),
      },
      {
        id: "all-orders",
        label: "Inspect All Orders",
        description: `Review ${orders.length} orders in fulfillment list`,
        icon: ShoppingCart,
        keywords: ["orders", "inspect", "fulfillment", "all", "list"],
        perform: () => router.push("/admin/orders"),
      },
      {
        id: "all-products",
        label: "Manage Catalog Inventory",
        description: `Inventory and prices for ${products.length} products`,
        icon: Package,
        keywords: ["products", "catalog", "inventory", "stock", "items"],
        perform: () => router.push("/admin/products"),
      },
      {
        id: "pending-returns",
        label: "Pending Returns Queue",
        description:
          pendingReturnsCount > 0
            ? `${pendingReturnsCount} return requests awaiting review`
            : "Review customer exchange and refund claims",
        icon: RotateCcw,
        keywords: ["return", "returns", "refund", "exchange", "requests"],
        badge: pendingReturnsCount > 0 ? `${pendingReturnsCount}` : undefined,
        perform: () => router.push("/admin/returns"),
      },
      {
        id: "export-csv",
        label: "Export Orders (CSV)",
        description: `Download complete order records (${orders.length} orders)`,
        icon: FileSpreadsheet,
        keywords: ["export", "csv", "download", "spreadsheet", "report", "orders"],
        perform: () => downloadAllOrdersCSV(orders),
      },
      {
        id: "print-slips",
        label: "Print Daily Packing Slips",
        description: "Generate official dispatch & packaging slip",
        icon: Printer,
        keywords: ["print", "slip", "invoice", "packing", "dispatch"],
        perform: () => {
          if (orders.length > 0) {
            printOrDownloadOrderSlip(orders[0]);
          }
        },
      },
    ];
  }, [orders, products, pendingReturnsCount, router]);

  const matchingActions = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return quickActions;
    return quickActions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.keywords.some((kw) => kw.includes(q))
    );
  }, [quickActions, deferredQuery]);

  const matchingOrders = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchOrders(orders, deferredQuery);
  }, [orders, deferredQuery]);

  const matchingProducts = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchProducts(products, deferredQuery);
  }, [products, deferredQuery]);

  const matchingSections = useMemo(() => {
    if (!deferredQuery.trim() || !sections) return [];
    return searchSections(sections, deferredQuery);
  }, [sections, deferredQuery]);

  const matchingCustomers = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    const q = deferredQuery.toLowerCase().trim();
    const strippedQ = stripToAlphaNumeric(deferredQuery);
    const customerMap = new Map<
      string,
      { name: string; phone: string; address: string; ordersCount: number; totalSpent: number }
    >();

    orders.forEach((o) => {
      const name = o.shippingAddress?.name?.trim();
      if (!name) return;
      const key = name.toLowerCase();
      const strippedKey = stripToAlphaNumeric(name);
      if (
        key.includes(q) ||
        strippedKey.includes(strippedQ) ||
        o.shippingAddress?.phone?.includes(q) ||
        o.shippingAddress?.address?.toLowerCase().includes(q)
      ) {
        const existing = customerMap.get(key) || {
          name,
          phone: o.shippingAddress?.phone || "",
          address: o.shippingAddress?.address || "",
          ordersCount: 0,
          totalSpent: 0,
        };
        existing.ordersCount += 1;
        existing.totalSpent += o.total;
        customerMap.set(key, existing);
      }
    });

    return Array.from(customerMap.values());
  }, [orders, deferredQuery]);

  const totalResults =
    matchingOrders.length +
    matchingProducts.length +
    matchingCustomers.length +
    matchingSections.length +
    (deferredQuery.trim() ? matchingActions.length : 0);

  const visibleActions = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "actions") return [];
    return matchingActions;
  }, [matchingActions, activeTab]);

  const visibleOrders = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "orders") return [];
    return matchingOrders.slice(0, activeTab === "orders" ? 25 : 4);
  }, [matchingOrders, activeTab]);

  const visibleSections = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "products") return [];
    return matchingSections;
  }, [matchingSections, activeTab]);

  const visibleProducts = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "products") return [];
    return matchingProducts.slice(0, activeTab === "products" ? 25 : 4);
  }, [matchingProducts, activeTab]);

  const visibleCustomers = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "customers") return [];
    return matchingCustomers.slice(0, activeTab === "customers" ? 25 : 3);
  }, [matchingCustomers, activeTab]);

  // Flattened array of all currently displayed selectable items for arrow-key navigation
  const flattenedItems = useMemo(() => {
    const list: Array<{
      type: "action" | "order" | "section" | "product" | "customer";
      data?: any;
      action?: () => void;
    }> = [];

    if (!deferredQuery.trim()) {
      quickActions.forEach((a) => list.push({ type: "action", data: a, action: a.perform }));
    } else {
      visibleActions.forEach((a) => list.push({ type: "action", data: a, action: a.perform }));
      visibleOrders.forEach((o) => list.push({ type: "order", data: o }));
      visibleSections.forEach((s) => list.push({ type: "section", data: s }));
      visibleProducts.forEach((p) => list.push({ type: "product", data: p }));
      visibleCustomers.forEach((c) => list.push({ type: "customer", data: c }));
    }

    return list;
  }, [
    deferredQuery,
    quickActions,
    visibleActions,
    visibleOrders,
    visibleSections,
    visibleProducts,
    visibleCustomers,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [deferredQuery, activeTab]);

  // Auto-scroll selected element into view
  useEffect(() => {
    if (!isOpen) return;
    const container = resultsContainerRef.current;
    if (!container) return;
    const selectedEl = container.querySelector<HTMLElement>('[data-selected="true"]');
    if (!selectedEl) return;
    const containerRect = container.getBoundingClientRect();
    const elRect = selectedEl.getBoundingClientRect();
    if (elRect.top < containerRect.top || elRect.bottom > containerRect.bottom) {
      selectedEl.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }, [selectedIndex, isOpen]);

  const executeItem = (item: (typeof flattenedItems)[number]) => {
    if (!item) return;
    if (item.type === "order") {
      setIsOpen(false);
      setSearchQuery(searchDraft);
      onSelectOrder?.(item.data);
    } else if (item.type === "action") {
      setIsOpen(false);
      item.action?.();
    } else if (item.type === "section") {
      setIsOpen(false);
      setSearchQuery(searchDraft);
      router.push("/admin/custom-sections");
    } else if (item.type === "product") {
      setIsOpen(false);
      setSearchQuery(searchDraft);
      router.push(item.data.slug ? `/product/${item.data.slug}` : "/admin/products");
    } else if (item.type === "customer") {
      setIsOpen(false);
      setSearchDraft(item.data.name);
      setSearchQuery(item.data.name);
    }
  };

  const handleKeyDownInInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, flattenedItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + flattenedItems.length) % Math.max(1, flattenedItems.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const currentItem = flattenedItems[selectedIndex];
      if (currentItem) {
        executeItem(currentItem);
      }
    }
  };

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TRIGGER INPUT BAR (Rendered inside AdminHeader)                     */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="w-full relative">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full h-10 pl-10 pr-3 rounded-[12px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:border-[var(--admin-border-hover)] flex items-center justify-between text-xs sm:text-sm font-normal cursor-pointer transition-colors shadow-xs group"
          aria-label="Open global search and command palette"
        >
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] group-hover:text-[var(--admin-primary)] transition-colors pointer-events-none"
          />
          <span className="truncate text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]">
            {searchQuery ? searchQuery : "Search orders, products, customers..."}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[var(--admin-text-muted)] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] rounded-[6px]">
              <Command size={10} />K
            </kbd>
            <kbd className="inline-flex sm:hidden items-center px-1.5 py-0.5 text-[10px] font-mono text-[var(--admin-text-muted)] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] rounded-[6px]">
              /
            </kbd>
          </div>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* RAYCAST-STYLE SPOTLIGHT COMMAND PALETTE MODAL                       */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {isOpen && (
        <AdminPortal>
          <div
            className="fixed inset-0 z-[100030] flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 sm:px-4 bg-slate-950/45 backdrop-blur-[4px] animate-in fade-in duration-150 motion-reduce:animate-none"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsOpen(false);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Raycast Command Palette"
              className="w-full max-w-[640px] bg-[var(--admin-surface)] rounded-[16px] border border-[var(--admin-border-strong)] shadow-2xl overflow-hidden flex flex-col max-h-[82vh] sm:max-h-[76vh] animate-in zoom-in-95 ease-out-expo duration-150 motion-reduce:animate-none transform-gpu will-change-transform"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Search Box */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <Search size={18} className="text-[var(--admin-primary)] shrink-0" />
                <input
                  ref={modalInputRef}
                  type="text"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  onKeyDown={handleKeyDownInInput}
                  placeholder="Type a command or search orders, products, customers..."
                  className="w-full bg-transparent text-sm sm:text-base font-medium text-[var(--admin-text-primary)] placeholder-[var(--admin-text-muted)] focus:outline-none"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  {searchDraft ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDraft("");
                        setSearchQuery("");
                        modalInputRef.current?.focus();
                      }}
                      className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] cursor-pointer transition-colors"
                      aria-label="Clear search draft"
                    >
                      <X size={15} />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-2 py-0.5 rounded-[6px] text-[11px] font-mono text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] bg-[var(--admin-surface-2)] border border-[var(--admin-border-strong)] cursor-pointer transition-colors"
                    aria-label="Close command palette"
                  >
                    ESC
                  </button>
                </div>
              </div>

              {/* Segmented Category Filter Strip */}
              <div className="flex items-center gap-1 px-3 py-2 bg-[var(--admin-surface-2)] border-b border-[var(--admin-border)] overflow-x-auto admin-scroll text-xs">
                {(
                  [
                    { id: "all", label: "All", count: totalResults },
                    { id: "orders", label: "Orders", count: matchingOrders.length },
                    { id: "products", label: "Products", count: matchingProducts.length },
                    { id: "customers", label: "Customers", count: matchingCustomers.length },
                    { id: "actions", label: "Actions", count: matchingActions.length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-[8px] font-medium transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      activeTab === tab.id
                        ? "bg-[var(--admin-elevated)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border-strong)]"
                        : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                        activeTab === tab.id
                          ? "bg-[var(--admin-surface-hover)] text-[var(--admin-text-primary)]"
                          : "bg-[var(--admin-surface-hover)] text-[var(--admin-text-muted)]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Results & Actions Container */}
              <div
                ref={resultsContainerRef}
                className="overflow-y-auto admin-scroll p-2 space-y-3 flex-1 touch-manipulation"
              >
                {!searchDraft.trim() ? (
                  // Initial Screen: Quick Navigation & Popular Searches
                  <div className="space-y-4 py-1">
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 mb-1.5">
                        Quick Actions & Navigation
                      </div>
                      <div className="space-y-1">
                        {quickActions.map((action, idx) => {
                          const isSelected = selectedIndex === idx;
                          return (
                            <QuickActionResultRow
                              key={action.id}
                              action={action}
                              isSelected={isSelected}
                              onMouseMove={() => {
                                if (selectedIndex !== idx) setSelectedIndex(idx);
                              }}
                              onSelect={() => {
                                setIsOpen(false);
                                action.perform();
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--admin-border)]">
                      <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 mb-2">
                        Popular Searches
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {[
                          "Delivered",
                          "Processing",
                          "Boopesh",
                          "Royal Steel",
                          "Sneaker",
                          "Oversized",
                          "Watches",
                        ].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              setSearchDraft(chip);
                              setSearchQuery(chip);
                              modalInputRef.current?.focus();
                            }}
                            className="px-2.5 py-1 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <Search size={11} className="text-[var(--admin-text-muted)]" />
                            <span>{chip}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : totalResults === 0 ? (
                  // No Results State
                  <div className="py-12 text-center px-4">
                    <div className="w-12 h-12 rounded-[12px] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] flex items-center justify-center mx-auto mb-3 border border-[var(--admin-border-strong)]">
                      <Search size={22} />
                    </div>
                    <div className="text-sm font-semibold text-[var(--admin-text-primary)] mb-1">
                      No matches found for &quot;{searchDraft}&quot;
                    </div>
                    <p className="text-xs text-[var(--admin-text-muted)] max-w-sm mx-auto mb-4">
                      Check spelling or try searching by Order ID (e.g. VEY-2026), product name, SKU, customer name, or action keyword.
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {["Delivered", "Processing", "Boopesh", "Shoes", "Watches"].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setSearchDraft(chip);
                            setSearchQuery(chip);
                          }}
                          className="px-2.5 py-1 rounded-[8px] bg-[var(--admin-surface-2)] hover:bg-[var(--admin-surface-hover)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  // Filtered Results State
                  <div className="space-y-3 py-1">
                    {/* Matching Quick Actions */}
                    {visibleActions.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Sparkles size={12} className="text-[var(--admin-text-muted)]" /> Actions
                          </span>
                          <span className="tabular-nums">{visibleActions.length}</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {visibleActions.map((action, idx) => {
                            const flatIndex = idx;
                            const isSelected = selectedIndex === flatIndex;
                            return (
                              <QuickActionResultRow
                                key={action.id}
                                action={action}
                                isSelected={isSelected}
                                onMouseMove={() => {
                                  if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                                }}
                                onSelect={() => {
                                  setIsOpen(false);
                                  action.perform();
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Matching Orders */}
                    {visibleOrders.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <ShoppingCart size={12} className="text-[var(--admin-text-muted)]" /> Orders
                          </span>
                          <span className="tabular-nums">{matchingOrders.length}</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {visibleOrders.map((order, idx) => {
                            const flatIndex = visibleActions.length + idx;
                            const isSelected = selectedIndex === flatIndex;
                            return (
                              <OrderResultRow
                                key={order.id}
                                order={order}
                                isSelected={isSelected}
                                onMouseMove={() => {
                                  if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                                }}
                                onSelect={() => {
                                  setIsOpen(false);
                                  setSearchQuery(searchDraft);
                                  onSelectOrder?.(order);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Matching Sections */}
                    {visibleSections.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Layers size={12} className="text-[var(--admin-text-muted)]" /> Custom Sections
                          </span>
                          <span className="tabular-nums">{matchingSections.length}</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {visibleSections.map((sec, idx) => {
                            const flatIndex = visibleActions.length + visibleOrders.length + idx;
                            const isSelected = selectedIndex === flatIndex;
                            return (
                              <SectionResultRow
                                key={sec.id}
                                sec={sec}
                                isSelected={isSelected}
                                onMouseMove={() => {
                                  if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                                }}
                                onSelect={() => {
                                  router.push("/admin/custom-sections");
                                  setIsOpen(false);
                                  setSearchQuery(searchDraft);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Matching Products */}
                    {visibleProducts.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Package size={12} className="text-[var(--admin-text-muted)]" /> Products
                          </span>
                          <span className="tabular-nums">{matchingProducts.length}</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {visibleProducts.map((product, idx) => {
                            const flatIndex =
                              visibleActions.length +
                              visibleOrders.length +
                              visibleSections.length +
                              idx;
                            const isSelected = selectedIndex === flatIndex;
                            return (
                              <ProductResultRow
                                key={product.id}
                                product={product}
                                isSelected={isSelected}
                                onMouseMove={() => {
                                  if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                                }}
                                onSelect={() => {
                                  router.push(product.slug ? `/product/${product.slug}` : "/admin/products");
                                  setIsOpen(false);
                                  setSearchQuery(searchDraft);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Matching Customers */}
                    {visibleCustomers.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <User size={12} className="text-[var(--admin-text-muted)]" /> Customers
                          </span>
                          <span className="tabular-nums">{matchingCustomers.length}</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {visibleCustomers.map((cust, idx) => {
                            const flatIndex =
                              visibleActions.length +
                              visibleOrders.length +
                              visibleSections.length +
                              visibleProducts.length +
                              idx;
                            const isSelected = selectedIndex === flatIndex;
                            return (
                              <CustomerResultRow
                                key={cust.name}
                                cust={cust}
                                isSelected={isSelected}
                                onMouseMove={() => {
                                  if (selectedIndex !== flatIndex) setSelectedIndex(flatIndex);
                                }}
                                onSelect={() => {
                                  setSearchDraft(cust.name);
                                  setSearchQuery(cust.name);
                                  setIsOpen(false);
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Raycast Bottom Footer Bar */}
              <div className="px-4 py-2.5 bg-[var(--admin-surface-2)] border-t border-[var(--admin-border)] flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] rounded-md font-mono text-[var(--admin-text-primary)]">
                      ↑↓
                    </kbd>
                    <span>Navigate</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] rounded-md font-mono text-[var(--admin-text-primary)]">
                      ↵
                    </kbd>
                    <span>Select</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] rounded-md font-mono text-[var(--admin-text-primary)]">
                      ESC
                    </kbd>
                    <span>Close</span>
                  </span>
                </div>
                <div>
                  <span className="font-medium text-[var(--admin-text-primary)] tabular-nums">
                    {searchDraft.trim() ? `${totalResults} result${totalResults === 1 ? "" : "s"}` : "Raycast Search"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </AdminPortal>
      )}
    </>
  );
}

// Export under both names for seamless backwards compatibility
export { AdminCommandPalette as AdminGlobalSearchBar };
