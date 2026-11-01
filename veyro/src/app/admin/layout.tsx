"use client";

import React, { useState, useMemo, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { useAdmin } from "@/context/AdminContext";
import { useUser } from "@/context/UserContext";
import { plusJakarta, inter } from "./fonts";
import { Menu } from "lucide-react";
import { VeyroMark } from "@/components/ui/Logo";
import { DUR_FAST, EASE } from "@/components/admin/motion";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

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
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veyro_admin_sidebar_expanded");
      if (saved !== null) {
        setExpanded(saved === "true");
      } else if (window.matchMedia("(min-width: 1024px)").matches) {
        setExpanded(true);
      } else {
        setExpanded(false);
      }
    } catch {
      // ignore in environments without localStorage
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
    document.documentElement.classList.remove("dark");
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

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`${plusJakarta.variable} ${inter.variable} admin-theme fixed inset-0 z-[9999] flex h-[100dvh] max-h-screen select-auto overflow-hidden bg-[var(--admin-canvas)] font-sans text-[var(--admin-text-primary)]`}
        data-lenis-prevent
      >
        {/* Mobile Backdrop Scrim */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.45)] backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Dedicated SaaS Admin Navigation Rail */}
        <AdminSidebar
          expanded={expanded}
          onToggleExpanded={toggleExpanded}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          ordersCount={orders.length}
          pendingReturnsCount={pendingReturnsCount}
        />

        {/* Main Content Viewport */}
        <div className="flex h-full max-h-screen min-w-0 flex-1 flex-col overflow-hidden bg-[var(--admin-canvas)]">
          {/* Mobile Top Header */}
          <header className="flex flex-shrink-0 items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 lg:hidden">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="cursor-pointer rounded-[8px] p-1.5 text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)]"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
              <span className="font-heading text-[15px] font-semibold leading-none tracking-tight text-[var(--admin-text-primary)]">
                VEYRO Operations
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
