"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  ShoppingCart,
  Package,
  Users,
  Layers,
  Store,
  CreditCard,
  TrendingUp,
  Tag,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  X,
  ExternalLink,
  Activity,
} from "lucide-react";

import { useAdmin } from "@/context/AdminContext";
import { AdminTooltip } from "@/components/admin/AdminTooltip";
import { VeyroMark } from "@/components/ui/Logo";
import { cn } from "@/components/admin/ui";

export interface AdminSidebarProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  ordersCount?: number;
  pendingReturnsCount?: number;
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number | string;
  badgeVariant?: "neutral" | "danger" | "primary";
  isExternal?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  items: {
    id: string;
    label: string;
    href: string;
  }[];
}

export function AdminSidebar({
  expanded,
  onToggleExpanded,
  mobileOpen,
  onCloseMobile,
  ordersCount = 46,
  pendingReturnsCount = 0,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminLogout } = useAdmin();

  // Collapsible accordion group open states (FIFO: max 2 concurrently open)
  const [openGroupOrder, setOpenGroupOrder] = useState<string[]>([]);

  useEffect(() => {
    let currentActiveGroup: string | null = null;
    if (pathname.startsWith("/admin/finances")) {
      currentActiveGroup = "finances";
    } else if (pathname.startsWith("/admin/analytics")) {
      currentActiveGroup = "analytics";
    } else if (pathname.startsWith("/admin/discounts")) {
      currentActiveGroup = "discounts";
    }

    if (currentActiveGroup) {
      setOpenGroupOrder((prev) => {
        if (prev.includes(currentActiveGroup)) return prev;
        if (prev.length >= 2) {
          // FIFO: close the oldest opened group and append active route group
          return [prev[prev.length - 1], currentActiveGroup];
        }
        return [...prev, currentActiveGroup];
      });
    }
  }, [pathname]);

  const toggleGroup = (groupId: string) => {
    setOpenGroupOrder((prev) => {
      if (prev.includes(groupId)) {
        // Toggle off: close this group
        return prev.filter((id) => id !== groupId);
      }
      // Toggle on: if 2 groups are already open, evict the first (oldest) opened group
      if (prev.length >= 2) {
        return [prev[prev.length - 1], groupId];
      }
      return [...prev, groupId];
    });
  };

  // Keyboard shortcut: Command+B or Ctrl+B or '[' to toggle sidebar expand/collapse
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        (e.key === "b" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "[" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))
      ) {
        e.preventDefault();
        onToggleExpanded();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onToggleExpanded]);

  const isFullWidth = expanded || mobileOpen;

  // Primary navigation items
  const primaryNavItems: NavItem[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      href: "/admin",
      icon: LayoutGrid,
      exact: true,
    },
    {
      id: "orders",
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingCart,
      badge: ordersCount,
      badgeVariant: "neutral",
    },
    {
      id: "products",
      label: "Products",
      href: "/admin/products",
      icon: Package,
    },
    {
      id: "customers",
      label: "Customers",
      href: "/admin/customers",
      icon: Users,
    },
    {
      id: "content",
      label: "Content",
      href: "/admin/custom-sections",
      icon: Layers,
    },
    {
      id: "store",
      label: "Online Store",
      href: "/",
      icon: Store,
      isExternal: true,
    },
  ];

  // Collapsible sub-navigation groups
  const subNavGroups: NavGroup[] = [
    {
      id: "finances",
      label: "Finances",
      icon: CreditCard,
      items: [
        { id: "invoices", label: "Invoices & Slips", href: "/admin/finances/invoices" },
        { id: "transactions", label: "Transactions", href: "/admin/finances/transactions" },
        { id: "reports", label: "Financial Reports", href: "/admin/finances/reports" },
      ],
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: TrendingUp,
      items: [
        { id: "sales-overview", label: "Sales Overview", href: "/admin/analytics/sales" },
        { id: "performance", label: "Top Products", href: "/admin/analytics/top-products" },
      ],
    },
    {
      id: "discounts",
      label: "Discounts",
      icon: Tag,
      items: [
        { id: "coupons", label: "Active Coupons", href: "/admin/discounts/coupons" },
        { id: "bundles", label: "Bundle Rules", href: "/admin/discounts/bundles" },
      ],
    },
  ];

  // Check if link is active
  const isLinkActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname.startsWith(item.href) && !pathname.includes("/add");
  };

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-full max-h-screen flex-shrink-0 flex-col overflow-hidden border-r border-[var(--admin-border)] bg-[var(--admin-surface)] select-none antialiased lg:static transition-[width] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]",
        mobileOpen
          ? "w-[var(--admin-sidebar-expanded)] translate-x-0"
          : `-translate-x-full lg:translate-x-0 ${
              expanded ? "lg:w-[var(--admin-sidebar-expanded)]" : "lg:w-[var(--admin-sidebar-collapsed)]"
            }`
      )}
      role="navigation"
      aria-label="Admin SaaS Sidebar"
      data-lenis-prevent
    >
      <div
        className={cn(
          "flex h-full flex-shrink-0 flex-col transition-[width] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isFullWidth ? "w-[var(--admin-sidebar-expanded)]" : "w-[var(--admin-sidebar-collapsed)]"
        )}
      >
        {/* Top Header / Wordmark + Collapse Toggle */}
        <div
          className={cn(
            "relative flex h-[68px] shrink-0 items-center border-b border-[var(--admin-border)] transition-all",
            isFullWidth ? "justify-between px-4" : "justify-center px-2"
          )}
        >
          {isFullWidth ? (
            <>
              <Link
                href="/admin"
                className="flex items-center gap-3 cursor-pointer group"
                aria-label="VEYRO Admin Dashboard"
              >
                <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--admin-primary)] text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <VeyroMark className="h-5 w-5 text-white" />
                </div>

                <div className="overflow-hidden whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="font-heading text-[15.5px] font-bold tracking-tight text-[var(--admin-text-primary)]">
                      VEYRO
                    </span>
                    <span className="rounded-[6px] bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10.5px] font-bold text-[var(--admin-primary)] border border-[var(--admin-primary)]/15">
                      SaaS
                    </span>
                  </div>
                  <span className="block text-[11.5px] font-medium text-[var(--admin-text-muted)]">
                    Operations Suite
                  </span>
                </div>
              </Link>

              {/* Collapse Toggle on Desktop / Close on Mobile */}
              <div className="flex items-center">
                {mobileOpen ? (
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    className="cursor-pointer rounded-[8px] p-2 text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)] transition-colors lg:hidden"
                    aria-label="Close navigation"
                  >
                    <X size={18} />
                  </button>
                ) : (
                  <div className="hidden lg:block">
                    <AdminTooltip
                      content={expanded ? "Collapse sidebar (⌘B)" : "Expand sidebar (⌘B)"}
                      enabled={true}
                    >
                      <button
                        type="button"
                        onClick={onToggleExpanded}
                        className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-[8px] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)] transition-colors"
                        aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
                      >
                        <ChevronsLeft size={16} />
                      </button>
                    </AdminTooltip>
                  </div>
                )}
              </div>
            </>
          ) : (
            <AdminTooltip content="Expand sidebar (⌘B)" enabled={true} className="flex justify-center">
              <button
                type="button"
                onClick={onToggleExpanded}
                className="group relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] bg-[var(--admin-primary)] text-white shadow-xs transition-all duration-200 hover:scale-105"
                aria-label="Expand sidebar"
              >
                <VeyroMark className="h-5 w-5 text-white transition-opacity duration-150 group-hover:opacity-0" />
                <ChevronsRight size={17} className="absolute text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
              </button>
            </AdminTooltip>
          )}
        </div>

        {/* Scrollable Navigation Items */}
        <nav
          className={cn(
            "admin-scroll flex min-h-0 w-full flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden transition-all",
            isFullWidth ? "p-3.5 space-y-1.5" : "px-2 py-3.5 space-y-1"
          )}
        >
          {/* Primary Navigation Section */}
          <div className="space-y-1">
            {isFullWidth && (
              <div className="px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)] select-none">
                Main Menu
              </div>
            )}

            {primaryNavItems.map((item) => {
              const active = isLinkActive(item);
              const ItemIcon = item.icon;

              return (
                <AdminTooltip
                  key={item.id}
                  content={
                    item.badge !== undefined ? (
                      <span className="flex items-center gap-1.5">
                        <span>{item.label}</span>
                        <span className="rounded-full bg-emerald-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      </span>
                    ) : (
                      item.label
                    )
                  }
                  enabled={!isFullWidth}
                  className="w-full flex justify-center"
                >
                  <Link
                    href={item.href}
                    target={item.isExternal ? "_blank" : undefined}
                    onClick={() => mobileOpen && onCloseMobile()}
                    className={cn(
                      "group relative flex items-center rounded-[10px] text-[13.5px] transition-colors cursor-pointer select-none",
                      isFullWidth
                        ? "h-10.5 w-full px-3.5 gap-3"
                        : "h-10 w-10 justify-center mx-auto",
                      active
                        ? "bg-[var(--admin-accent-soft)] text-[var(--admin-primary)] font-semibold shadow-xs"
                        : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)] font-medium"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <ItemIcon
                      size={18}
                      strokeWidth={2}
                      className={cn(
                        "shrink-0 transition-colors",
                        active
                          ? "text-[var(--admin-primary)]"
                          : "text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)]"
                      )}
                    />

                    {isFullWidth && (
                      <span className="truncate">
                        {item.label}
                      </span>
                    )}

                    {/* Numerical / Pill Badges */}
                    {item.badge !== undefined && isFullWidth && (
                      <span
                        className={cn(
                          "ml-auto shrink-0 px-2 py-0.5 text-[11px] font-bold rounded-full transition-colors",
                          active
                            ? "bg-[var(--admin-primary)] text-white"
                            : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}

                    {item.isExternal && isFullWidth && (
                      <ExternalLink
                        size={13}
                        className="ml-auto text-[var(--admin-text-faint)] group-hover:text-[var(--admin-text-muted)]"
                      />
                    )}
                  </Link>
                </AdminTooltip>
              );
            })}
          </div>

          {/* Collapsible Sub-Navigation Groups */}
          <div
            className={cn(
              "pt-2 space-y-1 transition-all",
              isFullWidth
                ? "border-t border-[var(--admin-border)]"
                : "border-t border-[var(--admin-border)] w-8 mx-auto pt-2"
            )}
          >
            {isFullWidth && (
              <div className="px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-faint)] select-none">
                Operations
              </div>
            )}

            {subNavGroups.map((group) => {
              const isOpen = openGroupOrder.includes(group.id);
              const GroupIcon = group.icon;

              return (
                <div key={group.id} className="space-y-1">
                  <AdminTooltip
                    content={group.label}
                    enabled={!isFullWidth}
                    className="w-full flex justify-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!isFullWidth) {
                          onToggleExpanded();
                          if (!isOpen) toggleGroup(group.id);
                        } else {
                          toggleGroup(group.id);
                        }
                      }}
                      className={cn(
                        "group flex items-center rounded-[10px] text-[13.5px] font-medium text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)] transition-colors cursor-pointer select-none",
                        isFullWidth
                          ? "h-10.5 w-full px-3.5 justify-between gap-3"
                          : "h-10 w-10 justify-center mx-auto"
                      )}
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GroupIcon
                          size={18}
                          strokeWidth={2}
                          className="shrink-0 text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text-primary)] transition-colors"
                        />
                        {isFullWidth && (
                          <span className="truncate">{group.label}</span>
                        )}
                      </div>

                      {isFullWidth && (
                        <ChevronDown
                          size={15}
                          className={cn(
                            "shrink-0 text-[var(--admin-text-faint)] transition-transform duration-200",
                            isOpen && "rotate-180"
                          )}
                        />
                      )}
                    </button>
                  </AdminTooltip>

                  {/* Sub-item Accordion Content */}
                  {isFullWidth && (
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden pl-8 pr-2 space-y-1 py-0.5"
                        >
                          {group.items.map((sub) => {
                            const isSubActive =
                              pathname === sub.href ||
                              (sub.href.startsWith("/admin/") &&
                                !sub.href.includes("?") &&
                                pathname.startsWith(sub.href));
                            return (
                              <Link
                                key={sub.id}
                                href={sub.href}
                                onClick={() => mobileOpen && onCloseMobile()}
                                className={cn(
                                  "flex h-8.5 items-center px-3 rounded-[8px] text-[12.5px] transition-colors cursor-pointer select-none",
                                  isSubActive
                                    ? "bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-semibold"
                                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] font-medium"
                                )}
                              >
                                <span className="truncate">{sub.label}</span>
                              </Link>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Footer Utilities (Settings, Help, Logout) */}
        <div
          className={cn(
            "shrink-0 border-t border-[var(--admin-border)] space-y-1.5 bg-[var(--admin-surface)] transition-all",
            isFullWidth ? "p-3.5" : "px-2 py-3.5"
          )}
        >
          <AdminTooltip
            content="Settings"
            enabled={!isFullWidth}
            className="w-full flex justify-center"
          >
            <Link
              href="/admin/settings"
              className={cn(
                "flex items-center rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer select-none",
                pathname === "/admin/settings"
                  ? "bg-[var(--admin-accent-soft)] text-[var(--admin-primary)] font-semibold shadow-xs"
                  : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]",
                isFullWidth ? "h-10 w-full px-3.5 gap-3" : "h-10 w-10 justify-center mx-auto"
              )}
            >
              <Settings
                size={18}
                strokeWidth={2}
                className={cn(
                  "shrink-0 transition-colors",
                  pathname === "/admin/settings" ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"
                )}
              />
              {isFullWidth && <span>Settings</span>}
            </Link>
          </AdminTooltip>

          <AdminTooltip
            content="Help & Support"
            enabled={!isFullWidth}
            className="w-full flex justify-center"
          >
            <Link
              href="/admin/help"
              className={cn(
                "flex items-center rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer select-none",
                pathname === "/admin/help"
                  ? "bg-[var(--admin-surface-2)] text-[var(--admin-primary)] font-semibold"
                  : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]",
                isFullWidth ? "h-10 w-full px-3.5 gap-3" : "h-10 w-10 justify-center mx-auto"
              )}
            >
              <HelpCircle
                size={18}
                strokeWidth={2}
                className={cn(
                  "shrink-0 transition-colors",
                  pathname === "/admin/help" ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-muted)]"
                )}
              />
              {isFullWidth && <span>Help &amp; Support</span>}
            </Link>
          </AdminTooltip>

          <AdminTooltip
            content="Logout"
            enabled={!isFullWidth}
            className="w-full flex justify-center"
          >
            <button
              type="button"
              onClick={() => {
                adminLogout();
                router.push("/admin/login");
              }}
              className={cn(
                "flex items-center rounded-[10px] text-[13px] font-medium text-[var(--admin-danger)] hover:bg-[var(--admin-danger-soft)] transition-colors cursor-pointer select-none",
                isFullWidth ? "h-10 w-full px-3.5 gap-3" : "h-10 w-10 justify-center mx-auto"
              )}
            >
              <LogOut size={18} strokeWidth={2} className="shrink-0" />
              {isFullWidth && <span>Logout</span>}
            </button>
          </AdminTooltip>
        </div>
      </div>
    </aside>
  );
}
export default AdminSidebar;
