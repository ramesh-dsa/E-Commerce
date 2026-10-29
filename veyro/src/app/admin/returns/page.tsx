"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";
import { useUser } from "@/context/UserContext";

export default function AdminReturnsPage() {
  const { orders } = useUser();
  const returns = (orders || []).filter((o: any) => o.returnRequest);

  return (
    <div>
      <PageHeader title="Returns" subtitle="Review and process return requests" />

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#d2d2d7]">
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Order</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Reason</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-[0.02em] text-[#6e6e73] h-10 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d2d2d7]">
              {returns.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-[13px] text-[#6e6e73] h-16">No return requests</td>
                </tr>
              ) : (
                returns.map((order: any) => (
                  <tr key={order.id} className="hover:bg-[#f5f5f7]">
                    <td className="text-[13px] text-[#1d1d1f] h-[48px] px-4 font-medium">#{order.orderNumber || order.id?.slice(0, 8)}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4">{order.returnRequest?.reason || "-"}</td>
                    <td className="text-[13px] text-[#6e6e73] h-[48px] px-4 capitalize">{order.returnRequest?.status || "pending"}</td>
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
