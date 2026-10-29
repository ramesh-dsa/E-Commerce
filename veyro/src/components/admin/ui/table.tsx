"use client";

import React from "react";
import { cn } from "./cn";

export type TableDensity = "comfortable" | "compact" | "roomy";

const DensityContext = React.createContext<TableDensity>("comfortable");

export function Table({
  density = "comfortable",
  className,
  children,
  ...rest
}: React.TableHTMLAttributes<HTMLTableElement> & { density?: TableDensity }) {
  return (
    <div className="w-full overflow-x-auto admin-scroll">
      <table className={cn("w-full border-collapse text-[13px]", className)} {...rest}>
        <DensityContext.Provider value={density}>{children}</DensityContext.Provider>
      </table>
    </div>
  );
}

export function THead({ className, children, ...rest }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("border-b border-[var(--admin-border)] bg-[var(--admin-surface-2)]", className)}
      {...rest}
    >
      {children}
    </thead>
  );
}

export function TBody({ className, children, ...rest }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={className} {...rest}>
      {children}
    </tbody>
  );
}

export function TR({
  hover = true,
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLTableRowElement> & { hover?: boolean }) {
  return (
    <tr
      className={cn(
        "border-b border-[var(--admin-border)] transition-colors last:border-0",
        hover && "hover:bg-[var(--admin-surface-hover)]",
        className
      )}
      {...rest}
    >
      {children}
    </tr>
  );
}

export function TH({
  className,
  children,
  ...rest
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  const density = React.useContext(DensityContext);
  return (
    <th
      className={cn(
        "whitespace-nowrap text-left text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--admin-text-primary)]/80 select-none",
        density === "compact" ? "h-9 px-3" : density === "roomy" ? "h-12 px-5" : "h-11 px-4",
        className
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TD({
  className,
  children,
  ...rest
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  const density = React.useContext(DensityContext);
  return (
    <td
      className={cn(
        "text-[13px] leading-[1.35] text-[var(--admin-text-primary)] align-middle",
        density === "compact" ? "h-9 px-3 py-1.5" : density === "roomy" ? "h-14 px-5 py-2.5" : "h-11 px-4 py-2",
        className
      )}
      {...rest}
    >
      {children}
    </td>
  );
}
