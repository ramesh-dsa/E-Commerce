import type { OrderRecord, OrderStatus, Product } from "./index";
import type { CustomSection } from "@/context/CustomSectionsContext";

export interface TopProductVariant {
  size: string;
  sold: number;
  revenue: number;
  stock: number;
  isBestseller?: boolean;
}

export interface TopProductTimeframeMetrics {
  soldCount: number;
  revenue: number;
  growth: number;
}

export interface TopProductItem {
  rank: number;
  id: string;
  sku: string;
  name: string;
  category: "T-Shirts" | "Shoes" | "Watches";
  soldCount: number;
  revenue: number;
  unitPrice: number;
  cogs: number;
  marginPercent: number;
  imageUrl: string;
  slug: string;
  growth: number;
  growthDirection: "up" | "down";
  stock: number;
  stockStatus: "healthy" | "low" | "critical";
  returnRate: number;
  rating: number;
  reviewCount: number;
  isFeatured?: boolean;
  variants: TopProductVariant[];
  timeframeStats: {
    thisMonth: TopProductTimeframeMetrics;
    thisWeek: TopProductTimeframeMetrics;
    today: TopProductTimeframeMetrics;
    allTime: TopProductTimeframeMetrics;
  };
}

export interface AdminNotificationItem {
  id: string;
  type: "return_request" | "order_delivered" | "low_stock" | "new_order";
  icon?: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  isRead: boolean;
  link?: string;
  isReturnAction?: boolean;
}

export interface OrderDeepInspectionModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onUpdateStatus?: (orderId: string, status: OrderStatus, note?: string) => void;
  showToast: (msg: string, type?: "success" | "info") => void;
  isNested?: boolean;
}

export interface AllOrdersManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onSelectOrder: (order: OrderRecord) => void;
  onUpdateStatus?: (orderId: string, status: OrderStatus, note?: string) => void;
  showToast: (msg: string, type?: "success" | "info") => void;
  isInspecting?: boolean;
}

export interface ReturnRequestsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onReviewReturn: (
    orderId: string,
    decision: "approved" | "rejected",
    note?: string
  ) => void;
}

export interface ProductPerformanceModalProps {
  product: TopProductItem | null;
  onClose: () => void;
  orders: OrderRecord[];
  onUpdateStock: (productId: string, newStock: number) => void;
  onUpdatePrice: (productId: string, newPrice: number) => void;
  showToast: (msg: string) => void;
  isNested?: boolean;
}

export interface AllTopProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: TopProductItem[];
  onSelectProduct: (product: TopProductItem) => void;
  onExportAllCSV: () => void;
  timeframe: string;
  metric: "revenue" | "units";
  isInspecting?: boolean;
}

export interface AdminCommandPaletteProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  orders: OrderRecord[];
  products: Product[];
  sections?: CustomSection[];
  onSelectOrder?: (order: OrderRecord) => void;
  pendingReturnsCount?: number;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: {
    line: string;
    city: string;
    state: string;
    pincode: string;
  };
  totalOrders: number;
  completedOrders: number;
  returnedOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  segment: "VIP" | "Returning" | "New";
  firstOrderDate: string;
  lastOrderDate: string;
  orders: OrderRecord[];
}
