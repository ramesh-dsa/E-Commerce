"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { useAdmin } from "@/context/AdminContext";
import { useUser } from "@/context/UserContext";
import { plusJakarta, inter } from "./fonts";
import {
  LayoutGrid,
  Package,
  PlusCircle,
  ShoppingCart,
  RotateCcw,
  LogOut,
  Menu,
  X,
  Layers,
  Store,
  ChevronsRight,
} from "lucide-react";
import { AdminTooltip } from "@/components/admin/AdminTooltip";
import { VeyroMark } from "@/components/ui/Logo";
import { cn } from "@/components/admin/ui";
import { DUR_FAST, EASE } from "@/components/admin/motion";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutGrid, exact: true },
  { href: "/admin/products", label: "Products", icon: Package, exact: false },
  { href: "/admin/products/add", label: "Add Product", icon: PlusCircle, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, exact: true },
  { href: "/admin/returns", label: "Returns", icon: RotateCcw, exact: false },
  { href: "/admin/custom-sections", label: "Custom Sections", icon: Layers, exact: false },
];

function AdminSplash({ label }: { label: string }) {
  return (
    <div
      className={`${plusJakarta.variable} ${inter.variable} admin-theme fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--admin-canvas)] font-sans`}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[#1D1D1F]">
          <VeyroMark className="h-5 w-5 text-[#C9A227]" />
        </div>
        <p className="text-[12px] font-medium text-[var(--admin-text-muted)]">{label}</p>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAdmin, isHydrated, adminLogout } = useAdmin();
  const { orders } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veyro_admin_sidebar_expanded");
      if (saved !== null) {
        setExpanded(saved === "true");
      } else if (window.matchMedia("(min-width: 1024px)").matches) {
        setExpanded(true);
      }
    } catch {
      // ignore in environments without localStorage
    }
    const raf = requestAnimationFrame(() => {
      setCanAnimate(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggleExpanded = () => {
    setIsAnimating(true);
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("veyro_admin_sidebar_expanded", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const pendingReturnsCount = useMemo(
    () => (orders || []).filter((o) => o.returnRequest && o.returnRequest.status === "pending").length,
    [orders]
  );

  const isLoginPage = pathname === "/admin/login" || pathname === "/admin/login/";

  useEffect(() => {
    if (isHydrated && !isAdmin && !isLoginPage) {
      router.replace("/admin/login");
    }
  }, [isHydrated, isAdmin, isLoginPage, router]);

  useEffect(() => {
    document.body.classList.add("admin-theme");
    return () => {
      document.body.classList.remove("admin-theme");
    };
  }, []);

  if (isLoginPage) {
    return (
      <div
        className={`${plusJakarta.variable} ${inter.variable} admin-theme fixed inset-0 z-[9999] overflow-y-auto admin-scroll bg-[var(--admin-canvas)] font-sans text-[var(--admin-text-primary)]`}
        data-lenis-prevent
      >
        {children}
      </div>
    );
  }

  if (!isHydrated) return <AdminSplash label="Loading workspace" />;
  if (!isAdmin) return <AdminSplash label="Redirecting to sign in" />;

  const checkActive = (item: (typeof NAV_ITEMS)[0]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href) && !pathname.includes("/add");

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`${plusJakarta.variable} ${inter.variable} admin-theme fixed inset-0 z-[9999] flex h-[100dvh] max-h-screen select-auto overflow-hidden bg-[var(--admin-canvas)] font-sans text-[var(--admin-text-primary)]`}
        data-lenis-prevent
      >
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-[rgba(17,17,17,0.45)] lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex h-full max-h-screen flex-shrink-0 flex-col overflow-hidden border-r border-[var(--admin-border)] bg-[var(--admin-sidebar)] select-none antialiased lg:static",
            canAnimate && "admin-sidebar-animate",
            isAnimating && "will-change-[width]",
            mobileOpen
              ? "w-[var(--admin-sidebar-expanded)] translate-x-0"
              : `-translate-x-full lg:translate-x-0 ${
                  expanded ? "lg:w-[var(--admin-sidebar-expanded)]" : "lg:w-[var(--admin-sidebar-collapsed)]"
                }`
          )}
          role="navigation"
          aria-label="Admin navigation"
          data-lenis-prevent
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget && e.propertyName === "width") {
              setIsAnimating(false);
            }
          }}
        >
          <div className="flex h-full w-[var(--admin-sidebar-expanded)] flex-shrink-0 flex-col">
            <div className="relative flex h-20 flex-shrink-0 items-center px-3">
              <Link href="/admin" className="group flex cursor-pointer items-center" aria-label="VEYRO Admin Home">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                  <div className="flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.12)] bg-[#1D1D1F]">
                    <VeyroMark className="h-5 w-5 text-[#C9A227]" />
                  </div>
                </div>

                <div
                  className={cn(
                    "ml-3 overflow-hidden whitespace-nowrap transition-opacity motion-reduce:transition-none",
                    expanded || mobileOpen
                      ? "opacity-100 duration-200 delay-[60ms]"
                      : "pointer-events-none opacity-0 duration-150 delay-0"
                  )}
                >
                  <span className="block font-heading text-[16px] font-semibold leading-none tracking-[-0.01em] text-[var(--admin-text-primary)]">
                    VEYRO
                  </span>
                  <span className="mt-1 block text-[10px] font-medium leading-none text-[var(--admin-text-muted)]">
                    Admin
                  </span>
                </div>
              </Link>

              {mobileOpen && (
                <button
                  className="ml-auto cursor-pointer rounded-[8px] p-1.5 text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)] lg:hidden"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <nav className="admin-scroll flex min-h-0 w-full flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 py-3">
              {NAV_ITEMS.map((item) => {
                const active = checkActive(item);
                const isFullWidth = expanded || mobileOpen;

                return (
                  <AdminTooltip key={item.href} content={item.label} enabled={!isFullWidth && !isAnimating}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "relative flex h-10 cursor-pointer items-center rounded-[8px] transition-colors motion-reduce:transition-none",
                        canAnimate && "admin-sidebar-item-animate",
                        isFullWidth ? "w-full" : "w-11",
                        active
                          ? "font-semibold text-[var(--admin-text-primary)]"
                          : "font-medium text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]"
                      )}
                      aria-current={active ? "page" : undefined}
                      aria-label={item.label}
                    >
                      {active && (
                        <motion.span
                          layoutId="admin-nav-active"
                          className="absolute inset-0 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                          transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.8 }}
                          aria-hidden="true"
                        />
                      )}
                      {active && (
                        <span className="absolute left-1 top-2.5 bottom-2.5 w-0.5 rounded-full bg-[var(--admin-accent)] z-20" aria-hidden="true" />
                      )}
                      <div className="relative z-10 flex h-10 w-11 shrink-0 items-center justify-center">
                        <item.icon
                          size={18}
                          strokeWidth={2}
                          className={cn(
                            "shrink-0 transition-colors",
                            active ? "text-[var(--admin-text-primary)]" : "text-[var(--admin-text-muted)]"
                          )}
                        />

                        {item.href === "/admin/returns" && pendingReturnsCount > 0 && (
                          <span
                            className={cn(
                              "pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--admin-danger)] ring-2 ring-[var(--admin-sidebar)] transition-opacity motion-reduce:transition-none",
                              isFullWidth
                                ? "opacity-0 duration-150 delay-0"
                                : "opacity-100 duration-200 delay-[60ms]"
                            )}
                          />
                        )}
                      </div>

                      <span
                        className={cn(
                          "relative z-10 overflow-hidden whitespace-nowrap text-[13px] tracking-tight transition-opacity motion-reduce:transition-none",
                          isFullWidth
                            ? "opacity-100 duration-200 delay-[60ms]"
                            : "pointer-events-none opacity-0 duration-150 delay-0"
                        )}
                      >
                        {item.label}
                      </span>

                      {item.href === "/admin/returns" && pendingReturnsCount > 0 && (
                        <span
                          className={cn(
                            "relative z-10 ml-auto mr-2 shrink-0 rounded-full bg-[var(--admin-danger)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--admin-on-primary)] transition-opacity motion-reduce:transition-none",
                            isFullWidth
                              ? "opacity-100 duration-200 delay-[60ms]"
                              : "pointer-events-none opacity-0 duration-150 delay-0"
                          )}
                        >
                          {pendingReturnsCount}
                        </span>
                      )}
                    </Link>
                  </AdminTooltip>
                );
              })}
            </nav>

            <div className="flex w-full flex-shrink-0 flex-col gap-1.5 overflow-hidden border-t border-[var(--admin-border)] p-3">
              <AdminTooltip content="Back to Store" enabled={!expanded && !mobileOpen && !isAnimating}>
                <Link
                  href="/"
                  className={cn(
                    "relative flex h-11 items-center rounded-[8px] text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)]",
                    canAnimate && "admin-sidebar-item-animate",
                    expanded || mobileOpen ? "w-full" : "w-11"
                  )}
                  aria-label="Back to Store"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                    <Store size={18} strokeWidth={1.9} className="shrink-0" />
                  </div>
                  <span
                    className={cn(
                      "overflow-hidden whitespace-nowrap text-xs font-medium transition-opacity motion-reduce:transition-none",
                      expanded || mobileOpen
                        ? "opacity-100 duration-200 delay-[60ms]"
                        : "pointer-events-none opacity-0 duration-150 delay-0"
                    )}
                  >
                    Back to Store
                  </span>
                </Link>
              </AdminTooltip>

              <AdminTooltip content="Logout" enabled={!expanded && !mobileOpen && !isAnimating}>
                <button
                  type="button"
                  onClick={() => {
                    adminLogout();
                    router.push("/admin/login");
                  }}
                  className={cn(
                    "relative flex h-11 cursor-pointer items-center rounded-[8px] text-left text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-danger-soft)] hover:text-[var(--admin-danger)] motion-reduce:transition-none",
                    canAnimate && "admin-sidebar-item-animate",
                    expanded || mobileOpen ? "w-full" : "w-11"
                  )}
                  aria-label="Logout"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                    <LogOut size={18} strokeWidth={1.9} className="shrink-0" />
                  </div>
                  <span
                    className={cn(
                      "overflow-hidden whitespace-nowrap text-xs font-medium transition-opacity motion-reduce:transition-none",
                      expanded || mobileOpen
                        ? "opacity-100 duration-200 delay-[60ms]"
                        : "pointer-events-none opacity-0 duration-150 delay-0"
                    )}
                  >
                    Logout
                  </span>
                </button>
              </AdminTooltip>

              <div className="hidden border-t border-[var(--admin-border)] pt-1 lg:block">
                <AdminTooltip content="Expand sidebar" enabled={!expanded && !isAnimating}>
                  <button
                    type="button"
                    onClick={toggleExpanded}
                    className={cn(
                      "relative flex h-11 cursor-pointer items-center rounded-[8px] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-hover)] hover:text-[var(--admin-text-primary)] motion-reduce:transition-none",
                      canAnimate && "admin-sidebar-item-animate",
                      expanded ? "w-full" : "w-11"
                    )}
                    aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                      <ChevronsRight
                        size={18}
                        strokeWidth={1.9}
                        className={cn(
                          "shrink-0 text-[var(--admin-text-muted)] transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
                          expanded ? "rotate-180" : "rotate-0"
                        )}
                      />
                    </div>
                    <span
                      className={cn(
                        "overflow-hidden whitespace-nowrap text-xs font-medium transition-opacity motion-reduce:transition-none",
                        expanded
                          ? "opacity-100 duration-200 delay-[60ms]"
                          : "pointer-events-none opacity-0 duration-150 delay-0"
                      )}
                    >
                      Collapse sidebar
                    </span>
                  </button>
                </AdminTooltip>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex h-full max-h-screen min-w-0 flex-1 flex-col overflow-hidden bg-[var(--admin-canvas)]">
          <header className="flex flex-shrink-0 items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 lg:hidden">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="cursor-pointer rounded-[8px] p-1.5 text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)]"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
              <span className="font-heading text-[15px] font-semibold leading-none tracking-[-0.01em] text-[var(--admin-text-primary)]">
                VEYRO
              </span>
            </div>
          </header>

          <main
            className="admin-scroll-container flex h-full min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-[var(--admin-canvas)] p-4 text-[var(--admin-text-primary)] focus:outline-none sm:p-6"
            data-lenis-prevent
            tabIndex={0}
          >
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DUR_FAST, ease: EASE }}
              className="mx-auto w-full max-w-[1520px] pb-24"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
