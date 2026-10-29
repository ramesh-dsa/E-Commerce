"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Check,
} from "lucide-react";
import { Button, Field, IconButton, Input } from "@/components/admin/ui";

const PILLARS = [
  { index: "01", title: "Catalog", copy: "Products, pricing tiers and size stock." },
  { index: "02", title: "Orders", copy: "Fulfilment, tracking and delivery routing." },
  { index: "03", title: "Returns", copy: "QC verification, refunds and restocking." },
];

export default function AdminLoginPage() {
  const { adminLogin, adminLogout } = useAdmin();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [timeString, setTimeString] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    adminLogout();
  }, [adminLogout]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    setTimeout(() => {
      const result = adminLogin(email, password);
      if (result.success) {
        router.push("/admin");
      } else {
        setError(result.message);
      }
      setIsLoading(false);
    }, 450);
  };

  const handleAutofillDemo = () => {
    setEmail("admin@veyro.in");
    setPassword("veyro2026");
    setError("");
    setDemoLoaded(true);
    setTimeout(() => setDemoLoaded(false), 2400);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--admin-canvas)] text-[var(--admin-text-primary)] admin-scroll">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col lg:flex-row">
        <aside className="relative hidden flex-col justify-between bg-[#1D1D1F] px-14 py-12 text-white lg:flex lg:w-[46%] xl:w-[44%] xl:px-16">
          <div className="flex items-center justify-between">
            <Link href="/" className="group flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-white/10 bg-white/[0.08] font-heading text-[15px] font-bold text-[#C9A227]">
                V
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-heading text-[16px] font-semibold tracking-[-0.01em]">VEYRO</span>
                <span className="mt-1 text-[11px] font-normal text-white/70">Admin Console</span>
              </span>
            </Link>
            <span className="text-[12px] text-white/70">Store Admin</span>
          </div>

          <div className="max-w-md">
            <p className="mb-5 inline-flex items-center gap-2 text-[12px] font-medium text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--admin-accent)]" />
              Central Store Management
            </p>
            <h1 className="font-heading text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-pretty">
              Everything you need to run your store.
            </h1>
            <p className="mt-4 text-[14px] leading-6 text-white/75 text-pretty">
              Catalogue, orders, returns and storefront sections — without the noise.
            </p>

            <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
              {PILLARS.map((pillar) => (
                <div key={pillar.index} className="flex items-baseline gap-5 py-4">
                  <span className="text-[12px] tabular-nums text-white/70">
                    {pillar.index}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold">{pillar.title}</p>
                    <p className="mt-0.5 text-[13px] leading-5 text-white/75">{pillar.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[12px] text-white/70">
            <span>Restricted access</span>
            <span className="tabular-nums">{timeString || "LIVE"} IST</span>
          </div>
        </aside>

        <main className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <Link href="/" className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D2D2D7] bg-[#1D1D1F] font-heading text-sm font-bold text-[#C9A227]">
                  V
                </span>
                <span className="font-heading text-[15px] font-semibold tracking-[-0.01em]">VEYRO</span>
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Store
              </Link>
            </div>

            <h2 className="font-heading text-[28px] font-semibold tracking-[-0.02em]">Administrator login</h2>
            <p className="mt-1 text-[14px] leading-5 text-[var(--admin-text-muted)]">
              Sign in to manage the VEYRO storefront.
            </p>

            <div className="mt-8 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 shadow-[var(--admin-shadow-card)] sm:p-7">
              <button
                type="button"
                onClick={handleAutofillDemo}
                className="mb-6 flex w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-canvas)] px-3.5 py-3 text-left transition-colors hover:border-[var(--admin-primary)] focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)]"
                title="Load demo credentials"
              >
                <span className="min-w-0 truncate text-xs text-[var(--admin-text-muted)]">
                  Demo account{" "}
                  <span className="font-mono text-[11px] font-medium text-[var(--admin-text-primary)]">
                    admin@veyro.in
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--admin-text-primary)]">
                  {demoLoaded ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--admin-success)]" /> Loaded
                    </>
                  ) : (
                    "Autofill"
                  )}
                </span>
              </button>

              <form onSubmit={handleSubmit} className="space-y-5" aria-label="Admin login">
                <Field label="Email" htmlFor="admin-email">
                  <Input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="admin@veyro.in"
                    leadingIcon={Mail}
                    className="h-11"
                  />
                </Field>

                <Field label="Password" htmlFor="admin-password">
                  <div className="relative">
                    <Input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      leadingIcon={Lock}
                      className="h-11 pr-11"
                    />
                    <IconButton
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword(!showPassword)}
                      size="sm"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </IconButton>
                  </div>
                </Field>

                {error && (
                  <div
                    className="flex items-start gap-2.5 rounded-[8px] border border-[var(--admin-danger-soft)] bg-[var(--admin-danger-soft)] px-3.5 py-3 text-[12px] text-[var(--admin-danger)]"
                    role="alert"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="font-medium leading-relaxed">{error}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  disabled={isLoading}
                  className="h-11 w-full text-[14px] font-medium"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Authenticating
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </div>

            <div className="mt-8 flex flex-col items-center gap-3 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to storefront
              </Link>
              <p className="inline-flex items-center gap-1.5 text-[12px] text-[var(--admin-text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Authorized personnel only
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
