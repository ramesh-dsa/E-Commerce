"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useProducts } from "@/context/ProductsContext";
import { ProductForm } from "@/components/admin/ProductForm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader, iconButtonStyles } from "@/components/admin/ui";

export default function AddProductPage() {
  const { addProduct } = useProducts();
  const router = useRouter();

  return (
    <div>
      <PageHeader
        title="Add product"
        subtitle="The new product will appear on the storefront immediately."
        back={
          <Link href="/admin/products" aria-label="Back to products" className={iconButtonStyles({ variant: "secondary" })}>
            <ArrowLeft size={16} />
          </Link>
        }
      />
      <ProductForm
        onSubmit={(product) => {
          addProduct(product);
          router.push("/admin/products");
        }}
        submitLabel="Add Product"
      />
    </div>
  );
}
