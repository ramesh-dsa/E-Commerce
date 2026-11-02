"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useProducts } from "@/context/ProductsContext";
import { useCustomSections } from "@/context/CustomSectionsContext";
import { useRouter } from "next/navigation";
import {
  Pencil,
  Trash2,
  Plus,
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Boxes,
} from "lucide-react";
import { searchProducts, getUnifiedSearchableProducts } from "@/utils/searchEngine";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Input,
  PageHeader,
  StatCard,
  Table,
  TBody,
  TD,
  TH,
  THead,
  Toolbar,
  TR,
  buttonStyles,
  cn,
} from "@/components/admin/ui";

const CATEGORY_OPTIONS = [
  { value: "all", label: "All Categories" },
  { value: "Clothing", label: "Clothing" },
  { value: "Footwear", label: "Footwear" },
  { value: "Watches", label: "Watches" },
];

const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All Inventory" },
  { value: "in_stock", label: "Healthy Stock" },
  { value: "low_stock", label: "Low Stock Alert" },
  { value: "out_of_stock", label: "Out of Stock" },
];

export default function AdminProductsPage() {
  const { products, deleteProduct } = useProducts();
  const { sections } = useCustomSections();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  // Pagination state (default: 10 per page to eliminate excessive vertical scrolling)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allAvailableProducts = useMemo(() => {
    return getUnifiedSearchableProducts(products, sections);
  }, [products, sections]);

  // Operational Metric Calculations with sound e-commerce stock logic
  const stats = useMemo(() => {
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValuation = 0;
    let totalUnits = 0;
    const categoriesSet = new Set<string>();

    allAvailableProducts.forEach((p) => {
      if (p.category) categoriesSet.add(p.category);

      const hasExplicitStock = p.stock !== undefined && p.stock !== null;
      // If stock is defined, use it; otherwise, if marked inStock, default to healthy atelier batch of 40 units
      const stock = hasExplicitStock ? p.stock! : p.inStock !== false ? 40 : 0;
      const isOutOfStock = p.inStock === false || (hasExplicitStock && p.stock === 0);
      const isLowStock = !isOutOfStock && hasExplicitStock && stock <= (p.lowStockThreshold || 25);

      if (isOutOfStock) outOfStockCount++;
      else if (isLowStock) lowStockCount++;

      totalUnits += stock;
      totalValuation += (p.price || 0) * stock;
    });

    return {
      total: allAvailableProducts.length,
      alerts: lowStockCount + outOfStockCount,
      lowStockCount,
      outOfStockCount,
      valuation: totalValuation,
      totalUnits,
      categoriesCount: categoriesSet.size,
    };
  }, [allAvailableProducts]);

  const filtered = useMemo(() => {
    let result = allAvailableProducts;
    if (categoryFilter !== "all") {
      result = result.filter((p) => p.category === categoryFilter);
    }
    if (stockFilter === "in_stock") {
      result = result.filter(
        (p) => p.inStock && (p.stock === undefined || p.stock > (p.lowStockThreshold || 25))
      );
    } else if (stockFilter === "low_stock") {
      result = result.filter(
        (p) =>
          p.stock !== undefined &&
          p.stock > 0 &&
          p.stock <= (p.lowStockThreshold || 25)
      );
    } else if (stockFilter === "out_of_stock") {
      result = result.filter((p) => !p.inStock || p.stock === 0);
    }
    if (search) {
      result = searchProducts(result, search);
    }
    return result;
  }, [allAvailableProducts, search, categoryFilter, stockFilter]);

  // Reset pagination to page 1 whenever search or filter options change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, stockFilter]);

  // Sliced paginated products
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6 pb-16 pt-1 sm:pt-2">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────────────────── */}
      <PageHeader
        eyebrow="Inventory & Merchandise Operations"
        title="Products"
        subtitle={`${allAvailableProducts.length} published products active across atelier collections`}
        actions={
          <Link href="/admin/products/add" className={buttonStyles({ variant: "primary", size: "md" })}>
            <Plus size={16} />
            Add Product
          </Link>
        }
      />

      {/* ── 2. OPERATIONAL METRIC SUMMARY (COHESIVE & UNIFIED) ─────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Catalogue"
          value={stats.total}
          hint={`${stats.categoriesCount} distinct category collections`}
          icon={Package}
        />
        <StatCard
          label="Inventory Health"
          value={
            stats.alerts > 0
              ? `${stats.alerts} Restock ${stats.alerts === 1 ? "Alert" : "Alerts"}`
              : "100% Healthy"
          }
          hint={
            stats.alerts > 0
              ? `${stats.lowStockCount} low stock SKU${stats.lowStockCount === 1 ? "" : "s"} needing reorder`
              : "All catalogue inventory levels optimal"
          }
          icon={AlertTriangle}
        />
        <StatCard
          label="Catalog Valuation"
          value={`₹${stats.valuation.toLocaleString("en-IN")}`}
          hint={`${stats.totalUnits.toLocaleString("en-IN")} units across fulfillment centers`}
          icon={TrendingUp}
        />
      </div>

      {/* ── 3. TOOLBAR & FILTERS ───────────────────────────────────────────── */}
      <Toolbar
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <AdminSelect
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              options={CATEGORY_OPTIONS}
              prefix="Category:"
              className="w-full sm:w-48"
              triggerClassName="h-9 text-[13px]"
              aria-label="Filter products by category"
            />
            <AdminSelect
              value={stockFilter}
              onValueChange={setStockFilter}
              options={STOCK_FILTER_OPTIONS}
              prefix="Inventory:"
              className="w-full sm:w-48"
              triggerClassName="h-9 text-[13px]"
              aria-label="Filter products by inventory health"
            />
          </div>
        }
      >
        <Input
          type="text"
          placeholder="Search by name, ID, tag, or color..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leadingIcon={Search}
          wrapperClassName="min-w-0 flex-1 sm:max-w-md"
          aria-label="Search products"
        />
        <div className="hidden text-xs text-[var(--admin-text-muted)] lg:block tabular-nums">
          Showing <span className="font-semibold text-[var(--admin-text-primary)]">{filtered.length}</span> of{" "}
          {allAvailableProducts.length}
        </div>
      </Toolbar>

      {/* ── 4. PRODUCTS MASTER TABLE WITH PROPORTIONAL ALIGNMENT ───────────── */}
      <div className="overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description={
              search || categoryFilter !== "all" || stockFilter !== "all"
                ? "No products match this search and filter combination. Try resetting filters."
                : "The catalogue is empty. Add the first product to start selling."
            }
            action={
              <Link href="/admin/products/add" className={buttonStyles({ variant: "primary", size: "sm" })}>
                <Plus size={14} />
                Add product
              </Link>
            }
          />
        ) : (
          <Table density="comfortable">
            <THead>
              <TR hover={false}>
                <TH className="w-[340px] pl-5 pr-3">Product</TH>
                <TH className="w-[140px] px-3">Category</TH>
                <TH className="w-[130px] px-3 text-right">Price</TH>
                <TH className="w-[160px] px-3">Stock Status</TH>
                <TH className="w-[120px] px-3 text-center">Badge</TH>
                <TH className="w-[100px] pl-2 pr-5 text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {paginatedProducts.map((product) => {
                const outOfStock = !product.inStock || product.stock === 0;
                const lowStock =
                  product.stock !== undefined &&
                  product.stock > 0 &&
                  product.stock <= (product.lowStockThreshold || 25);

                return (
                  <TR key={product.id} className="hover:bg-[var(--admin-surface-hover)] transition-colors">
                    {/* 1. Product (Proportional width, tight image & title spacing) */}
                    <TD className="w-[340px] pl-5 pr-3 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
                          {product.imageUrl.startsWith("data:") ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Image src={product.imageUrl} alt="" fill className="object-cover" sizes="40px" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[240px]">
                          <div className="truncate text-[13px] font-semibold leading-snug text-[var(--admin-text-primary)]">
                            {product.name}
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[var(--admin-text-muted)]">
                            {product.id}
                          </div>
                        </div>
                      </div>
                    </TD>

                    {/* 2. Category */}
                    <TD className="w-[140px] px-3 align-middle">
                      <span className="inline-flex items-center rounded-[6px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--admin-text-muted)]">
                        {product.subcategoryTag || product.category}
                      </span>
                    </TD>

                    {/* 3. Price */}
                    <TD className="w-[130px] px-3 text-right align-middle">
                      <div className="font-heading font-semibold tabular-nums text-[13px] text-[var(--admin-text-primary)]">
                        ₹{product.price.toLocaleString("en-IN")}
                      </div>
                      {product.originalPrice && (
                        <div className="text-[11px] tabular-nums text-[var(--admin-text-faint)] line-through">
                          ₹{product.originalPrice.toLocaleString("en-IN")}
                        </div>
                      )}
                    </TD>

                    {/* 4. Stock Status */}
                    <TD className="w-[160px] px-3 align-middle">
                      <div className="flex flex-col gap-0.5">
                        <Badge variant={outOfStock ? "danger" : lowStock ? "warning" : "success"} dot>
                          {outOfStock
                            ? "Out of stock"
                            : lowStock
                            ? `Low stock (${product.stock})`
                            : product.stock !== undefined
                            ? `${product.stock} in stock`
                            : "In stock"}
                        </Badge>
                        {!outOfStock && (
                          <span className="pl-1 text-[10px] tabular-nums text-[var(--admin-text-faint)]">
                            {product.sizes?.length ? `${product.sizes.length} sizes available` : "Ready"}
                          </span>
                        )}
                      </div>
                    </TD>

                    {/* 5. Badge */}
                    <TD className="w-[120px] px-3 text-center align-middle">
                      {product.badge ? (
                        <Badge
                          variant={
                            product.badge === "SALE"
                              ? "danger"
                              : product.badge === "LIMITED"
                              ? "warning"
                              : product.badge === "NEW"
                              ? "info"
                              : "neutral"
                          }
                        >
                          {product.badge}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-[var(--admin-text-faint)]">—</span>
                      )}
                    </TD>

                    {/* 6. Actions */}
                    <TD className="w-[100px] pl-2 pr-5 text-right align-middle">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          aria-label={`Edit ${product.name}`}
                          onClick={() => router.push(`/admin/products/${product.id}/edit`)}
                          size="sm"
                          variant="ghost"
                          title="Edit Product"
                          className="cursor-pointer"
                        >
                          <Pencil size={14} />
                        </IconButton>
                        <IconButton
                          aria-label={`Delete ${product.name}`}
                          variant="danger"
                          size="sm"
                          onClick={() => setPendingDelete({ id: product.id, name: product.name })}
                          title="Delete Product"
                          className="cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </IconButton>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}

        {/* ── 5. INTEGRATED TABLE FOOTER & PAGINATION ─────────────────────── */}
        {filtered.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-2)]/60 px-5 py-3 text-xs">
            <div className="text-[var(--admin-text-muted)]">
              Showing{" "}
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {(currentPage - 1) * pageSize + 1}
              </span>
              –
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {Math.min(currentPage * pageSize, filtered.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[var(--admin-text-primary)] tabular-nums">
                {filtered.length}
              </span>{" "}
              products
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
                <span className="text-[11px]">Rows per page:</span>
                <select
                  value={pageSize.toString()}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--admin-text-primary)] focus:outline-hidden cursor-pointer"
                  aria-label="Rows per page"
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="36">36</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    aria-label="Previous Page"
                  >
                    <ChevronLeft size={13} />
                  </button>

                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNum = i + 1;
                    const isActive = currentPage === pageNum;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={cn(
                          "inline-flex h-7 min-w-7 px-1.5 items-center justify-center rounded-[6px] border text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                          isActive
                            ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white"
                            : "border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)]"
                        )}
                        aria-label={`Page ${pageNum}`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-hover)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    aria-label="Next Page"
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete product"
        description={
          pendingDelete
            ? `Delete "${pendingDelete.name}"? This will remove it from all store listings immediately.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteProduct(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
