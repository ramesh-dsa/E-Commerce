"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";

export default function EditProductPage() {
  return (
    <div>
      <PageHeader title="Edit Product" subtitle="Update product details" />
      <Card>
        <p className="text-[13px] text-[#6e6e73]">Product edit form.</p>
      </Card>
    </div>
  );
}
