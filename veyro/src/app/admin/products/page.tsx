"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useProducts } from "@/context/ProductsContext";
import { useCustomSections } from "@/context/CustomSectionsContext";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Search, Package } from "lucide-react";
import { searchProducts, getUnifiedSearchableProducts } from "@/utils/searchEngine";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Input,
  PageHeader,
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

export default function AdminProductsPage() {
  const { products, deleteProduct } = useProducts();
  const { sections } = useCustomSections();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  const allAvailableProducts = useMemo(() => {
    return getUnifiedSearchableProducts(products, sections);
  }, [products, sections]);

  const filtered = useMemo(() => {
    let result = allAvailableProducts;
    if (categoryFilter !== "all") {
      result = result.filter((p) => p.category === categoryFilter);
    }
    if (search) {
      result = searchProducts(result, search);
    }
    return result;
  }, [allAvailableProducts, search, categoryFilter]);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${products.length} total products`}
        actions={
          <Link href="/admin/products/add" className={buttonStyles({ variant: "primary", size: "md" })}>
            <Plus size={16} />
            Add Product
          </Link>
        }
      />

      <Toolbar
        actions={
          <AdminSelect
            value={categoryFilter}
            onValueChange={setCategoryFilter}
            options={CATEGORY_OPTIONS}
            className="w-full sm:w-48"
            triggerClassName="h-9 text-[13px]"
            aria-label="Filter products by category"
          />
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
      </Toolbar>

      <div className="overflow-hidden rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description={
              search || categoryFilter !== "all"
                ? "No products match this search and filter combination. Try a broader term."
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
          <Table density="roomy">
            <THead>
              <TR hover={false}>
                <TH className="w-full px-2 sm:px-5">Product</TH>
                <TH className="hidden md:table-cell">Category</TH>
                <TH className="px-2 sm:px-5">Price</TH>
                <TH className="hidden sm:table-cell">Stock</TH>
                <TH className="hidden xl:table-cell">Badge</TH>
                <TH className="px-2 text-right sm:px-5">Actions</TH>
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
                    <TD className="w-full px-2 sm:px-5">
                      <div className="flex items-center gap-2.5 sm:gap-3.5">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-surface-2)] sm:h-12 sm:w-12">
                          {product.imageUrl.startsWith("data:") ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Image src={product.imageUrl} alt="" fill className="object-cover" sizes="48px" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[112px] sm:max-w-none">
                          <div className="line-clamp-2 max-w-[124px] text-[14px] font-medium leading-snug text-[var(--admin-text-primary)] sm:max-w-none xl:line-clamp-1">
                            {product.name}
                          </div>
                          <div className="mt-0.5 hidden text-[11px] tabular-nums text-[var(--admin-text-faint)] sm:block">{product.id}</div>
                        </div>
                      </div>
                    </TD>
                    <TD className="hidden md:table-cell">
                      <Badge variant="neutral">{product.subcategoryTag}</Badge>
                    </TD>
                    <TD className="px-2 sm:px-5">
                      <div className="font-medium tabular-nums">₹{product.price.toLocaleString("en-IN")}</div>
                      {product.originalPrice && (
                        <div className="text-[11px] tabular-nums text-[var(--admin-text-faint)] line-through">
                          ₹{product.originalPrice.toLocaleString("en-IN")}
                        </div>
                      )}
                    </TD>
                    <TD className="hidden sm:table-cell">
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
                          <span className="pl-1 text-[11px] text-[var(--admin-text-faint)]">
                            {product.sizes?.length ? `${product.sizes.length} sizes` : "Ready"}
                          </span>
                        )}
                      </div>
                    </TD>
                    <TD className="hidden xl:table-cell">
                      {product.badge && <Badge variant={product.badge === "SALE" ? "danger" : product.badge === "LIMITED" ? "warning" : product.badge === "NEW" ? "info" : "neutral"}>{product.badge}</Badge>}
                    </TD>
                    <TD className="px-2 text-right sm:px-5">
                      <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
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
