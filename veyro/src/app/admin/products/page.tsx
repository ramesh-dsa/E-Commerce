"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";
import { Button } from "@/components/admin/ui/Button";
import { Input } from "@/components/admin/ui/Input";
import { useProducts } from "@/context/ProductsContext";
import Link from "next/link";
import { Plus } from "lucide-react";

export default function AdminProductsPage() {
  const { products } = useProducts();

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog"
        action={
          <Link href="/admin/products/add">
            <Button variant="primary" size="md">
              <Plus size={16} />
              Add Product
            </Button>
          </Link>
        }
      />

      <Card padded={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#d2d2d7]">
          <Input placeholder="Search products..." className="max-w-xs" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#d2d2d7]">
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Product</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Category</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Price</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d2d2d7]">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-[13px] text-[#6e6e73] h-16">No products</td>
                </tr>
              ) : (
                products.slice(0, 50).map((product: any) => (
                  <tr key={product.id} className="hover:bg-[#f5f5f7]">
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] px-4 font-medium">{product.name}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4">{product.category}</td>
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] px-4 text-right tabular-nums">₹{product.price}</td>
                    <td className="text-right h-[48px] px-4">
                      <Link href={`/admin/products/${product.id}/edit`}>
                        <Button variant="ghost" size="sm">Edit</Button>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
