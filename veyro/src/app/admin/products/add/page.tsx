"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";

export default function AddProductPage() {
  return (
    <div>
      <PageHeader title="Add Product" subtitle="Create a new product" />
      <Card>
        <p className="text-[13px] text-[#6e6e73]">Product creation form.</p>
      </Card>
    </div>
  );
}
