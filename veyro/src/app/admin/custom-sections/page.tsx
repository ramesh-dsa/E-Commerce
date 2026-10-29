"use client";

import React from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";
import { Button } from "@/components/admin/ui/Button";
import { Plus } from "lucide-react";

export default function AdminCustomSectionsPage() {
  return (
    <div>
      <PageHeader
        title="Custom Sections"
        subtitle="Manage homepage promotional sections"
        action={<Button variant="primary" size="md"><Plus size={16} />Create Section</Button>}
      />
      <Card>
        <p className="text-[13px] text-[#6e6e73]">Manage custom sections for the storefront.</p>
      </Card>
    </div>
  );
}
