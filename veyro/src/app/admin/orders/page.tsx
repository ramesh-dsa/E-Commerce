"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";
import { Input } from "@/components/admin/ui/Input";
import { useUser } from "@/context/UserContext";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function AdminOrdersPage() {
  const { orders } = useUser();

  return (
    <div>
      <PageHeader title="Orders" subtitle="Track and manage customer orders" />

      <Card padded={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#d2d2d7]">
          <Input placeholder="Search orders..." className="max-w-xs" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#d2d2d7]">
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Order</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Customer</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Date</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Status</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d2d2d7]">
              {(orders || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-[13px] text-[#6e6e73] h-16">No orders</td>
                </tr>
              ) : (
                (orders || []).map((order: any) => (
                  <tr key={order.id} className="hover:bg-[#f5f5f7]">
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] px-4 font-medium">#{order.orderNumber || order.id?.slice(0, 8)}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4">{order.shippingAddress?.fullName || order.customerName || "-"}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4">{order.date ? new Date(order.date).toLocaleDateString() : (order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "-")}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4 capitalize">{order.status || "pending"}</td>
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] px-4 text-right tabular-nums">{formatCurrency(order.total || 0)}</td>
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
