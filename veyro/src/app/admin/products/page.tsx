"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useProducts } from "@/context/ProductsContext";
import { useCustomSections } from "@/context/CustomSectionsContext";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Search, Package, AlertTriangle, TrendingUp, Filter } from "lucide-react";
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
} from "@/components/admin/ui";

const CATEGORY_OPTIONS = [
  { value: "all", label: "All Categories" },
  { value: "Clothing", label: "Clothing" },
  { value: "Footwear", label: "Footwear" },
  { value: "Watches", label: "Watches" },
];

const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All Inventory" },
  { value: "in_stock", label: "Healthy Stock (10+)" },
  { value: "low_stock", label: "Low Stock (≤10)" },
  { value: "out_of_stock", label: "Out of Stock (0)" },
];

export default function AdminProductsPage() {
  const { products, deleteProduct } = useProducts();
  const { sections } = useCustomSections();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  const allAvailableProducts = useMemo(() => {
    return getUnifiedSearchableProducts(products, sections);
  }, [products, sections]);

  const stats = useMemo(() => {
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValuation = 0;

    allAvailableProducts.forEach((p) => {
      const stock = p.stock ?? 0;
      const isOutOfStock = !p.inStock || stock === 0;
      const isLowStock = stock > 0 && stock <= (p.lowStockThreshold || 10);

      if (isOutOfStock) outOfStockCount++;
      else if (isLowStock) lowStockCount++;

      totalValuation += (p.price || 0) * stock;
    });

    return {
      total: allAvailableProducts.length,
      alerts: lowStockCount + outOfStockCount,
      valuation: totalValuation,
    };
  }, [allAvailableProducts]);

  const filtered = useMemo(() => {
    let result = allAvailableProducts;
    if (categoryFilter !== "all") {
      result = result.filter((p) => p.category === categoryFilter);
    }
    if (stockFilter === "in_stock") {
      result = result.filter((p) => p.inStock && (p.stock ?? 0) > (p.lowStockThreshold || 10));
    } else if (stockFilter === "low_stock") {
      result = result.filter((p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= (p.lowStockThreshold || 10));
    } else if (stockFilter === "out_of_stock") {
      result = result.filter((p) => !p.inStock || (p.stock ?? 0) === 0);
    }
    if (search) {
      result = searchProducts(result, search);
    }
    return result;
  }, [allAvailableProducts, search, categoryFilter, stockFilter]);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${allAvailableProducts.length} published products across catalogue`}
        actions={
          <Link href="/admin/products/add" className={buttonStyles({ variant: "primary", size: "md" })}>
            <Plus size={16} />
            Add Product
          </Link>
        }
      />

      {/* ── Operational Metric Summary ── */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Active Catalogue"
          value={stats.total}
          hint="Total published SKUs"
          icon={Package}
        />
        <StatCard
          label="Inventory Alerts"
          value={stats.alerts}
          hint={stats.alerts > 0 ? "Items need restocking attention" : "All SKUs healthy"}
          icon={AlertTriangle}
          className={stats.alerts > 0 ? "border-[var(--admin-warning)]/40 bg-[var(--admin-warning-soft)]/20" : undefined}
        />
        <StatCard
          label="Catalog Valuation"
          value={`₹${stats.valuation.toLocaleString("en-IN")}`}
          hint="Aggregate physical stock value"
          icon={TrendingUp}
        />
      </div>

      <Toolbar
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <AdminSelect
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              options={CATEGORY_OPTIONS}
              className="w-full sm:w-44"
              triggerClassName="h-9 text-[13px]"
              aria-label="Filter products by category"
            />
            <AdminSelect
              value={stockFilter}
              onValueChange={setStockFilter}
              options={STOCK_FILTER_OPTIONS}
              className="w-full sm:w-44"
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
          Showing <span className="font-semibold text-[var(--admin-text-primary)]">{filtered.length}</span> of {allAvailableProducts.length}
        </div>
      </Toolbar>

      <div className="overflow-hidden rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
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
                <TH className="w-full pl-4 pr-2 sm:pl-5">Product</TH>
                <TH className="hidden px-3 md:table-cell">Category</TH>
                <TH className="px-3 text-right">Price</TH>
                <TH className="hidden px-3 sm:table-cell">Stock</TH>
                <TH className="hidden px-3 xl:table-cell">Badge</TH>
                <TH className="pl-2 pr-4 text-right sm:pr-5">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((product) => {
                const outOfStock = !product.inStock || product.stock === 0;
                const lowStock =
                  product.stock !== undefined &&
                  product.stock > 0 &&
                  product.stock <= (product.lowStockThreshold || 10);
                return (
                  <TR key={product.id}>
                    <TD className="w-full pl-4 pr-2 sm:pl-5">
                      <div className="flex items-center gap-3 sm:gap-3.5">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)]">
                          {product.imageUrl.startsWith("data:") ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Image src={product.imageUrl} alt="" fill className="object-cover" sizes="40px" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[140px] sm:max-w-none">
                          <div className="line-clamp-1 text-[13px] font-semibold leading-snug text-[var(--admin-text-primary)]">
                            {product.name}
                          </div>
                          <div className="mt-0.5 hidden text-[11px] font-mono tabular-nums text-[var(--admin-text-faint)] sm:block">{product.id}</div>
                        </div>
                      </div>
                    </TD>
                    <TD className="hidden px-3 md:table-cell">
                      <Badge variant="neutral">{product.subcategoryTag || product.category}</Badge>
                    </TD>
                    <TD className="px-3 text-right">
                      <div className="font-heading font-semibold tabular-nums text-[13px] text-[var(--admin-text-primary)]">₹{product.price.toLocaleString("en-IN")}</div>
                      {product.originalPrice && (
                        <div className="text-[11px] tabular-nums text-[var(--admin-text-faint)] line-through">
                          ₹{product.originalPrice.toLocaleString("en-IN")}
                        </div>
                      )}
                    </TD>
                    <TD className="hidden px-3 sm:table-cell">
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
                            {product.sizes?.length ? `${product.sizes.length} sizes` : "Ready"}
                          </span>
                        )}
                      </div>
                    </TD>
                    <TD className="hidden px-3 xl:table-cell">
                      {product.badge && <Badge variant={product.badge === "SALE" ? "danger" : product.badge === "LIMITED" ? "warning" : product.badge === "NEW" ? "info" : "neutral"}>{product.badge}</Badge>}
                    </TD>
                    <TD className="pl-2 pr-4 text-right sm:pr-5">
                      <div className="flex items-center justify-end gap-1 sm:gap-1.5">
                        <IconButton
                          aria-label={`Edit ${product.name}`}
                          onClick={() => router.push(`/admin/products/${product.id}/edit`)}
                        >
                          <Pencil size={15} />
                        </IconButton>
                        <IconButton
                          aria-label={`Delete ${product.name}`}
                          variant="danger"
                          onClick={() => setPendingDelete({ id: product.id, name: product.name })}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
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
