"use client";

import React from "react";
import type { OrderStatus } from "@/types";
import { Badge } from "@/components/admin/ui";

export const AVATAR_COLORS: Record<string, { bg: string; text: string }> = {
  A: { bg: "bg-[var(--admin-info-soft)]", text: "text-[var(--admin-info)]" },
  S: { bg: "bg-[var(--admin-warning-soft)]", text: "text-[var(--admin-warning)]" },
  V: { bg: "bg-[var(--admin-accent-soft)]", text: "text-[var(--admin-accent-ink)]" },
  P: { bg: "bg-[var(--admin-success-soft)]", text: "text-[var(--admin-success)]" },
  K: { bg: "bg-[var(--admin-surface-2)]", text: "text-[var(--admin-text-primary)]" },
  R: { bg: "bg-[var(--admin-danger-soft)]", text: "text-[var(--admin-danger)]" },
  M: { bg: "bg-[var(--admin-surface-hover)]", text: "text-[var(--admin-text-primary)]" },
};

export function getCustomerAvatar(name: string): { initial: string; bg: string; text: string } {
  const clean = name?.trim() || "Customer";
  const initial = clean.charAt(0).toUpperCase();
  if (AVATAR_COLORS[initial]) {
    return { initial, ...AVATAR_COLORS[initial] };
  }
  return { initial, bg: "bg-[var(--admin-surface-hover)]", text: "text-[var(--admin-text-primary)]" };
}

export function StatusPill({ status }: { status: OrderStatus | string }) {
  let display = status;
  let variant: "neutral" | "success" | "warning" | "danger" | "info" = "neutral";

  switch (status) {
    case "Delivered":
      display = "Delivered";
      variant = "success";
      break;
    case "Processing":
    case "Confirmed":
    case "Packed":
      display = "Processing";
      variant = "warning";
      break;
    case "Shipped":
    case "Out for Delivery":
      display = "Shipped";
      variant = "info";
      break;
    case "Cancelled":
      display = "Cancelled";
      variant = "danger";
      break;
    case "Return Requested":
      display = "Return Requested";
      variant = "danger";
      break;
    case "Returned":
      display = "Returned";
      variant = "neutral";
      break;
  }

  return (
    <Badge variant={variant} className="max-w-full" title={display}>
      <span className="min-w-0 truncate">{display}</span>
    </Badge>
  );
}
