"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";
import { Button } from "@/components/admin/ui/Button";
import { useUser } from "@/context/UserContext";
import { useProducts } from "@/context/ProductsContext";
import { IndianRupee, ShoppingCart, Package, RotateCcw } from "lucide-react";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function AdminDashboardPage() {
  const { orders } = useUser();
  const { products } = useProducts();

  const totalRevenue = (orders || []).reduce((sum, o: any) => sum + (o.total || o.totalAmount || 0), 0);
  const totalOrders = (orders || []).length;
  const totalProducts = (products || []).length;
  const pendingReturns = (orders || []).filter((o: any) => o.returnRequest?.status === "pending").length;

  const stats = [
    { label: "Revenue", value: formatCurrency(totalRevenue), icon: IndianRupee },
    { label: "Orders", value: totalOrders.toLocaleString(), icon: ShoppingCart },
    { label: "Products", value: totalProducts.toLocaleString(), icon: Package },
    { label: "Pending Returns", value: pendingReturns.toLocaleString(), icon: RotateCcw },
  ];

  const recentOrders = (orders || []).slice(0, 5);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of your store performance" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] text-[#6e6e73]">{stat.label}</p>
                <p className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f] mt-1 tabular-nums">{stat.value}</p>
              </div>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[#1d1d1f]">
                <stat.icon size={18} strokeWidth={1.7} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">Recent Orders</h3>
            <p className="text-[13px] text-[#6e6e73] mt-1">Latest customer orders</p>
          </div>
          <Button variant="secondary" size="sm">View All</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#d2d2d7]">
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-0">Order</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Customer</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Status</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-0">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d2d2d7]">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-[13px] text-[#6e6e73] h-16">No orders yet</td>
                </tr>
              ) : (
                recentOrders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-[#f5f5f7]">
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] pr-4 font-medium">#{order.orderNumber || order.id?.slice(0, 8)}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4">{order.customerName || order.shippingAddress?.fullName || order.email || "-"}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4 capitalize">{order.status || "pending"}</td>
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] text-right tabular-nums">{formatCurrency(order.total || order.totalAmount || 0)}</td>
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
