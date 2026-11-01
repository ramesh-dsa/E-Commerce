"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  MoreHorizontal,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Sliders,
  Download,
  Package,
} from "lucide-react";
import { CountUp } from "@/components/admin/motion";
import { cn } from "@/components/admin/ui";
import type { TopProductItem } from "@/types/admin";

export interface BestSellingProductsTableProps {
  products: TopProductItem[];
  onSelectProduct?: (product: TopProductItem) => void;
  onExportCSV?: () => void;
  onViewAll?: () => void;
  currencyPrefix?: string;
  className?: string;
}

type SortField = "revenue" | "soldCount" | "name" | "rating";
type SortOrder = "asc" | "desc";

export function BestSellingProductsTable({
  products = [],
  onSelectProduct,
  onExportCSV,
  onViewAll,
  currencyPrefix = "$",
  className,
}: BestSellingProductsTableProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("revenue");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Filter and sort items
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== "all") {
      list = list.filter((p) => p.category.toLowerCase().includes(selectedCategory.toLowerCase()));
    }

    list.sort((a, b) => {
      let comparison = 0;
      if (sortField === "revenue") comparison = a.revenue - b.revenue;
      else if (sortField === "soldCount") comparison = a.soldCount - b.soldCount;
      else if (sortField === "rating") comparison = (a.rating || 5.0) - (b.rating || 5.0);
      else if (sortField === "name") comparison = a.name.localeCompare(b.name);

      return sortOrder === "desc" ? -comparison : comparison;
    });

    return list;
  }, [products, selectedCategory, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "desc" ? "asc" : "desc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const categories = [
    { key: "all", label: "All Items" },
    { key: "t-shirts", label: "Apparel" },
    { key: "shoes", label: "Footwear" },
    { key: "watches", label: "Watches" },
  ];

  return (
    <div
      className={cn(
        "rounded-[20px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs flex flex-col overflow-hidden transition-all duration-200",
        className
      )}
    >
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. TABLE HEADER & CATEGORY FILTER BAR                               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="p-6 sm:p-7 pb-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--admin-text-primary)] leading-tight tracking-tight">
            Best Selling Products
          </h2>
          <p className="text-[12.5px] text-[var(--admin-text-muted)] mt-1">
            Top revenue-generating catalog items across active sales channels
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          {/* Category Filter Capsule */}
          <div
            className="inline-flex items-center rounded-[9px] bg-[var(--admin-surface-2)] p-1 border border-[var(--admin-border)] text-xs font-semibold"
            role="group"
            aria-label="Filter products by category"
          >
            {categories.map((c) => {
              const isActive = selectedCategory === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setSelectedCategory(c.key)}
                  className={cn(
                    "cursor-pointer rounded-[7px] px-3 py-1.5 text-[11.5px] transition-all",
                    isActive
                      ? "bg-[var(--admin-surface)] font-bold text-[var(--admin-primary)] shadow-xs"
                      : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] font-medium"
                  )}
                  aria-pressed={isActive}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* Action Menu (CSV Export & View All) */}
          <div className="flex items-center gap-1.5">
            {onExportCSV && (
              <button
                type="button"
                onClick={onExportCSV}
                className="cursor-pointer p-2 rounded-[9px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors"
                title="Export catalog CSV"
                aria-label="Export products CSV"
              >
                <Download size={14} />
              </button>
            )}

            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="cursor-pointer text-[12.5px] font-semibold text-[var(--admin-primary)] hover:underline px-2.5 py-1.5"
              >
                View all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. DATA TABLE (MATCHING FRAME 04 COLUMNS)                           */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto min-h-[300px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-canvas)]/50 text-[11px] uppercase tracking-wider text-[var(--admin-text-muted)] font-semibold select-none">
              {/* ID / SKU Column */}
              <th scope="col" className="py-3 px-5 sm:px-6 w-[110px]">
                ID
              </th>

              {/* NAME Column */}
              <th scope="col" className="py-3 px-4 min-w-[220px]">
                <button
                  type="button"
                  onClick={() => handleSort("name")}
                  className="flex items-center gap-1 font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                >
                  <span>Name</span>
                  {sortField === "name" ? (
                    sortOrder === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                  ) : (
                    <ArrowUpDown size={11} className="opacity-40" />
                  )}
                </button>
              </th>

              {/* SOLD Column */}
              <th scope="col" className="py-3 px-4 text-left w-[130px]">
                <button
                  type="button"
                  onClick={() => handleSort("soldCount")}
                  className="flex items-center gap-1 font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                >
                  <span>Sold</span>
                  {sortField === "soldCount" ? (
                    sortOrder === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                  ) : (
                    <ArrowUpDown size={11} className="opacity-40" />
                  )}
                </button>
              </th>

              {/* REVENUE Column */}
              <th scope="col" className="py-3 px-4 text-left w-[140px]">
                <button
                  type="button"
                  onClick={() => handleSort("revenue")}
                  className="flex items-center gap-1 font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                >
                  <span>Revenue</span>
                  {sortField === "revenue" ? (
                    sortOrder === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                  ) : (
                    <ArrowUpDown size={11} className="opacity-40" />
                  )}
                </button>
              </th>

              {/* RATING Column */}
              <th scope="col" className="py-3 px-4 text-left w-[110px]">
                <button
                  type="button"
                  onClick={() => handleSort("rating")}
                  className="flex items-center gap-1 font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                >
                  <span>Rating</span>
                  {sortField === "rating" ? (
                    sortOrder === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                  ) : (
                    <ArrowUpDown size={11} className="opacity-40" />
                  )}
                </button>
              </th>

              {/* ACTION MENU Column */}
              <th scope="col" className="py-3 px-4 text-right w-[60px]">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--admin-border)] text-xs">
            {filteredProducts.slice(0, 6).map((product) => {
              const isMenuOpen = activeMenuId === product.id;
              const displayId = product.sku
                ? `#${product.sku.replace("VY-", "83")}`
                : `#8300${product.rank || 1}`;

              return (
                <tr
                  key={product.id}
                  onClick={() => onSelectProduct?.(product)}
                  className="group hover:bg-[var(--admin-surface-2)]/60 transition-colors cursor-pointer select-none"
                >
                  {/* 1. ID / SKU */}
                  <td className="py-4 px-5 sm:px-6 font-mono text-[11.5px] text-[var(--admin-text-muted)] font-medium">
                    {displayId}
                  </td>

                  {/* 2. NAME (THUMBNAIL + TITLE + SUBTITLE) */}
                  <td className="py-4 px-4 min-w-[240px]">
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
                        {product.imageUrl ? (
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            sizes="44px"
                            className="object-cover"
                            unoptimized={product.imageUrl.startsWith("data:") || product.imageUrl.startsWith("http")}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--admin-text-faint)]">
                            <Package size={17} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-[13.5px] text-[var(--admin-text-primary)] group-hover:text-[var(--admin-primary)] transition-colors">
                          {product.name}
                        </div>
                        <div className="truncate text-[11.5px] text-[var(--admin-text-muted)] mt-0.5">
                          {product.category}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* 3. SOLD (UNITS) */}
                  <td className="py-4 px-4 font-bold text-[13.5px] text-[var(--admin-text-primary)] tabular-nums whitespace-nowrap">
                    <CountUp value={product.soldCount} />
                    <span className="text-[11.5px] font-normal text-[var(--admin-text-muted)] ml-1">
                      sold
                    </span>
                  </td>

                  {/* 4. REVENUE (GREEN PILL / BADGE) */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12.5px] font-bold text-emerald-700 border border-emerald-200/60 tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>
                        {currencyPrefix}
                        {product.revenue.toLocaleString("en-US")}
                      </span>
                    </span>
                  </td>

                  {/* 5. RATING (★ 5.0) */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      <span className="font-bold text-[12.5px] text-[var(--admin-text-primary)] tabular-nums">
                        {(product.rating || 5.0).toFixed(1)}
                      </span>
                    </div>
                  </td>

                  {/* 6. ACTION (•••) */}
                  <td className="py-4 px-4 text-right relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setActiveMenuId(isMenuOpen ? null : product.id)}
                      className="p-1.5 rounded-[7px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                      aria-label={`Actions for ${product.name}`}
                    >
                      <MoreHorizontal size={15} />
                    </button>

                    {/* Popover Action Menu */}
                    {isMenuOpen && (
                      <div className="absolute right-4 top-10 z-30 w-44 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150 text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onSelectProduct?.(product);
                          }}
                          className="w-full flex items-center gap-2 rounded-[7px] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          <Sliders size={13} className="text-[var(--admin-primary)]" />
                          <span>Performance analytics</span>
                        </button>

                        <Link
                          href={`/product/${product.slug}`}
                          target="_blank"
                          onClick={() => setActiveMenuId(null)}
                          className="w-full flex items-center gap-2 rounded-[7px] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-2)] transition-colors cursor-pointer"
                        >
                          <ExternalLink size={13} className="text-slate-400" />
                          <span>View on storefront</span>
                        </Link>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. TABLE FOOTER STATUS STRIP                                        */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="p-3.5 px-5 sm:px-6 bg-[var(--admin-canvas)]/60 border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
        <span className="font-medium">
          Showing top {Math.min(6, filteredProducts.length)} of {filteredProducts.length} best sellers
        </span>
        <span className="text-[11px] text-[var(--admin-text-faint)]">
          Real-time transactional sync
        </span>
      </div>
    </div>
  );
}

export default BestSellingProductsTable;
