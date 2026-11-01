import type { OrderRecord } from "@/types";
import type { TopProductItem } from "@/types/admin";

/**
 * Downloads a structured CSV sales & inventory report for a single product.
 */
export function downloadProductCSV(product: TopProductItem): void {
  const rows = [
    ["VEYRO LUXURY RETAIL - PRODUCT SALES & PERFORMANCE REPORT"],
    ["Report Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["Product Overview"],
    ["Product Name", product.name],
    ["SKU", product.sku],
    ["Category", product.category],
    ["Rank", product.rank.toString()],
    ["Retail Price (INR)", product.unitPrice.toString()],
    ["Unit Cost / COGS (INR)", product.cogs.toString()],
    ["Gross Margin %", `${product.marginPercent}%`],
    ["Total Units Sold", product.soldCount.toString()],
    ["Gross Revenue (INR)", product.revenue.toString()],
    ["Current Stock Remaining", product.stock.toString()],
    ["Stock Health Status", product.stockStatus.toUpperCase()],
    ["Return Rate %", `${product.returnRate}%`],
    ["Customer Rating", `${product.rating} / 5.0 (${product.reviewCount} reviews)`],
    [],
    ["Variant / Size Velocity Breakdown"],
    ["Size / Variant", "Units Sold", "Revenue (INR)", "Current Stock", "Bestseller"],
    ...product.variants.map((v) => [
      v.size,
      v.sold.toString(),
      v.revenue.toString(),
      v.stock.toString(),
      v.isBestseller ? "YES (Top Volume)" : "Normal",
    ]),
  ];

  const csvContent = rows
    .map((r) => r.map((cell) => `"${(cell || "").toString().replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `VEYRO_${product.sku}_Performance_Report.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads a CSV leaderboard report for all top products across the selected timeframe.
 */
export function downloadAllProductsCSV(items: TopProductItem[], timeframeLabel: string = "Month"): void {
  const headers = [
    "Rank",
    "Product Name",
    "SKU",
    "Category",
    "Units Sold",
    "Retail Price (INR)",
    "Unit Cost (INR)",
    "Gross Margin %",
    "Gross Revenue (INR)",
    "Current Stock",
    "Stock Status",
    "Growth %",
    "Return Rate %",
    "Rating",
  ];

  const rows = items.map((p) => [
    p.rank.toString(),
    p.name,
    p.sku,
    p.category,
    p.soldCount.toString(),
    p.unitPrice.toString(),
    p.cogs.toString(),
    `${p.marginPercent}%`,
    p.revenue.toString(),
    p.stock.toString(),
    p.stockStatus.toUpperCase(),
    `+${p.growth}%`,
    `${p.returnRate}%`,
    `${p.rating}/5.0`,
  ]);

  const allRows = [
    [`VEYRO CATALOG SALES LEADERBOARD - ${timeframeLabel.toUpperCase()}`],
    ["Generated At", new Date().toLocaleString("en-IN")],
    [],
    headers,
    ...rows,
  ];

  const csvContent = allRows
    .map((r) => r.map((cell) => `"${(cell || "").toString().replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `VEYRO_Top_Products_Leaderboard_${timeframeLabel.toLowerCase()}_2026.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates an official, print-ready HTML invoice slip for an order.
 */
export function generateInvoiceHtml(order: OrderRecord): string {
  const customerName = order.shippingAddress?.name || "Valued Customer";
  const customerPhone = order.shippingAddress?.phone || "N/A";
  const address = order.shippingAddress?.address || "Address not provided";
  const pincode = order.shippingAddress?.pincode || "";
  const items = order.items && order.items.length > 0 ? order.items : [];
  const subtotal = order.subtotal || order.total;
  const discount = (order.couponDiscount || 0) + (order.bundleDiscount || 0);
  const shipping = order.shippingCost || 0;
  const grandTotal = order.total;

  const itemRows = items
    .map(
      (item, idx) => `
    <tr style="border-bottom: 1px solid #78716C;">
      <td style="padding: 12px 8px; font-size: 13px; color: #111; font-weight: 500;">
        ${idx + 1}. ${item.productName}
        <div style="font-size: 11px; color: #777; margin-top: 2px;">
          ${item.colorName ? `Color: ${item.colorName} • ` : ""}${item.selectedSize ? `Size: ${item.selectedSize}` : ""}
        </div>
      </td>
      <td style="padding: 12px 8px; font-size: 13px; color: #444; text-align: center;">${item.quantity}</td>
      <td style="padding: 12px 8px; font-size: 13px; color: #444; text-align: right;">₹${item.unitPrice.toLocaleString("en-IN")}</td>
      <td style="padding: 12px 8px; font-size: 13px; color: #111; font-weight: 600; text-align: right;">₹${(item.totalPrice || item.unitPrice * item.quantity).toLocaleString("en-IN")}</td>
    </tr>
  `
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${order.id} | VEYRO Atelier</title>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 32px;
      color: #171717;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
    }
    .invoice-card {
      max-width: 780px;
      margin: 0 auto;
      border: 1px solid #e5e5e5;
      border-radius: 16px;
      padding: 36px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 20px; margin-bottom: 24px;">
      <div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 2px;">VEYRO</h1>
        <p style="margin: 3px 0 0 0; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 1px;">Luxury Streetwear & Horology Atelier</p>
        <p style="margin: 2px 0 0 0; font-size: 11px; color: #888;">GSTIN: 33AAACV9821R1Z8 • Official Tax Invoice</p>
      </div>
      <div style="text-align: right;">
        <span class="badge" style="background: #fff8e7; color: #d97706; border: 1px solid #fde68a;">Official Invoice</span>
        <h2 style="margin: 8px 0 0 0; font-size: 16px; font-weight: 700; color: #111;">#${order.id}</h2>
        <p style="margin: 3px 0 0 0; font-size: 11px; color: #666;">Date: ${order.date}</p>
        <p style="margin: 1px 0 0 0; font-size: 11px; color: #666;">Status: <strong>${order.status}</strong></p>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 28px;">
      <div style="background: #fafafa; padding: 16px; border-radius: 12px; border: 1px solid #eee;">
        <h3 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #777; letter-spacing: 0.5px;">Billed & Shipped To:</h3>
        <p style="margin: 0; font-size: 14px; font-weight: 700; color: #111;">${customerName}</p>
        <p style="margin: 3px 0 0 0; font-size: 12px; color: #555;">${address}${pincode ? `, ${pincode}` : ""}</p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #555;">Phone: <strong>${customerPhone}</strong></p>
      </div>
      <div style="background: #fafafa; padding: 16px; border-radius: 12px; border: 1px solid #eee;">
        <h3 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #777; letter-spacing: 0.5px;">Payment & Shipment:</h3>
        <p style="margin: 0; font-size: 12px; color: #444;">Payment Mode: <strong style="text-transform: uppercase; color: #111;">${order.paymentMethod || "Prepaid"}</strong></p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #444;">Fulfillment Status: <strong style="color: #15803D;">${order.status}</strong></p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #444;">Est. Delivery: ${order.estimatedDelivery || "Standard 2-4 Business Days"}</p>
      </div>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <thead>
        <tr style="background: #111; color: #fff;">
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: left; border-top-left-radius: 8px; border-bottom-left-radius: 8px;">Product Description</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">Qty</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">Unit Price</th>
          <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: right; border-top-right-radius: 8px; border-bottom-right-radius: 8px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows || `<tr><td colspan="4" style="padding: 16px; text-align: center; color: #888;">Items data</td></tr>`}
      </tbody>
    </table>

    <div style="display: flex; justify-content: flex-end; margin-bottom: 28px;">
      <div style="width: 260px;">
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #666; font-size: 12px;">
          <span>Items Subtotal:</span>
          <span>₹${subtotal.toLocaleString("en-IN")}</span>
        </div>
        ${
          discount > 0
            ? `<div style="display: flex; justify-content: space-between; padding: 4px 0; color: #15803D; font-size: 12px;">
                <span>Discounts ${order.couponCode ? `(${order.couponCode})` : ""}:</span>
                <span>-₹${discount.toLocaleString("en-IN")}</span>
              </div>`
            : ""
        }
        <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #666; font-size: 12px;">
          <span>Shipping / Handling:</span>
          <span>${shipping === 0 ? "FREE" : `₹${shipping}`}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; margin-top: 6px; border-top: 2px solid #111; font-size: 16px; font-weight: 800; color: #111;">
          <span>Total Paid:</span>
          <span>₹${grandTotal.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </div>

    <div style="border-top: 1px dashed #ddd; padding-top: 16px; display: flex; justify-content: space-between; align-items: center; color: #888; font-size: 11px;">
      <div>
        <p style="margin: 0;">Authorized Signature for <strong>VEYRO E-Commerce Pvt Ltd</strong></p>
        <p style="margin: 2px 0 0 0;">Customer Support: concierge@veyro.com • 1800-839-7600</p>
      </div>
      <div style="text-align: right;">
        <p style="margin: 0; font-family: monospace; letter-spacing: 2px; font-weight: 700; color: #333;">*${order.id}*</p>
        <p style="margin: 2px 0 0 0;">7-Day Easy Return Policy Valid</p>
      </div>
    </div>

    <div class="no-print" style="margin-top: 24px; text-align: center;">
      <button onclick="window.print()" style="padding: 10px 24px; background: #111; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
        Print Invoice Now
      </button>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers a browser print dialog with the rendered order invoice slip or falls back to an HTML download.
 */
export function printOrDownloadOrderSlip(order: OrderRecord): void {
  const html = generateInvoiceHtml(order);
  try {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        try {
          printWindow.print();
        } catch {
          // ignore print failure if popup blocked
        }
      }, 500);
      return;
    }
  } catch (err) {
    console.warn("Could not open print window", err);
  }

  // Fallback to downloading HTML file
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `INVOICE_${order.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Downloads a complete CSV export of all orders with customer details, item summaries, and fulfillment status.
 */
export function downloadAllOrdersCSV(ordersToExport: OrderRecord[]): void {
  const headers = [
    "Order ID",
    "Customer Name",
    "Phone",
    "Delivery Address",
    "Pincode",
    "Items Count",
    "Items Summary",
    "Subtotal (INR)",
    "Coupon Discount (INR)",
    "Shipping (INR)",
    "Total (INR)",
    "Payment Method",
    "Order Status",
    "Order Date",
    "Estimated Delivery",
  ];

  const rows = ordersToExport.map((o) => {
    const itemsSummary = (o.items || [])
      .map(
        (it) =>
          `${it.productName} (${it.colorName || "Default"}, ${it.selectedSize || "Standard"} x${it.quantity})`
      )
      .join(" | ");
    return [
      `"${o.id}"`,
      `"${(o.shippingAddress?.name || "Customer").replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.phone || ""}"`,
      `"${(o.shippingAddress?.address || "").replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.pincode || ""}"`,
      o.itemsCount || o.items?.length || 1,
      `"${itemsSummary.replace(/"/g, '""')}"`,
      o.subtotal || o.total,
      o.couponDiscount || 0,
      o.shippingCost || 0,
      o.total,
      `"${o.paymentMethod || "UPI"}"`,
      `"${o.status}"`,
      `"${o.date}"`,
      `"${o.estimatedDelivery || ""}"`,
    ].join(",");
  });

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Orders_Report_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads a structured CSV export of customer profiles and lifetime metrics.
 */
export function downloadCustomersCSV(customers: import("@/types/admin").CustomerRecord[]): void {
  const headers = [
    "Customer ID",
    "Customer Name",
    "Email",
    "Phone",
    "City",
    "State",
    "Pincode",
    "Segment",
    "Total Orders",
    "Completed Orders",
    "Returned Orders",
    "Lifetime Value (INR)",
    "Average Order Value (INR)",
    "First Order Date",
    "Last Order Date",
  ];

  const rows = customers.map((c) => {
    return [
      `"${c.id}"`,
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.email.replace(/"/g, '""')}"`,
      `"${c.phone.replace(/"/g, '""')}"`,
      `"${c.address.city.replace(/"/g, '""')}"`,
      `"${c.address.state.replace(/"/g, '""')}"`,
      `"${c.address.pincode}"`,
      `"${c.segment}"`,
      c.totalOrders,
      c.completedOrders,
      c.returnedOrders,
      c.totalSpent,
      c.averageOrderValue,
      `"${c.firstOrderDate}"`,
      `"${c.lastOrderDate}"`,
    ].join(",");
  });

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Customers_Report_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates an official warehouse picking & packing slip HTML for Tirupur Atelier dispatch.
 * Internal document: focuses on SKU, colorway, size, and quantities without retail prices.
 */
export function generatePackingSlipHtml(order: OrderRecord): string {
  const customerName = order.shippingAddress?.name || "Customer";
  const customerPhone = order.shippingAddress?.phone || "N/A";
  const address = order.shippingAddress?.address || "Address not provided";
  const pincode = order.shippingAddress?.pincode || "";
  const items = order.items && order.items.length > 0 ? order.items : [];

  const itemRows = items
    .map(
      (item, idx) => `
    <tr style="border-bottom: 1px solid #E5E7EB;">
      <td style="padding: 10px 8px; font-size: 13px; font-family: monospace; color: #111; font-weight: 600;">${idx + 1}</td>
      <td style="padding: 10px 8px; font-size: 13px; color: #111; font-weight: 600;">
        ${item.productName}
        <div style="font-size: 11px; color: #6B7280; font-family: monospace; margin-top: 2px;">
          SKU: ${item.productId.toUpperCase()}
        </div>
      </td>
      <td style="padding: 10px 8px; font-size: 12px; color: #374151;">${item.colorName || "Standard"}</td>
      <td style="padding: 10px 8px; font-size: 12px; font-weight: 700; color: #111;">${item.selectedSize || "Free Size"}</td>
      <td style="padding: 10px 8px; font-size: 14px; font-weight: 700; color: #111; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px 8px; text-align: center;">
        <span style="display: inline-block; width: 16px; height: 16px; border: 1.5px solid #9CA3AF; border-radius: 3px;"></span>
      </td>
    </tr>
  `
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Packing Slip - ${order.id} | VEYRO Dispatch</title>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; padding: 16px; }
      .no-print { display: none !important; }
      .page-break { page-break-after: always; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 28px;
      color: #111827;
      background: #FFFFFF;
      font-size: 12px;
      line-height: 1.5;
    }
    .slip-container {
      max-width: 720px;
      margin: 0 auto;
      border: 1.5px solid #111827;
      padding: 28px;
      background: #FFFFFF;
    }
  </style>
</head>
<body>
  <div class="slip-container">
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 20px;">
      <div>
        <h1 style="margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 1.5px;">VEYRO ATELIER</h1>
        <p style="margin: 3px 0 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #4B5563;">
          Central Fulfillment Hub • Tirupur, Tamil Nadu
        </p>
        <p style="margin: 1px 0 0 0; font-size: 10px; color: #6B7280;">Warehouse Dispatch & Pick Order Sheet</p>
      </div>
      <div style="text-align: right;">
        <div style="display: inline-block; padding: 3px 8px; background: #111827; color: #FFFFFF; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 4px;">
          PACKING SLIP
        </div>
        <p style="margin: 6px 0 0 0; font-size: 13px; font-weight: 700; font-family: monospace;">#${order.id}</p>
        <p style="margin: 2px 0 0 0; font-size: 11px; color: #4B5563;">Date: ${order.date}</p>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 16px; margin-bottom: 20px;">
      <div style="background: #F9FAFB; padding: 12px 16px; border: 1px solid #E5E7EB; border-radius: 6px;">
        <p style="margin: 0 0 4px 0; font-size: 10px; text-transform: uppercase; font-weight: 700; color: #6B7280; letter-spacing: 0.5px;">Deliver To:</p>
        <p style="margin: 0; font-size: 14px; font-weight: 700; color: #111827;">${customerName}</p>
        <p style="margin: 3px 0 0 0; font-size: 12px; color: #374151; line-height: 1.4;">${address}${pincode ? ` - ${pincode}` : ""}</p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #374151;">Contact: <strong>${customerPhone}</strong></p>
      </div>
      <div style="background: #F9FAFB; padding: 12px 16px; border: 1px solid #E5E7EB; border-radius: 6px;">
        <p style="margin: 0 0 4px 0; font-size: 10px; text-transform: uppercase; font-weight: 700; color: #6B7280; letter-spacing: 0.5px;">Logistics SLA:</p>
        <p style="margin: 0; font-size: 12px; color: #374151;">Courier: <strong>BlueDart / Delhivery Express</strong></p>
        <p style="margin: 3px 0 0 0; font-size: 12px; color: #374151;">Payment Mode: <strong style="text-transform: uppercase;">${order.paymentMethod || "Prepaid"}</strong></p>
        <p style="margin: 3px 0 0 0; font-size: 12px; color: #374151;">Total Items: <strong>${items.reduce((s, i) => s + (i.quantity || 1), 0)} unit(s)</strong></p>
      </div>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
      <thead>
        <tr style="background: #F3F4F6; border-top: 1px solid #111827; border-bottom: 1px solid #111827;">
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: left; width: 32px;">#</th>
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: left;">Garment / Item Description</th>
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: left;">Colorway</th>
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: left;">Size</th>
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: center; width: 44px;">Qty</th>
          <th style="padding: 8px; font-size: 11px; text-transform: uppercase; text-align: center; width: 40px;">QC</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div style="border: 1px dashed #9CA3AF; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 11px;">
      <div>
        <p style="margin: 0; color: #6B7280;">Picker Name: __________________________</p>
        <p style="margin: 8px 0 0 0; color: #6B7280;">Packer Signature: ______________________</p>
      </div>
      <div style="text-align: right;">
        <p style="margin: 0; font-weight: 700; color: #111827;">SEAL: VEYRO QUALITY CONTROL</p>
        <p style="margin: 4px 0 0 0; color: #6B7280;">Internal warehouse record • No retail prices</p>
      </div>
    </div>

    <div class="no-print" style="text-align: center; margin-top: 16px;">
      <button onclick="window.print()" style="padding: 8px 20px; background: #111827; color: #FFFFFF; border: none; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">
        Print Packing Slip
      </button>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers a browser print dialog for an individual warehouse packing slip.
 */
export function printOrDownloadPackingSlip(order: OrderRecord): void {
  const html = generatePackingSlipHtml(order);
  try {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        try {
          printWindow.print();
        } catch {}
      }, 500);
      return;
    }
  } catch (err) {
    console.warn("Could not open print window", err);
  }

  // Fallback to downloading HTML file
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `PACKING_SLIP_${order.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Batch-prints packing slips for multiple orders with clean page breaks.
 */
export function printOrDownloadBatchPackingSlips(orders: OrderRecord[]): void {
  if (!orders || orders.length === 0) return;

  const slipsHtml = orders
    .map(
      (order, idx) => `
    <div class="${idx < orders.length - 1 ? "page-break" : ""}" style="margin-bottom: 32px;">
      ${generatePackingSlipHtml(order).replace(/<!DOCTYPE html>[\s\S]*?<body>/i, "").replace(/<\/body>[\s\S]*?<\/html>/i, "")}
    </div>
  `
    )
    .join("");

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Batch Packing Slips (${orders.length}) | VEYRO Dispatch</title>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; padding: 16px; }
      .no-print { display: none !important; }
      .page-break { page-break-after: always; }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 24px;
      color: #111827;
      background: #FFFFFF;
      font-size: 12px;
    }
    .slip-container {
      max-width: 720px;
      margin: 0 auto;
      border: 1.5px solid #111827;
      padding: 24px;
      background: #FFFFFF;
    }
  </style>
</head>
<body>
  ${slipsHtml}
</body>
</html>`;

  try {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(fullHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        try {
          printWindow.print();
        } catch {}
      }, 500);
      return;
    }
  } catch (err) {
    console.warn("Could not open print window", err);
  }

  // Fallback to downloading batch HTML file
  const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `BATCH_PACKING_SLIPS_${orders.length}_ORDERS.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Downloads a structured statutory CSV export of the Tax Invoice Register.
 */
export function downloadInvoicesCSV(ordersToExport: OrderRecord[]): void {
  const headers = [
    "Invoice Number",
    "Order ID",
    "Invoice Date",
    "Customer Name",
    "Customer Phone",
    "Delivery City",
    "Delivery State",
    "Delivery Pincode",
    "Payment Method",
    "Fulfillment Status",
    "Items Count",
    "Gross Total (INR)",
    "Discounts (INR)",
    "Taxable Value (INR)",
    "CGST 9% (INR)",
    "SGST 9% (INR)",
    "Total GST 18% (INR)",
    "Net Total Paid (INR)",
  ];

  const rows = ordersToExport.map((o) => {
    const taxableValue = Math.round(o.total / 1.18);
    const totalGst = o.total - taxableValue;
    const halfGst = Math.round(totalGst / 2);
    const invoiceNum = `INV-${o.id.replace(/^VEY-/, "")}`;

    return [
      `"${invoiceNum}"`,
      `"${o.id}"`,
      `"${o.date}"`,
      `"${(o.shippingAddress?.name || "Customer").replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.phone || ""}"`,
      `"${(o.shippingAddress?.address || "").split(",").slice(-2, -1)[0]?.trim() || "Tamil Nadu"}"`,
      `"Tamil Nadu"`,
      `"${o.shippingAddress?.pincode || ""}"`,
      `"${o.paymentMethod || "UPI"}"`,
      `"${o.status}"`,
      o.itemsCount || o.items?.length || 1,
      o.subtotal || o.total,
      (o.couponDiscount || 0) + (o.bundleDiscount || 0),
      taxableValue,
      halfGst,
      totalGst - halfGst,
      totalGst,
      o.total,
    ].join(",");
  });

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Tax_Invoice_Register_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface TransactionExportItem {
  id: string;
  gatewayPaymentId: string;
  orderId: string;
  date: string;
  customerName: string;
  type: "capture" | "refund";
  paymentMethod: string;
  grossAmount: number;
  gatewayFee: number;
  gstOnFee: number;
  netAmount: number;
  status: "settled" | "settling" | "refunded" | "pending";
  utr: string;
}

/**
 * Downloads a structured settlement & transaction ledger CSV.
 */
export function downloadTransactionsCSV(transactions: TransactionExportItem[]): void {
  const headers = [
    "Transaction ID",
    "Gateway Payment ID",
    "Order Reference",
    "Transaction Date",
    "Customer Name",
    "Flow Direction",
    "Payment Rail",
    "Gross Amount (INR)",
    "Gateway Commission (INR)",
    "GST on Gateway (INR)",
    "Net Bank Settled (INR)",
    "Settlement Status",
    "Bank Settlement UTR",
  ];

  const rows = transactions.map((t) => [
    `"${t.id}"`,
    `"${t.gatewayPaymentId}"`,
    `"${t.orderId}"`,
    `"${t.date}"`,
    `"${t.customerName.replace(/"/g, '""')}"`,
    `"${t.type === "capture" ? "CREDIT (Capture)" : "DEBIT (Refund)"}"`,
    `"${t.paymentMethod}"`,
    t.grossAmount,
    t.gatewayFee,
    t.gstOnFee,
    t.netAmount,
    `"${t.status.toUpperCase()}"`,
    `"${t.utr}"`,
  ]);

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Transactions_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface FinancialReportExportData {
  timeframeLabel: string;
  grossSales: number;
  promotionalDiscounts: number;
  returnsAndAllowances: number;
  netRevenue: number;
  totalCogs: number;
  grossProfit: number;
  blendedMarginPercent: number;
  taxableTurnover: number;
  cgstAmount: number;
  sgstAmount: number;
  totalGst: number;
  categories: {
    name: string;
    unitsSold: number;
    revenue: number;
    cogs: number;
    profit: number;
    marginPercent: number;
  }[];
}

