"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { cn } from "./cn";

export const inputStyles = ({ invalid = false, className }: { invalid?: boolean; className?: string } = {}) =>
  cn(
    "h-9 w-full rounded-[8px] border bg-[var(--admin-surface)] px-3 text-[13px] text-[var(--admin-text-primary)]",
    "placeholder:text-[var(--admin-text-muted)] transition-[border-color,box-shadow]",
    "focus:outline-none focus:border-[var(--admin-primary)] focus:shadow-[var(--admin-focus-ring)]",
    "disabled:cursor-not-allowed disabled:bg-[var(--admin-surface-2)] disabled:opacity-60",
    invalid ? "border-[var(--admin-danger)]" : "border-[var(--admin-border-strong)]",
    className
  );

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leadingIcon?: LucideIcon;
  prefixText?: React.ReactNode;
  inputSize?: "sm" | "md";
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, leadingIcon: LeadingIcon, prefixText, inputSize = "md", className, wrapperClassName, ...rest },
  ref
) {
  const field = (
    <input
      ref={ref}
      className={cn(
        inputStyles({ invalid, className }),
        inputSize === "sm" && "h-8 text-xs",
        LeadingIcon && "pl-9",
        prefixText && "pl-8"
      )}
      {...rest}
    />
  );

  if (!LeadingIcon && !prefixText) return field;

  return (
    <div className={cn("relative", wrapperClassName)}>
      {LeadingIcon && (
        <LeadingIcon
          size={15}
          strokeWidth={1.9}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]"
          aria-hidden="true"
        />
      )}
      {prefixText && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-[var(--admin-text-muted)]">
          {prefixText}
        </span>
      )}
      {field}
    </div>
  );
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid = false, className, ...rest },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-[88px] w-full resize-y rounded-[8px] border bg-[var(--admin-surface)] px-3 py-2 text-[13px] leading-5 text-[var(--admin-text-primary)]",
        "placeholder:text-[var(--admin-text-faint)] transition-[border-color,box-shadow]",
        "focus:outline-none focus:border-[var(--admin-primary)] focus:shadow-[var(--admin-focus-ring)]",
        "disabled:cursor-not-allowed disabled:bg-[var(--admin-surface-2)] disabled:opacity-60",
        invalid ? "border-[var(--admin-danger)]" : "border-[var(--admin-border-strong)]",
        className
      )}
      {...rest}
    />
  );
});

export interface FieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({ label, hint, error, required, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-[12px] font-medium text-[var(--admin-text-muted)]"
        >
          {label}
          {required && <span className="ml-0.5 text-[var(--admin-danger)]" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[11px] leading-4 text-[var(--admin-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-4 text-[var(--admin-text-faint)]">{hint}</p>
      ) : null}
    </div>
  );
}

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, className, id, ...rest },
  ref
) {
  const generatedId = React.useId();
  const checkboxId = id ?? generatedId;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        ref={ref}
        id={checkboxId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[4px] border-[var(--admin-border-strong)] accent-[var(--admin-primary)] focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)]"
        {...rest}
      />
      {(label || hint) && (
        <div className="min-w-0">
          {label && (
            <label htmlFor={checkboxId} className="cursor-pointer text-[13px] leading-5 text-[var(--admin-text-primary)]">
              {label}
            </label>
          )}
          {hint && <p className="text-[11px] leading-4 text-[var(--admin-text-muted)]">{hint}</p>}
        </div>
      )}
    </div>
  );
});

export interface ToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
}

export function Toggle({
  checked,
  onCheckedChange,
  label,
  hint,
  disabled,
  id,
  className,
  "aria-label": ariaLabel,
}: ToggleProps) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
          "focus-visible:outline-none focus-visible:shadow-[var(--admin-focus-ring)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-[var(--admin-primary)] bg-[var(--admin-primary)]"
            : "border-[var(--admin-border-strong)] bg-[var(--admin-surface-2)]"
        )}
      >
        <span
          className={cn(
            "pointer-events-none block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          )}
        />
      </button>
      {(label || hint) && (
        <div className="min-w-0">
          {label && (
            <label htmlFor={id} className="text-[13px] leading-5 text-[var(--admin-text-primary)]">
              {label}
            </label>
          )}
          {hint && <p className="text-[11px] leading-4 text-[var(--admin-text-muted)]">{hint}</p>}
        </div>
      )}
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: SelectOption[];
  placeholder?: string;
  invalid?: boolean;
  inputSize?: "sm" | "md";
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, invalid = false, inputSize = "md", className, ...rest },
  ref
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          "h-9 w-full appearance-none rounded-[8px] border bg-[var(--admin-surface)] pl-3 pr-8 text-[13px] text-[var(--admin-text-primary)]",
          "transition-[border-color,box-shadow] focus:outline-none focus:border-[var(--admin-primary)] focus:shadow-[var(--admin-focus-ring)]",
          "disabled:cursor-not-allowed disabled:bg-[var(--admin-surface-2)] disabled:opacity-60",
          invalid ? "border-[var(--admin-danger)]" : "border-[var(--admin-border-strong)]",
          inputSize === "sm" && "h-8 text-xs",
          className
        )}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]"
        aria-hidden="true"
      />
    </div>
  );
});
