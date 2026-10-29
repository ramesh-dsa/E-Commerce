"use client";

import React from "react";
import { useRouter, useParams } from "next/navigation";
import { useProducts } from "@/context/ProductsContext";
import { ProductForm } from "@/components/admin/ProductForm";
import { ArrowLeft, PackageSearch } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader, buttonStyles, iconButtonStyles } from "@/components/admin/ui";

export default function EditProductPage() {
  const { getProductById, updateProduct } = useProducts();
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const product = getProductById(productId);

  if (!product) {
    return (
      <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-shadow-card)]">
        <EmptyState
          icon={PackageSearch}
          title="Product not found"
          description={`Product with ID "${productId}" does not exist or was deleted.`}
          action={
            <Link href="/admin/products" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <ArrowLeft size={14} />
              Back to products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Edit product"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-[var(--admin-text-primary)]">{product.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[12px]">{product.id}</span>
          </span>
        }
        back={
          <Link href="/admin/products" aria-label="Back to products" className={iconButtonStyles({ variant: "secondary" })}>
            <ArrowLeft size={16} />
          </Link>
        }
      />
      <ProductForm
        product={product}
        onSubmit={(updatedProduct) => {
          updateProduct(productId, updatedProduct);
          router.push("/admin/products");
        }}
        submitLabel="Save Changes"
      />
    </div>
  );
}
