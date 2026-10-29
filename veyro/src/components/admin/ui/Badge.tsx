"use client";

import React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "info";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-[#f5f5f7] text-[#1d1d1f] border border-[#d2d2d7]",
  success: "bg-[rgba(52,199,89,0.12)] text-[#248a3d]",
  warning: "bg-[rgba(255,149,0,0.12)] text-[#b25000]",
  danger: "bg-[rgba(255,59,48,0.12)] text-[#d70015]",
  info: "bg-[rgba(0,113,227,0.12)] text-[#0066cc]",
};

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center h-5 px-1.5 rounded-full text-[11px] font-medium tabular-nums",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}

export default Badge;
