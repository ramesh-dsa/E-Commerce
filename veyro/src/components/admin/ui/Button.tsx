"use client";

import React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "link";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0071e3] text-white hover:bg-[#0066cc] active:bg-[#0051a8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40",
  secondary:
    "bg-white text-[#1d1d1f] border border-[#d2d2d7] hover:bg-[#f5f5f7] active:bg-[#e8e8ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40",
  ghost:
    "bg-transparent text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e8e8ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/40",
  destructive:
    "bg-transparent text-[#ff3b30] hover:bg-[#ff3b30]/10 active:bg-[#ff3b30]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b30]/40",
  link: "bg-transparent text-[#0066cc] hover:underline p-0 h-auto",
};

const sizeClasses = {
  sm: "h-7 px-2.5 text-[12px] font-medium",
  md: "h-8 px-3 text-[13px] font-medium",
  lg: "h-9 px-4 text-[14px] font-semibold",
};

export function Button({
  className,
  variant = "secondary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none tabular-nums",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
}

export default Button;
