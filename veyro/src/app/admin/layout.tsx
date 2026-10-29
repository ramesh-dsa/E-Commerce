"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import { useUser } from "@/context/UserContext";
import { inter } from "./fonts";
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
  ChevronsLeft,
  ChevronsRight,
  Store,
} from "lucide-react";
import { AdminTooltip } from "@/components/admin/AdminTooltip";
import { VeyroMark } from "@/components/ui/Logo";

const NAV_GROUPS = [
  {
    label: "OVERVIEW",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutGrid, exact: true },
    ],
  },
  {
    label: "CATALOG",
    items: [
      { href: "/admin/products", label: "Products", icon: Package, exact: false },
      { href: "/admin/products/add", label: "Add Product", icon: PlusCircle, exact: true },
      { href: "/admin/custom-sections", label: "Custom Sections", icon: Layers, exact: false },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart, exact: true },
      { href: "/admin/returns", label: "Returns", icon: RotateCcw, exact: false },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAdmin, isHydrated, adminLogout } = useAdmin();
  const { orders } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veyro_admin_sidebar_expanded");
      if (saved !== null) {
        setExpanded(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleExpanded = () => {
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

  const pendingReturnsCount = useMemo(() => {
    return (orders || []).filter(
      (o) => o.returnRequest && o.returnRequest.status === "pending"
    ).length;
  }, [orders]);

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
      <div className={`${inter.variable} admin-theme fixed inset-0 z-[9999] bg-[#f5f5f7] text-[#1d1d1f] overflow-y-auto admin-scroll font-sans`}>
        {children}
      </div>
    );
  }

  if (!isHydrated) {
    return (
      <div className={`${inter.variable} admin-theme fixed inset-0 z-[9999] bg-[#f5f5f7] flex items-center justify-center font-sans`}>
        <div className="text-[#6e6e73] text-sm">Loading...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={`${inter.variable} admin-theme fixed inset-0 z-[9999] bg-[#f5f5f7] flex items-center justify-center font-sans`}>
        <div className="text-[#6e6e73] text-sm">Redirecting to login...</div>
      </div>
    );
  }

  const checkActive = (item: any) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <div className={`${inter.variable} admin-theme fixed inset-0 z-[9999] flex bg-[#f5f5f7] text-[#1d1d1f] h-screen overflow-hidden font-sans`}>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/32 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 h-full bg-[#f5f5f7] border-r border-[#d2d2d7] flex flex-col flex-shrink-0 transition-all duration-200
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          ${expanded ? "w-[260px]" : "w-[72px]"}`}
      >
        <div className="h-[52px] flex items-center px-3 border-b border-[#d2d2d7]">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 flex items-center justify-center flex-shrink-0">
              <VeyroMark className="w-4 h-4 text-[#1d1d1f]" />
            </div>
            {expanded && (
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#1d1d1f] truncate">VEYRO Admin</span>
            )}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              {expanded && (
                <div className="px-2 mb-1 text-[11px] font-semibold tracking-[0.02em] text-[#6e6e73] uppercase">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = checkActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center h-9 rounded-lg gap-2.5 px-2 ${
                        active
                          ? "bg-[#e8e8ed] text-[#1d1d1f]"
                          : "text-[#1d1d1f] hover:bg-[#ececef]"
                      }`}
                    >
                      <item.icon size={18} strokeWidth={1.7} className={active ? "text-[#0071e3]" : "text-[#1d1d1f]"} />
                      {expanded && (
                        <>
                          <span className="text-[13px] font-medium flex-1 truncate">{item.label}</span>
                          {item.href === "/admin/returns" && pendingReturnsCount > 0 && (
                            <span className="text-[11px] text-[#6e6e73] tabular-nums">{pendingReturnsCount}</span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#d2d2d7] p-2 space-y-0.5">
          <Link
            href="/"
            className="flex items-center h-9 rounded-lg gap-2.5 px-2 text-[#1d1d1f] hover:bg-[#ececef]"
          >
            <Store size={18} strokeWidth={1.7} />
            {expanded && <span className="text-[13px] font-medium">Back to Store</span>}
          </Link>
          <button
            onClick={() => {
              adminLogout();
              router.push("/admin/login");
            }}
            className="w-full flex items-center h-9 rounded-lg gap-2.5 px-2 text-[#1d1d1f] hover:bg-[#ececef]"
          >
            <LogOut size={18} strokeWidth={1.7} />
            {expanded && <span className="text-[13px] font-medium">Log Out</span>}
          </button>
          <button
            onClick={toggleExpanded}
            className="hidden lg:flex w-full items-center h-9 rounded-lg gap-2.5 px-2 text-[#1d1d1f] hover:bg-[#ececef]"
          >
            {expanded ? <ChevronsLeft size={18} strokeWidth={1.7} /> : <ChevronsRight size={18} strokeWidth={1.7} />}
            {expanded && <span className="text-[13px] font-medium">Collapse</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="lg:hidden h-[52px] flex items-center justify-between px-4 bg-white border-b border-[#d2d2d7]">
          <button onClick={() => setMobileOpen(true)} className="p-1.5">
            <Menu size={18} />
          </button>
          <span className="text-[13px] font-semibold">VEYRO Admin</span>
          <div className="w-8" />
        </header>
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="max-w-[1280px] mx-auto px-6 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