/**
 * Downloads a structured executive financial P&L and GST audit report CSV.
 */
export function downloadFinancialReportCSV(data: FinancialReportExportData): void {
  const pnlRows = [
    ["LINE ITEM", "AMOUNT (INR)", "% OF GROSS GMV", "ACCOUNTING CLASSIFICATION"],
    ["Gross Merchandise Value (GMV)", data.grossSales.toString(), "100.0%", "Inward Revenue"],
    ["Less: Promotional Discounts & Coupons", `-${data.promotionalDiscounts}`, `${((data.promotionalDiscounts / (data.grossSales || 1)) * 100).toFixed(1)}%`, "Sales Contra"],
    ["Less: Returns & Damaged Claims", `-${data.returnsAndAllowances}`, `${((data.returnsAndAllowances / (data.grossSales || 1)) * 100).toFixed(1)}%`, "Operating Allowances"],
    ["Net Operating Sales Revenue", data.netRevenue.toString(), `${((data.netRevenue / (data.grossSales || 1)) * 100).toFixed(1)}%`, "Net Turnover"],
    ["Less: Direct Factory Manufacturing COGS", `-${data.totalCogs}`, `${((data.totalCogs / (data.grossSales || 1)) * 100).toFixed(1)}%`, "Direct Cost of Goods"],
    ["Gross Operating Profit", data.grossProfit.toString(), `${data.blendedMarginPercent.toFixed(1)}%`, "Retained Operating Margin"],
  ];

  const categoryRows = [
    [],
    ["CATEGORY CONTRIBUTION BREAKDOWN"],
    ["Category Name", "Units Sold", "Gross Revenue (INR)", "Factory COGS (INR)", "Gross Margin (INR)", "Margin %"],
    ...data.categories.map((c) => [
      c.name,
      c.unitsSold.toString(),
      c.revenue.toString(),
      c.cogs.toString(),
      c.profit.toString(),
      `${c.marginPercent.toFixed(1)}%`,
    ]),
  ];

  const taxRows = [
    [],
    ["STATUTORY GST AUDIT SCHEDULE (18% REGIME)"],
    ["Tax Head", "Rate", "Taxable Turnover (INR)", "Tax Liability (INR)"],
    ["Central GST (CGST)", "9.0%", Math.round(data.taxableTurnover / 2).toString(), data.cgstAmount.toString()],
    ["State GST (SGST - Tamil Nadu)", "9.0%", Math.round(data.taxableTurnover / 2).toString(), data.sgstAmount.toString()],
    ["Total Net Output Tax Payable", "18.0%", data.taxableTurnover.toString(), data.totalGst.toString()],
  ];

  const allSections = [
    ["VEYRO LUXURY ATELIER - EXECUTIVE FINANCIAL STATEMENT & P&L AUDIT PACK"],
    ["Reporting Period", data.timeframeLabel],
    ["Generated Timestamp", new Date().toLocaleString("en-IN")],
    ["Atelier Hub", "Tirupur Master Garment Mills, Tamil Nadu (GSTIN: 33AAACV9821R1Z8)"],
    [],
    ...pnlRows,
    ...categoryRows,
    ...taxRows,
  ];

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + allSections.map((r) => r.map((cell) => `"${(cell || "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Financial_Report_${data.timeframeLabel.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface SalesAnalyticsExportData {
  timeframeLabel: string;
  totalSales: number;
  ordersCount: number;
  aov: number;
  upt: number;
  dailyVelocity: {
    date: string;
    dayName: string;
    orders: number;
    revenue: number;
  }[];
  regions: {
    name: string;
    ordersCount: number;
    revenue: number;
    sharePercent: number;
  }[];
}

/**
 * Downloads a structured commercial sales velocity & regional demand report CSV.
 */
export function downloadSalesAnalyticsCSV(data: SalesAnalyticsExportData): void {
  const kpiRows = [
    ["COMMERCIAL SALES VELOCITY OVERVIEW"],
    ["Reporting Period", data.timeframeLabel],
    ["Generated Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["METRIC", "VALUE"],
    ["Gross Sales Volume", `INR ${data.totalSales.toLocaleString("en-IN")}`],
    ["Total Completed Orders", data.ordersCount.toString()],
    ["Average Order Value (AOV)", `INR ${Math.round(data.aov).toLocaleString("en-IN")}`],
    ["Units per Transaction (UPT)", `${data.upt.toFixed(1)} units`],
  ];

  const dailyRows = [
    [],
    ["DAILY SALES TRAJECTORY & RUN-RATE"],
    ["Date", "Day of Week", "Orders Completed", "Daily Sales (INR)"],
    ...data.dailyVelocity.map((d) => [
      d.date,
      d.dayName,
      d.orders.toString(),
      d.revenue.toString(),
    ]),
  ];

  const regionalRows = [
    [],
    ["REGIONAL INDIAN DEMAND CONCENTRATION"],
    ["Territory / Region", "Orders Delivered", "Gross Sales (INR)", "Share of Demand %"],
    ...data.regions.map((r) => [
      r.name,
      r.ordersCount.toString(),
      r.revenue.toString(),
      `${r.sharePercent.toFixed(1)}%`,
    ]),
  ];

  const allSections = [
    ["VEYRO LUXURY ATELIER - COMMERCIAL SALES & REGIONAL VELOCITY REPORT"],
    ...kpiRows,
    ...dailyRows,
    ...regionalRows,
  ];

  const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + allSections.map((r) => r.map((cell) => `"${(cell || "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Sales_Analytics_${data.timeframeLabel.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface TopProductExportItem {
  rank: number;
  sku: string;
  name: string;
  category: string;
  subcategoryTag: string;
  price: number;
  cogs: number;
  unitsSold: number;
  grossRevenue: number;
  grossProfit: number;
  marginPercent: number;
  stockRemaining: number;
  daysRunway: number;
  returnRatePercent: number;
  status: "In Stock" | "Low Stock" | "Critical" | "Out of Stock";
}

export interface TopProductsExportData {
  timeframeLabel: string;
  totalRevenue: number;
  totalUnitsSold: number;
  avgMarginPercent: number;
  avgReturnRate: number;
  products: TopProductExportItem[];
}

/**
 * Downloads a structured SKU merchandising velocity and inventory runway CSV.
 */
export function downloadTopProductsCSV(data: TopProductsExportData): void {
  const kpiRows = [
    ["SKU MERCHANDISING VELOCITY & MARGIN REPORT"],
    ["Reporting Window", data.timeframeLabel],
    ["Generated Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["METRIC", "VALUE"],
    ["Total Product Sales Volume", `INR ${data.totalRevenue.toLocaleString("en-IN")}`],
    ["Total Units Sold", data.totalUnitsSold.toString()],
    ["Blended Gross Margin %", `${data.avgMarginPercent.toFixed(1)}%`],
    ["Catalog Return Friction Avg %", `${data.avgReturnRate.toFixed(1)}%`],
    [],
  ];

  const headers = [
    "Rank",
    "SKU Code",
    "Product Title",
    "Category",
    "Collection / Silhouette",
    "Retail Price (INR)",
    "Factory COGS (INR)",
    "Units Dispatched",
    "Gross Revenue (INR)",
    "Gross Profit (INR)",
    "Realized Margin %",
    "Inventory Remaining",
    "Stockout Runway (Days)",
    "Return Rate %",
    "Stock Health",
  ];

  const productRows = data.products.map((p) => [
    `#${p.rank}`,
    p.sku,
    p.name,
    p.category,
    p.subcategoryTag,
    p.price.toString(),
    p.cogs.toString(),
    p.unitsSold.toString(),
    p.grossRevenue.toString(),
    p.grossProfit.toString(),
    `${p.marginPercent.toFixed(1)}%`,
    p.stockRemaining.toString(),
    p.daysRunway >= 999 ? "Healthy" : `${p.daysRunway} days`,
    `${p.returnRatePercent.toFixed(1)}%`,
    p.status,
  ]);

  const allSections = [
    ["VEYRO LUXURY ATELIER - SKU MERCHANDISING & INVENTORY VELOCITY REPORT"],
    ...kpiRows,
    headers,
    ...productRows,
  ];

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" +
    allSections
      .map((r) => r.map((cell) => `"${(cell || "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Top_Products_${data.timeframeLabel.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface CouponExportItem {
  code: string;
  campaignName: string;
  type: string;
  discountDescription: string;
  minOrderValue: number;
  maxDiscountCap?: number;
  eligibility: string;
  redemptions: number;
  usageLimit: number;
  discountGiven: number;
  associatedGmv: number;
  startDate: string;
  endDate: string;
  status: string;
}

export interface CouponsExportData {
  totalActiveCoupons: number;
  totalDiscountGranted: number;
  overallRedemptions: number;
  coupons: CouponExportItem[];
}

/**
 * Downloads a structured marketing coupon & promotional campaign ledger CSV.
 */
export function downloadCouponsCSV(data: CouponsExportData): void {
  const kpiRows = [
    ["PROMOTIONAL COUPONS & CAMPAIGN LEDGER"],
    ["Generated Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["METRIC", "VALUE"],
    ["Active Live Campaigns", data.totalActiveCoupons.toString()],
    ["Cumulative Promo Discounts Granted", `INR ${data.totalDiscountGranted.toLocaleString("en-IN")}`],
    ["Total Coupon Redemptions", data.overallRedemptions.toString()],
    [],
  ];

  const headers = [
    "Coupon Code",
    "Campaign Title",
    "Discount Mechanism",
    "Discount Rule",
    "Min Cart Value (INR)",
    "Max Discount Cap (INR)",
    "Eligibility Tier",
    "Uses Count",
    "Usage Limit",
    "Pacing %",
    "Total Savings Granted (INR)",
    "Associated GMV (INR)",
    "Valid From",
    "Valid Until",
    "Status",
  ];

  const couponRows = data.coupons.map((c) => [
    c.code,
    c.campaignName,
    c.type,
    c.discountDescription,
    c.minOrderValue > 0 ? c.minOrderValue.toString() : "None",
    c.maxDiscountCap ? c.maxDiscountCap.toString() : "No Cap",
    c.eligibility,
    c.redemptions.toString(),
    c.usageLimit.toString(),
    `${((c.redemptions / Math.max(1, c.usageLimit)) * 100).toFixed(1)}%`,
    c.discountGiven.toString(),
    c.associatedGmv.toString(),
    c.startDate,
    c.endDate,
    c.status,
  ]);

  const allSections = [
    ["VEYRO LUXURY ATELIER - PROMOTIONAL CAMPAIGN AUDIT & COUPON REDEMPTION REPORT"],
    ...kpiRows,
    headers,
    ...couponRows,
  ];

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" +
    allSections
      .map((r) => r.map((cell) => `"${(cell || "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Active_Coupons_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface BundleRuleExportItem {
  id: string;
  name: string;
  storefrontBadge: string;
  bundleType: string;
  categoryScope: string;
  minQuantity: number;
  pricingRule: string;
  autoApply: boolean;
  status: string;
  ordersCount: number;
  unitsSold: number;
  totalGmv: number;
  totalDiscountGranted: number;
  avgGrossMarginPercent: number;
}

export interface BundleRulesExportData {
  totalActiveBundles: number;
  totalUnitsMoved: number;
  totalDiscountGiven: number;
  blendedMarginPercent: number;
  bundles: BundleRuleExportItem[];
}

/**
 * Downloads a structured bundle pricing rules & margin ledger CSV.
 */
export function downloadBundleRulesCSV(data: BundleRulesExportData): void {
  const kpiRows = [
    ["BUNDLE PRICING RULES & VOLUME ACCELERATION LEDGER"],
    ["Generated Timestamp", new Date().toLocaleString("en-IN")],
    [],
    ["METRIC", "VALUE"],
    ["Active Bundle Formulas", data.totalActiveBundles.toString()],
    ["Incremental Units Dispatched", data.totalUnitsMoved.toString()],
    ["Cumulative Bundle Discounts Given", `INR ${data.totalDiscountGiven.toLocaleString("en-IN")}`],
    ["Blended Realized Bundle Margin %", `${data.blendedMarginPercent.toFixed(1)}%`],
    [],
  ];

  const headers = [
    "Rule ID",
    "Formula Name",
    "Storefront Marketing Badge",
    "Bundle Type",
    "Target Category Scope",
    "Min Quantity Threshold",
    "Pricing Formula",
    "Auto-Applied in Cart",
    "Orders Containing Bundle",
    "Units Dispatched",
    "Gross Volume Unlocked (INR)",
    "Discounts Granted (INR)",
    "Realized Gross Margin %",
    "Status",
  ];

  const bundleRows = data.bundles.map((b) => [
    b.id,
    b.name,
    b.storefrontBadge,
    b.bundleType,
    b.categoryScope,
    b.minQuantity.toString(),
    b.pricingRule,
    b.autoApply ? "Yes (Auto)" : "No (Manual)",
    b.ordersCount.toString(),
    b.unitsSold.toString(),
    b.totalGmv.toString(),
    b.totalDiscountGranted.toString(),
    `${b.avgGrossMarginPercent.toFixed(1)}%`,
    b.status.toUpperCase(),
  ]);

  const allSections = [
    ["VEYRO LUXURY ATELIER - BUNDLE RULES & VOLUME PRICING AUDIT REPORT"],
    ...kpiRows,
    headers,
    ...bundleRows,
  ];

  const csvContent =
    "data:text/csv;charset=utf-8,\uFEFF" +
    allSections
      .map((r) => r.map((cell) => `"${(cell || "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute(
    "download",
    `VEYRO_Bundle_Rules_Ledger_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
