"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
export type ButtonSize = "sm" | "md" | "lg";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium leading-none transition-colors " +
  "focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)] " +
  "disabled:pointer-events-none disabled:opacity-50 select-none";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--admin-primary)] text-[var(--admin-on-primary)] hover:bg-[var(--admin-primary-hover)]",
  secondary:
    "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border border-[var(--admin-border-strong)] " +
    "hover:bg-[var(--admin-surface-hover)] hover:border-[var(--admin-border-hover)]",
  ghost:
    "bg-transparent text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)]",
  danger: "bg-[var(--admin-danger)] text-white hover:opacity-90",
  accent: "bg-[var(--admin-accent)] text-[var(--admin-on-accent)] hover:bg-[var(--admin-accent-hover)]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-4 text-[13px]",
  lg: "h-10 px-4 text-sm",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, className, children, disabled, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      className={buttonStyles({ variant, size, className })}
      {...rest}
    >
      {loading && (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});

export type IconButtonVariant = "ghost" | "secondary" | "danger";

const ICON_BUTTON_VARIANTS: Record<IconButtonVariant, string> = {
  ghost:
    "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)]",
  secondary:
    "bg-[var(--admin-surface)] border border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]",
  danger:
    "text-[var(--admin-text-muted)] hover:bg-[var(--admin-danger-soft)] hover:text-[var(--admin-danger)]",
};

export function iconButtonStyles({
  variant = "ghost",
  size = "md",
  className,
}: {
  variant?: IconButtonVariant;
  size?: "sm" | "md";
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-[10px] transition-colors",
    "focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)]",
    size === "sm" ? "h-7 w-7" : "h-8 w-8",
    ICON_BUTTON_VARIANTS[variant],
    className
  );
}

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  variant?: IconButtonVariant;
  size?: "sm" | "md";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = "ghost", size = "md", className, children, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      className={iconButtonStyles({ variant, size, className })}
      {...rest}
    >
      {children}
    </button>
  );
});

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral:
    "bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] border-transparent",
  accent:
    "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-ink)] border-transparent",
  primary:
    "bg-[var(--admin-primary)] text-[var(--admin-on-primary)] border-transparent",
  success:
    "bg-[var(--admin-success-soft)] text-[var(--admin-success)] border-transparent",
  warning:
    "bg-[var(--admin-warning-soft)] text-[var(--admin-warning)] border-transparent",
  danger:
    "bg-[var(--admin-danger-soft)] text-[var(--admin-danger)] border-transparent",
  info:
    "bg-[var(--admin-info-soft)] text-[var(--admin-info)] border-transparent",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  icon?: React.ReactNode;
}

export function Badge({ variant = "neutral", dot, icon, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap",
        BADGE_VARIANTS[variant],
        className
      )}
      {...rest}
    >
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />}
      {icon && <span className="flex shrink-0 items-center">{icon}</span>}
      {children}
    </span>
  );
}

export function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[var(--admin-radius-card,18px)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-[var(--admin-border)] px-5 py-4",
        className
      )}
    >
      <div className="min-w-0">
        {title && (
          <h2 className="font-heading text-[14px] font-semibold leading-5 tracking-[-0.01em] text-[var(--admin-text-primary)]">
            {title}
          </h2>
        )}
        {description && (
          <p className="mt-0.5 text-[12px] leading-5 text-[var(--admin-text-muted)]">{description}</p>
        )}
        {children}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({
  flush = false,
  className,
  children,
}: {
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn(flush ? "" : "p-5", className)}>{children}</div>;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  back,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: string;
  actions?: React.ReactNode;
  back?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 flex flex-col flex-wrap gap-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {back}
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--admin-text-muted)]">
              {eyebrow}
            </p>
          )}
          <h1 className="font-heading text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--admin-text-primary)]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[14px] leading-5 text-[var(--admin-text-muted)]">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 sm:ml-auto">{actions}</div>}
    </header>
  );
}

export function Toolbar({
  children,
  actions,
  className,
}: {
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</div>
      {actions && <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
    </div>
  );
}

export interface TabItem {
  value: string;
  label: React.ReactNode;
  count?: number | string;
}

export function Tabs({
  items,
  value,
  onValueChange,
  variant = "underline",
  className,
  ariaLabel = "Tabs",
}: {
  items: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  variant?: "underline" | "segmented";
  className?: string;
  ariaLabel?: string;
}) {
  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "inline-flex items-center gap-1 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] p-1",
          className
        )}
      >
        {items.map((item) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onValueChange(item.value)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)]",
                active
                  ? "bg-[var(--admin-surface)] text-[var(--admin-text-primary)] shadow-[var(--admin-shadow-card)]"
                  : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
              )}
            >
              {item.label}
              {item.count !== undefined && (
                <span className="tabular-nums text-[11px] text-[var(--admin-text-faint)]">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex items-center gap-5 border-b border-[var(--admin-border)]", className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "relative -mb-px inline-flex h-10 items-center gap-1.5 border-b-2 text-[13px] font-medium transition-colors focus-visible:outline-none",
              active
                ? "border-[var(--admin-primary)] text-[var(--admin-text-primary)]"
                : "border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="tabular-nums text-[11px] text-[var(--admin-text-faint)]">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const SegmentedControl = (props: Omit<React.ComponentProps<typeof Tabs>, "variant">) => (
  <Tabs {...props} variant="segmented" />
);

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  action,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex min-h-[116px] flex-col justify-between p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {Icon && <Icon size={15} strokeWidth={1.9} className="shrink-0 text-[var(--admin-text-muted)]" aria-hidden="true" />}
          <span className="text-[13px] font-medium leading-[1.35] text-[var(--admin-text-muted)]">
            {label}
          </span>
        </div>
        {action}
      </div>
      <div className="mt-3">
        <div className="font-heading text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--admin-text-primary)] tabular-nums">
          {value}
        </div>
        {hint && <p className="mt-1 text-[13px] leading-5 text-[var(--admin-text-muted)]">{hint}</p>}
      </div>
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-[6px] bg-[var(--admin-surface-2)]", className)}
      aria-hidden="true"
    />
  );
}

export function FormSection({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-start gap-3 border-b border-[var(--admin-border)] px-5 py-4">
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]">
            <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-[14px] font-semibold leading-5 tracking-[-0.01em] text-[var(--admin-text-primary)]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-[12px] leading-5 text-[var(--admin-text-muted)]">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-4 py-14 text-center",
        className
      )}
    >
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)]">
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <h3 className="font-heading text-[14px] font-semibold leading-5 text-[var(--admin-text-primary)]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-[12px] leading-5 text-[var(--admin-text-muted)]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
