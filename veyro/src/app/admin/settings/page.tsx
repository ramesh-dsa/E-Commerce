"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Store,
  Users,
  Truck,
  FileText,
  Bell,
  ShieldCheck,
  Save,
  RotateCcw,
  CheckCircle2,
  Volume2,
  Copy,
  Check,
  QrCode,
  Smartphone,
  Laptop,
  X,
  Sliders,
  Shield,
  Crown,
  UserPlus,
  Plus,
  Trash2,
  Key,
  Lock,
  UserCheck,
  Building,
  Package,
  ShoppingCart,
  TrendingUp,
  Settings as SettingsIcon,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  Toggle,
  SegmentedControl,
  cn,
} from "@/components/admin/ui";

// ── TYPES & CANONICAL SAAS SCHEMA ──────────────────────────────────────────

export interface GeneralStoreSettings {
  storeName: string;
  legalEntityName: string;
  supportEmail: string;
  supportPhone: string;
  currency: "INR" | "USD" | "EUR" | "GBP";
  currencySymbol: string;
  timezone: string;
  orderPrefix: string;
}

export interface RolePermissions {
  products: { view: boolean; edit: boolean; delete: boolean };
  orders: { view: boolean; edit: boolean; cancel: boolean };
  customers: { view: boolean; edit: boolean; export: boolean };
  finances: { view: boolean; export: boolean };
  settings: { view: boolean; edit: boolean };
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  memberCount: number;
  permissions: RolePermissions;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  roleId: string;
  status: "active" | "invited";
  lastActive: string;
}

export interface RoleBasedAccessSettings {
  roles: RoleDefinition[];
  staff: StaffMember[];
  allowStaffSelfRegistration: boolean;
  requireTwoFactorForAllStaff: boolean;
}

export interface ShippingFulfillmentSettings {
  standardShippingFee: number;
  freeShippingThreshold: number;
  estimatedDeliveryWindow: string;
  returnWindowDays: number;
  dispatchCity: string;
  dispatchPincode: string;
}

export interface TaxInvoiceSettings {
  gstinNumber: string;
  taxIncludedInPrices: boolean;
  defaultGstRate: number;
  invoicePrefix: string;
  autoEmailInvoice: boolean;
}

export interface NotificationSettings {
  soundAlertsEnabled: boolean;
  newOrderEmailAlerts: boolean;
  lowStockEmailAlerts: boolean;
  dailySalesDigest: boolean;
  customerSmsDispatched: boolean;
}

export interface AdminSecuritySettings {
  adminDisplayName: string;
  adminEmail: string;
  twoFactorEnabled: boolean;
  sessionTimeoutMinutes: number;
}

export interface CompleteStoreSettings {
  general: GeneralStoreSettings;
  rbac: RoleBasedAccessSettings;
  shipping: ShippingFulfillmentSettings;
  tax: TaxInvoiceSettings;
  notifications: NotificationSettings;
  security: AdminSecuritySettings;
  lastUpdated: string;
}

// ── DEFAULT SAAS CONFIGURATION ─────────────────────────────────────────────

const DEFAULT_SETTINGS: CompleteStoreSettings = {
  general: {
    storeName: "Veyro Luxury Atelier",
    legalEntityName: "Veyro Apparel & Couture Pvt Ltd",
    supportEmail: "support@veyro.in",
    supportPhone: "+91 98400 12345",
    currency: "INR",
    currencySymbol: "₹",
    timezone: "Asia/Kolkata (IST)",
    orderPrefix: "#VEY-",
  },
  rbac: {
    roles: [
      {
        id: "super_admin",
        name: "Super Administrator",
        description: "Full root access to all store operations, finances, settings, and staff permissions.",
        isSystem: true,
        memberCount: 1,
        permissions: {
          products: { view: true, edit: true, delete: true },
          orders: { view: true, edit: true, cancel: true },
          customers: { view: true, edit: true, export: true },
          finances: { view: true, export: true },
          settings: { view: true, edit: true },
        },
      },
      {
        id: "operations_manager",
        name: "Operations Manager",
        description: "Oversees daily storefront operations, customer orders, fulfillment dispatches, and catalog updates.",
        isSystem: true,
        memberCount: 2,
        permissions: {
          products: { view: true, edit: true, delete: false },
          orders: { view: true, edit: true, cancel: true },
          customers: { view: true, edit: true, export: true },
          finances: { view: true, export: false },
          settings: { view: true, edit: false },
        },
      },
      {
        id: "catalog_manager",
        name: "Product & Catalog Manager",
        description: "Manages apparel collections, SKU inventory stock, discounts, media lookbooks, and pricing.",
        isSystem: true,
        memberCount: 1,
        permissions: {
          products: { view: true, edit: true, delete: true },
          orders: { view: true, edit: false, cancel: false },
          customers: { view: true, edit: false, export: false },
          finances: { view: false, export: false },
          settings: { view: false, edit: false },
        },
      },
      {
        id: "support_agent",
        name: "Customer Care Specialist",
        description: "Processes customer orders, return claims, delivery tracking queries, and customer tickets.",
        isSystem: true,
        memberCount: 2,
        permissions: {
          products: { view: true, edit: false, delete: false },
          orders: { view: true, edit: true, cancel: false },
          customers: { view: true, edit: true, export: false },
          finances: { view: false, export: false },
          settings: { view: false, edit: false },
        },
      },
    ],
    staff: [
      {
        id: "staff-1",
        name: "Santhosh (Owner)",
        email: "admin@veyro.in",
        roleId: "super_admin",
        status: "active",
        lastActive: "Active Now",
      },
      {
        id: "staff-2",
        name: "Priya Sharma",
        email: "priya.s@veyro.in",
        roleId: "operations_manager",
        status: "active",
        lastActive: "15 mins ago",
      },
      {
        id: "staff-3",
        name: "Vikram Patel",
        email: "vikram.p@veyro.in",
        roleId: "catalog_manager",
        status: "active",
        lastActive: "2 hours ago",
      },
      {
        id: "staff-4",
        name: "Ananya Roy",
        email: "ananya.r@veyro.in",
        roleId: "support_agent",
        status: "active",
        lastActive: "Yesterday",
      },
      {
        id: "staff-5",
        name: "Karthik Mohan",
        email: "karthik.m@veyro.in",
        roleId: "support_agent",
        status: "invited",
        lastActive: "Invite Pending",
      },
    ],
    allowStaffSelfRegistration: false,
    requireTwoFactorForAllStaff: true,
  },
  shipping: {
    standardShippingFee: 99,
    freeShippingThreshold: 1499,
    estimatedDeliveryWindow: "3 – 5 Business Days",
    returnWindowDays: 7,
    dispatchCity: "Mumbai, Maharashtra",
    dispatchPincode: "400001",
  },
  tax: {
    gstinNumber: "27AABCU9603R1ZM",
    taxIncludedInPrices: true,
    defaultGstRate: 18,
    invoicePrefix: "INV-VEY-",
    autoEmailInvoice: true,
  },
  notifications: {
    soundAlertsEnabled: true,
    newOrderEmailAlerts: true,
    lowStockEmailAlerts: true,
    dailySalesDigest: false,
    customerSmsDispatched: true,
  },
  security: {
    adminDisplayName: "Santhosh (Admin)",
    adminEmail: "admin@veyro.in",
    twoFactorEnabled: true,
    sessionTimeoutMinutes: 60,
  },
  lastUpdated: new Date().toISOString(),
};

type SettingsDomain = "general" | "rbac" | "shipping" | "tax" | "notifications" | "security";

interface CategoryMeta {
  id: SettingsDomain;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}

const CATEGORIES: CategoryMeta[] = [
  {
    id: "general",
    label: "Store Profile",
    description: "Store name, currency & business contact",
    icon: Store,
  },
  {
    id: "rbac",
    label: "Roles & Permissions",
    description: "Role-based access, custom roles & staff accounts",
    icon: Users,
  },
  {
    id: "shipping",
    label: "Shipping & Delivery",
    description: "Courier fees, free shipping threshold & dispatch",
    icon: Truck,
  },
  {
    id: "tax",
    label: "Taxes & Invoicing",
    description: "GSTIN, tax calculation & invoice numbering",
    icon: FileText,
  },
  {
    id: "notifications",
    label: "Notifications & Sound",
    description: "Live order audio chime & admin email alerts",
    icon: Bell,
  },
  {
    id: "security",
    label: "Security & Access",
    description: "Super admin session, 2FA authenticator & active devices",
    icon: ShieldCheck,
  },
];

// ── NATIVE WEB AUDIO CHIME SYNTHESIZER ─────────────────────────────────────

function playOrderChimeSound() {
  try {
    if (typeof window === "undefined") return;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(659.25, now + 0.09);
    gain2.gain.setValueAtTime(0.22, now + 0.09);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.09);
    osc2.stop(now + 0.6);
  } catch (err) {
    console.warn("Audio playback not permitted by user gesture or unsupported:", err);
  }
}

// ── COMPONENT ENTRY POINT ──────────────────────────────────────────────────

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<CompleteStoreSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<SettingsDomain>("general");
  const [isSaved, setIsSaved] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // RBAC State
  const [selectedRoleId, setSelectedRoleId] = useState<string>("super_admin");
  const [rbacSubTab, setRbacSubTab] = useState<"staff" | "roles">("staff");
  const [addStaffModalOpen, setAddStaffModalOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffRoleId, setNewStaffRoleId] = useState("catalog_manager");
  const [newStaffPassword, setNewStaffPassword] = useState("VeyroStaff#2026");

  const [createRoleModalOpen, setCreateRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  // Other Interactive Action States
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [twoFactorModalOpen, setTwoFactorModalOpen] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);

  // Hydrate settings from localStorage on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("veyro_store_settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        setSettings((prev) => ({
          ...prev,
          ...parsed,
          general: { ...prev.general, ...parsed.general },
          rbac: {
            ...prev.rbac,
            ...(parsed.rbac || {}),
            roles: parsed.rbac?.roles || prev.rbac.roles,
            staff: parsed.rbac?.staff || prev.rbac.staff,
          },
          shipping: { ...prev.shipping, ...parsed.shipping },
          tax: { ...prev.tax, ...parsed.tax },
          notifications: { ...prev.notifications, ...parsed.notifications },
          security: { ...prev.security, ...parsed.security },
        }));
      }
    } catch {
      // Keep defaults
    }
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const updateSetting = useCallback(
    <K extends SettingsDomain, F extends keyof CompleteStoreSettings[K]>(
      domain: K,
      field: F,
      value: CompleteStoreSettings[K][F]
    ) => {
      setSettings((prev) => ({
        ...prev,
        [domain]: {
          ...prev[domain],
          [field]: value,
        },
        lastUpdated: new Date().toISOString(),
      }));
      setHasUnsavedChanges(true);
      setIsSaved(false);
    },
    []
  );

  const handleSave = () => {
    try {
      localStorage.setItem("veyro_store_settings", JSON.stringify(settings));
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("veyro:settings-updated", { detail: settings })
        );
      }
      setHasUnsavedChanges(false);
      setIsSaved(true);
      triggerToast("Store settings saved successfully");
      setTimeout(() => setIsSaved(false), 2500);
    } catch {
      triggerToast("Error saving settings to local storage");
    }
  };

  const handleReset = () => {
    if (confirm("Reset all store settings to canonical defaults?")) {
      setSettings(DEFAULT_SETTINGS);
      try {
        localStorage.setItem("veyro_store_settings", JSON.stringify(DEFAULT_SETTINGS));
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("veyro:settings-updated", { detail: DEFAULT_SETTINGS })
          );
        }
      } catch {
        // ignore
      }
      setHasUnsavedChanges(false);
      triggerToast("Settings reset to defaults");
    }
  };

  const copyToClipboard = (text: string, keyId: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(keyId);
      setTimeout(() => setCopiedKey(null), 2000);
      triggerToast("Copied to clipboard");
    } catch {
      triggerToast("Failed to copy");
    }
  };

  const testAudioChime = () => {
    playOrderChimeSound();
    triggerToast("Played order chime sound");
  };

  // RBAC Helpers
  const selectedRole = settings.rbac.roles.find((r) => r.id === selectedRoleId) || settings.rbac.roles[0];

  const updateRolePermission = (
    moduleKey: keyof RolePermissions,
    actionKey: "view" | "edit" | "delete" | "cancel" | "export",
    val: boolean
  ) => {
    if (selectedRole.isSystem && selectedRole.id === "super_admin") {
      triggerToast("Super Administrator permissions are root protected and cannot be changed");
      return;
    }

    setSettings((prev) => {
      const updatedRoles = prev.rbac.roles.map((r) => {
        if (r.id !== selectedRoleId) return r;
        return {
          ...r,
          permissions: {
            ...r.permissions,
            [moduleKey]: {
              ...r.permissions[moduleKey],
              [actionKey]: val,
            },
          },
        };
      });

      return {
        ...prev,
        rbac: {
          ...prev.rbac,
          roles: updatedRoles,
        },
      };
    });

    setHasUnsavedChanges(true);
    triggerToast(`Updated ${selectedRole.name} permissions`);
  };

  const handleAddStaffMember = () => {
    if (!newStaffName.trim() || !newStaffEmail.trim()) {
      triggerToast("Please provide staff name and email address");
      return;
    }

    const newStaff: StaffMember = {
      id: `staff-${Date.now()}`,
      name: newStaffName.trim(),
      email: newStaffEmail.trim().toLowerCase(),
      roleId: newStaffRoleId,
      status: "active",
      lastActive: "Just now",
    };

    setSettings((prev) => {
      const updatedStaff = [...prev.rbac.staff, newStaff];
      const updatedRoles = prev.rbac.roles.map((r) => {
        if (r.id === newStaffRoleId) {
          return { ...r, memberCount: r.memberCount + 1 };
        }
        return r;
      });

      return {
        ...prev,
        rbac: {
          ...prev.rbac,
          staff: updatedStaff,
          roles: updatedRoles,
        },
      };
    });

    setHasUnsavedChanges(true);
    setAddStaffModalOpen(false);
    setNewStaffName("");
    setNewStaffEmail("");
    triggerToast(`Staff account created for ${newStaff.name}`);
  };

  const handleRemoveStaff = (staffId: string) => {
    const target = settings.rbac.staff.find((s) => s.id === staffId);
    if (!target) return;
    if (target.roleId === "super_admin") {
      triggerToast("Primary Super Administrator account cannot be removed");
      return;
    }

    if (confirm(`Remove staff access for ${target.name} (${target.email})?`)) {
      setSettings((prev) => {
        const updatedStaff = prev.rbac.staff.filter((s) => s.id !== staffId);
        const updatedRoles = prev.rbac.roles.map((r) => {
          if (r.id === target.roleId) {
            return { ...r, memberCount: Math.max(0, r.memberCount - 1) };
          }
          return r;
        });

        return {
          ...prev,
          rbac: {
            ...prev.rbac,
            staff: updatedStaff,
            roles: updatedRoles,
          },
        };
      });

      setHasUnsavedChanges(true);
      triggerToast(`Removed access for ${target.name}`);
    }
  };

  const handleCreateCustomRole = () => {
    if (!newRoleName.trim()) {
      triggerToast("Please enter a role name");
      return;
    }

    const newId = `role_${newRoleName.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
    const newRole: RoleDefinition = {
      id: newId,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || "Custom operational role created by Super Admin.",
      isSystem: false,
      memberCount: 0,
      permissions: {
        products: { view: true, edit: true, delete: false },
        orders: { view: true, edit: false, cancel: false },
        customers: { view: true, edit: false, export: false },
        finances: { view: false, export: false },
        settings: { view: false, edit: false },
      },
    };

    setSettings((prev) => ({
      ...prev,
      rbac: {
        ...prev.rbac,
        roles: [...prev.rbac.roles, newRole],
      },
    }));

    setSelectedRoleId(newId);
    setHasUnsavedChanges(true);
    setCreateRoleModalOpen(false);
    setNewRoleName("");
    setNewRoleDesc("");
    triggerToast(`Custom role "${newRole.name}" created`);
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] flex flex-col gap-5 md:-mb-20 pb-4">
      {/* ── HEADER WITH ACTIONS ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--admin-border)] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--admin-text-primary)] font-heading">
              Store Settings
            </h1>
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs sm:text-[13px] text-[var(--admin-text-muted)] mt-1">
            Configure storefront identity, role-based staff permissions, shipping rules, tax compliance, and portal preferences.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleReset}
            className="text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)]"
          >
            <RotateCcw size={13} className="mr-1.5" />
            Reset Defaults
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            className="text-xs shadow-xs"
          >
            {isSaved ? (
              <>
                <CheckCircle2 size={14} className="mr-1.5 text-emerald-400" />
                Saved
              </>
            ) : (
              <>
                <Save size={14} className="mr-1.5" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── UNIFIED MASTER-DETAIL WORKSPACE WINDOW (BALANCED & PROPORTIONAL) ────── */}
      <div className="rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs overflow-hidden flex flex-col md:flex-row md:h-[calc(100vh-175px)] md:min-h-[680px] md:max-h-[820px]">
        {/* Left Navigation Rail */}
        <div className="w-full md:w-[260px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 sm:p-4 flex flex-col justify-between overflow-y-auto admin-scroll min-h-0">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[var(--admin-text-faint)] uppercase tracking-wider px-3.5 py-2 select-none">
              Store Settings
            </div>

            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeTab === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-3 rounded-[10px] text-left transition-colors cursor-pointer select-none",
                    isActive
                      ? "bg-[var(--admin-accent-soft)] text-[var(--admin-primary)] font-semibold shadow-xs"
                      : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-2)] hover:text-[var(--admin-text-primary)] font-medium"
                  )}
                >
                  <Icon
                    size={17}
                    strokeWidth={2}
                    className={cn(
                      "shrink-0 transition-colors",
                      isActive
                        ? "text-[var(--admin-primary)]"
                        : "text-[var(--admin-text-muted)]"
                    )}
                  />
                  <span className="text-[13.5px] whitespace-nowrap">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Subtle Environment Indicator */}
          <div className="hidden md:flex items-center justify-between border-t border-[var(--admin-border)]/70 px-3.5 pt-3.5 pb-1 text-[12px] text-[var(--admin-text-muted)]">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Production Store</span>
            </span>
            <span className="font-mono text-[11px] text-[var(--admin-text-faint)]">v2.4</span>
          </div>
        </div>

        {/* Right Active Workbench Canvas */}
        <div className="flex-1 min-h-0 p-6 sm:p-8 bg-[var(--admin-surface)] overflow-y-auto admin-scroll">
          {/* ── TAB 1: STORE PROFILE ──────────────────────────────────────── */}
          {activeTab === "general" && (
            <div className="space-y-8">
              <div className="border-b border-[var(--admin-border)]/70 pb-4">
                <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                  Storefront Profile & Localization
                </h2>
                <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                  Manage your public brand identity, registered business entity, customer support channels, and regional formats.
                </p>
              </div>

              {/* Section 1: Store Identity */}
              <div className="space-y-5">
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Store Identity
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Store Display Name
                    </label>
                    <Input
                      value={settings.general.storeName}
                      onChange={(e) => updateSetting("general", "storeName", e.target.value)}
                      placeholder="e.g. Veyro Luxury Atelier"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Legal Business Entity
                    </label>
                    <Input
                      value={settings.general.legalEntityName}
                      onChange={(e) => updateSetting("general", "legalEntityName", e.target.value)}
                      placeholder="e.g. Veyro Apparel & Couture Pvt Ltd"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Order ID Sequence Prefix
                    </label>
                    <Input
                      value={settings.general.orderPrefix}
                      onChange={(e) => updateSetting("general", "orderPrefix", e.target.value)}
                      placeholder="#VEY-"
                      className="h-11 text-sm rounded-[10px] font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Regional */}
              <div className="space-y-5 pt-6 border-t border-[var(--admin-border)]/60">
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Support & Regional Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Support Contact Email
                    </label>
                    <Input
                      type="email"
                      value={settings.general.supportEmail}
                      onChange={(e) => updateSetting("general", "supportEmail", e.target.value)}
                      placeholder="support@veyro.in"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Customer Care Phone
                    </label>
                    <Input
                      value={settings.general.supportPhone}
                      onChange={(e) => updateSetting("general", "supportPhone", e.target.value)}
                      placeholder="+91 98400 12345"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Store Operating Currency
                    </label>
                    <Select
                      value={settings.general.currency}
                      className="h-11 text-sm rounded-[10px]"
                      onChange={(e) => {
                        const cur = e.target.value as "INR" | "USD" | "EUR" | "GBP";
                        const sym = cur === "INR" ? "₹" : cur === "USD" ? "$" : cur === "EUR" ? "€" : "£";
                        setSettings((prev) => ({
                          ...prev,
                          general: {
                            ...prev.general,
                            currency: cur,
                            currencySymbol: sym,
                          },
                        }));
                        setHasUnsavedChanges(true);
                        triggerToast(`Switched store currency to ${cur} (${sym})`);
                      }}
                      options={[
                        { value: "INR", label: "Indian Rupee (₹ INR)" },
                        { value: "USD", label: "US Dollar ($ USD)" },
                        { value: "EUR", label: "Euro (€ EUR)" },
                        { value: "GBP", label: "British Pound (£ GBP)" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Store Operating Timezone
                    </label>
                    <Select
                      value={settings.general.timezone}
                      className="h-11 text-sm rounded-[10px]"
                      onChange={(e) => updateSetting("general", "timezone", e.target.value)}
                      options={[
                        { value: "Asia/Kolkata (IST)", label: "Asia/Kolkata (IST, UTC+5:30)" },
                        { value: "UTC", label: "UTC (Coordinated Universal Time)" },
                        { value: "America/New_York (EST)", label: "America/New_York (EST/EDT)" },
                        { value: "Europe/London (GMT)", label: "Europe/London (GMT/BST)" },
                        { value: "Asia/Dubai (GST)", label: "Asia/Dubai (GST, UTC+4)" },
                        { value: "Asia/Singapore (SGT)", label: "Asia/Singapore (SGT, UTC+8)" },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 2: ROLE-BASED ACCESS CONTROL (RBAC) ───────────────────── */}
          {activeTab === "rbac" && (
            <div className="space-y-6">
              {/* Header with Role Management Actions */}
              <div className="border-b border-[var(--admin-border)]/70 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                    Role-Based Access Control (RBAC) & Team Staff
                  </h2>
                  <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                    Control team permissions. Super Admin can create custom roles and grant granular module access.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCreateRoleModalOpen(true)}
                    className="text-xs h-9 px-3.5"
                  >
                    <Plus size={14} className="mr-1.5" />
                    Create Custom Role
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setAddStaffModalOpen(true)}
                    className="text-xs h-9 px-3.5 shadow-xs"
                  >
                    <UserPlus size={14} className="mr-1.5" />
                    Add Staff Member
                  </Button>
                </div>
              </div>

              {/* Segmented Sub-tab Switcher: Directory vs Permissions Matrix */}
              <SegmentedControl
                ariaLabel="RBAC Navigation Views"
                value={rbacSubTab}
                onValueChange={(val) => setRbacSubTab(val as "staff" | "roles")}
                items={[
                  {
                    value: "staff",
                    label: (
                      <span className="flex items-center gap-1.5">
                        <Users size={13} />
                        <span>Team Directory</span>
                      </span>
                    ),
                    count: settings.rbac.staff.length,
                  },
                  {
                    value: "roles",
                    label: (
                      <span className="flex items-center gap-1.5">
                        <Shield size={13} />
                        <span>Roles & Permissions Matrix</span>
                      </span>
                    ),
                    count: settings.rbac.roles.length,
                  },
                ]}
              />

              {/* ── SUB-TAB 1: ACTIVE STAFF TEAM DIRECTORY ───────────────── */}
              {rbacSubTab === "staff" && (
                <div className="space-y-4">
                  {/* Active Staff Member Accounts Table */}
                  <div className="rounded-[14px] border border-[var(--admin-border)] p-5 sm:p-6 space-y-4 bg-[var(--admin-surface)]">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-[var(--admin-text-primary)]">
                          Active Staff Team Directory
                        </h3>
                        <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                          Employees provisioned with store access credentials. Click any role badge to inspect permissions.
                        </p>
                      </div>

                      <span className="text-xs font-semibold text-[var(--admin-text-primary)]">
                        {settings.rbac.staff.length} Active Accounts
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--admin-border)]/60">
                      {settings.rbac.staff.map((staff) => {
                        const role = settings.rbac.roles.find((r) => r.id === staff.roleId);
                        const isSuper = staff.roleId === "super_admin";

                        return (
                          <div
                            key={staff.id}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={cn(
                                  "w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0",
                                  isSuper
                                    ? "bg-amber-500 text-white"
                                    : "bg-[var(--admin-surface-2)] text-[var(--admin-text-primary)] border border-[var(--admin-border)]"
                                )}
                              >
                                {staff.name.charAt(0)}
                              </div>

                              <div>
                                <div className="font-semibold text-[var(--admin-text-primary)] text-sm flex items-center gap-2">
                                  <span>{staff.name}</span>
                                  {isSuper && <Crown size={13} className="text-amber-500" />}
                                </div>
                                <div className="text-xs text-[var(--admin-text-muted)]">{staff.email}</div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 sm:justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRoleId(staff.roleId);
                                  setRbacSubTab("roles");
                                }}
                                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--admin-surface-2)] border border-[var(--admin-border)] text-[var(--admin-text-primary)] hover:border-[var(--admin-primary)] cursor-pointer transition-colors"
                                title="Click to view/edit this role's permissions"
                              >
                                {role?.name || "Custom Role"}
                              </button>

                              <span className="text-xs text-[var(--admin-text-muted)] shrink-0">
                                {staff.lastActive}
                              </span>

                              {!isSuper && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveStaff(staff.id)}
                                  className="p-1 rounded text-[var(--admin-text-muted)] hover:text-rose-500 cursor-pointer transition-colors"
                                  title="Revoke Staff Access"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ── SUB-TAB 2: ROLES & GRANULAR PERMISSIONS MATRIX ───────── */}
              {rbacSubTab === "roles" && (
                <div className="space-y-5">
                  {/* Roles Selector Pills */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                        Select Role to Inspect & Edit Permissions
                      </div>
                      <span className="text-xs text-[var(--admin-text-muted)]">
                        {settings.rbac.roles.length} Roles Configured
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {settings.rbac.roles.map((role) => {
                        const isSelected = selectedRoleId === role.id;
                        const isSuper = role.id === "super_admin";

                        return (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => setSelectedRoleId(role.id)}
                            className={cn(
                              "p-3.5 rounded-[12px] border text-left transition-all cursor-pointer select-none",
                              isSelected
                                ? "bg-[var(--admin-surface)] border-[var(--admin-primary)] shadow-xs"
                                : "bg-[var(--admin-surface-2)] border-[var(--admin-border)] hover:border-[var(--admin-border-strong)]"
                            )}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span
                                className={cn(
                                  "text-[13px] font-bold truncate",
                                  isSelected ? "text-[var(--admin-primary)]" : "text-[var(--admin-text-primary)]"
                                )}
                              >
                                {role.name}
                              </span>
                              {isSuper ? (
                                <Crown size={14} className="text-amber-500 shrink-0" />
                              ) : (
                                <Shield size={14} className="text-[var(--admin-text-muted)] shrink-0" />
                              )}
                            </div>

                            <div className="text-xs text-[var(--admin-text-muted)] leading-snug line-clamp-2">
                              {role.description}
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-[var(--admin-border)]/60 flex items-center justify-between text-[11px]">
                              <span className="text-[var(--admin-text-muted)] font-medium">
                                {role.memberCount} {role.memberCount === 1 ? "Member" : "Members"}
                              </span>
                              <span
                                className={cn(
                                  "font-semibold",
                                  isSuper ? "text-amber-600" : "text-[var(--admin-primary)]"
                                )}
                              >
                                {isSuper ? "Root Access" : "Granular"}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Granular Permissions Matrix for Selected Role */}
                  <div className="rounded-[14px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-[var(--admin-border)]">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm sm:text-[15px] font-bold text-[var(--admin-text-primary)]">
                            {selectedRole.name} Permissions
                          </h3>
                          {selectedRole.isSystem && selectedRole.id === "super_admin" && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-semibold border border-amber-500/20">
                              Root Protected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                          {selectedRole.description}
                        </p>
                      </div>

                      {selectedRole.id !== "super_admin" && (
                        <span className="text-xs text-[var(--admin-text-muted)]">
                          Click any checkbox to toggle access
                        </span>
                      )}
                    </div>

                    {/* Module Permissions Grid */}
                    <div className="space-y-3.5 text-xs">
                      {/* Module 1: Products & Catalog */}
                      <div className="p-3.5 rounded-[12px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <Package size={17} className="text-[var(--admin-primary)] shrink-0" />
                          <div>
                            <div className="font-semibold text-sm text-[var(--admin-text-primary)]">Products & Catalog</div>
                            <div className="text-xs text-[var(--admin-text-muted)]">SKU inventory, variants, collections</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.products.view}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("products", "view", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">View Catalog</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.products.edit}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("products", "edit", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Create & Edit</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.products.delete}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("products", "delete", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Delete SKUs</span>
                          </label>
                        </div>
                      </div>

                      {/* Module 2: Orders & Fulfillment */}
                      <div className="p-3.5 rounded-[12px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <ShoppingCart size={17} className="text-[var(--admin-primary)] shrink-0" />
                          <div>
                            <div className="font-semibold text-sm text-[var(--admin-text-primary)]">Orders & Fulfillment</div>
                            <div className="text-xs text-[var(--admin-text-muted)]">Customer purchases, shipping status</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.orders.view}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("orders", "view", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">View Orders</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.orders.edit}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("orders", "edit", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Update Tracking</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.orders.cancel}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("orders", "cancel", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Cancel / Refund</span>
                          </label>
                        </div>
                      </div>

                      {/* Module 3: Customers & Support */}
                      <div className="p-3.5 rounded-[12px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <Users size={17} className="text-[var(--admin-primary)] shrink-0" />
                          <div>
                            <div className="font-semibold text-sm text-[var(--admin-text-primary)]">Customers & CRM</div>
                            <div className="text-xs text-[var(--admin-text-muted)]">Customer profiles, addresses, claims</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.customers.view}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("customers", "view", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">View Profiles</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.customers.edit}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("customers", "edit", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Edit Details</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.customers.export}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("customers", "export", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Export CSV</span>
                          </label>
                        </div>
                      </div>

                      {/* Module 4: Finances & Reports */}
                      <div className="p-3.5 rounded-[12px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <TrendingUp size={17} className="text-[var(--admin-primary)] shrink-0" />
                          <div>
                            <div className="font-semibold text-sm text-[var(--admin-text-primary)]">Finances & Analytics</div>
                            <div className="text-xs text-[var(--admin-text-muted)]">P&L reports, gateway payouts, GSTR</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.finances.view}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("finances", "view", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">View Revenue & P&L</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.finances.export}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("finances", "export", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Download Ledgers</span>
                          </label>
                        </div>
                      </div>

                      {/* Module 5: Settings & RBAC */}
                      <div className="p-3.5 rounded-[12px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <SettingsIcon size={17} className="text-[var(--admin-primary)] shrink-0" />
                          <div>
                            <div className="font-semibold text-sm text-[var(--admin-text-primary)]">Store Settings & Roles</div>
                            <div className="text-xs text-[var(--admin-text-muted)]">Configuration, legal taxes, staff accounts</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.settings.view}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("settings", "view", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">View Settings</span>
                          </label>

                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={selectedRole.permissions.settings.edit}
                              disabled={selectedRole.id === "super_admin"}
                              onChange={(e) => updateRolePermission("settings", "edit", e.target.checked)}
                              className="h-4 w-4 rounded accent-[var(--admin-primary)] cursor-pointer"
                            />
                            <span className="text-xs font-medium text-[var(--admin-text-primary)]">Modify Configuration</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── TAB 3: SHIPPING & DELIVERY ────────────────────────────────── */}
          {activeTab === "shipping" && (
            <div className="space-y-8">
              <div className="border-b border-[var(--admin-border)]/70 pb-4">
                <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                  Shipping & Delivery Configuration
                </h2>
                <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                  Set standard courier charges, free delivery thresholds, return windows, and dispatch warehouse.
                </p>
              </div>

              {/* Section 1: Rates & Thresholds */}
              <div className="space-y-5">
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Courier Rates & Thresholds
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Standard Shipping Fee ({settings.general.currencySymbol})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={settings.shipping.standardShippingFee}
                      onChange={(e) =>
                        updateSetting("shipping", "standardShippingFee", Math.max(0, Number(e.target.value)))
                      }
                      placeholder="99"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Free Shipping Threshold ({settings.general.currencySymbol})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={settings.shipping.freeShippingThreshold}
                      onChange={(e) =>
                        updateSetting("shipping", "freeShippingThreshold", Math.max(0, Number(e.target.value)))
                      }
                      placeholder="1499"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Fulfillment & Origin Warehouse */}
              <div className="space-y-5 pt-6 border-t border-[var(--admin-border)]/60">
                <h3 className="text-xs font-bold text-[var(--admin-text-primary)] uppercase tracking-wider">
                  Fulfillment & Origin Warehouse
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Estimated Delivery Window
                    </label>
                    <Input
                      value={settings.shipping.estimatedDeliveryWindow}
                      onChange={(e) => updateSetting("shipping", "estimatedDeliveryWindow", e.target.value)}
                      placeholder="e.g. 3 – 5 Business Days"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Customer Return Window
                    </label>
                    <Select
                      value={String(settings.shipping.returnWindowDays)}
                      className="h-11 text-sm rounded-[10px]"
                      onChange={(e) => updateSetting("shipping", "returnWindowDays", Number(e.target.value))}
                      options={[
                        { value: "0", label: "No Returns (All Sales Final)" },
                        { value: "7", label: "7 Days from Delivery Date" },
                        { value: "15", label: "15 Days from Delivery Date" },
                        { value: "30", label: "30 Days from Delivery Date" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Dispatch Warehouse City
                    </label>
                    <Input
                      value={settings.shipping.dispatchCity}
                      onChange={(e) => updateSetting("shipping", "dispatchCity", e.target.value)}
                      placeholder="Mumbai, Maharashtra"
                      className="h-11 text-sm rounded-[10px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                      Origin Warehouse Pincode
                    </label>
                    <Input
                      value={settings.shipping.dispatchPincode}
                      onChange={(e) => updateSetting("shipping", "dispatchPincode", e.target.value)}
                      placeholder="400001"
                      className="h-11 text-sm rounded-[10px] font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 4: TAXES & INVOICING ───────────────────────────────────── */}
          {activeTab === "tax" && (
            <div className="space-y-8">
              <div className="border-b border-[var(--admin-border)]/70 pb-4">
                <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                  Taxes, GST & Invoice Automation
                </h2>
                <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                  Configure statutory GST details, price inclusion rules, and automated tax invoice delivery.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    GSTIN / Tax Registration Number
                  </label>
                  <Input
                    value={settings.tax.gstinNumber}
                    onChange={(e) => updateSetting("tax", "gstinNumber", e.target.value.toUpperCase())}
                    placeholder="27AABCU9603R1ZM"
                    className="h-11 text-sm rounded-[10px] font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Default GST Rate (%)
                  </label>
                  <Select
                    value={String(settings.tax.defaultGstRate)}
                    className="h-11 text-sm rounded-[10px]"
                    onChange={(e) => updateSetting("tax", "defaultGstRate", Number(e.target.value))}
                    options={[
                      { value: "5", label: "5% (Apparel ≤ ₹1,000)" },
                      { value: "12", label: "12% (Standard Footwear)" },
                      { value: "18", label: "18% (Luxury & Apparel > ₹1,000)" },
                      { value: "28", label: "28% (Luxury Accessories)" },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Tax Invoice Number Prefix
                  </label>
                  <Input
                    value={settings.tax.invoicePrefix}
                    onChange={(e) => updateSetting("tax", "invoicePrefix", e.target.value)}
                    placeholder="INV-VEY-"
                    className="h-11 text-sm rounded-[10px] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    HSN / SAC Chapter Classification
                  </label>
                  <Input
                    value="HSN-6109 (Apparel & Couture)"
                    disabled
                    className="h-11 text-sm rounded-[10px] font-mono bg-[var(--admin-surface-2)] text-[var(--admin-text-muted)] cursor-not-allowed"
                  />
                </div>

                <div className="md:col-span-2 space-y-3 pt-2">
                  <div
                    onClick={() =>
                      updateSetting("tax", "taxIncludedInPrices", !settings.tax.taxIncludedInPrices)
                    }
                    className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                        All Prices Include GST / Taxes
                      </div>
                      <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                        Product catalog prices displayed to customers already include all applicable sales tax.
                      </div>
                    </div>
                    <div className="pointer-events-none">
                      <Toggle checked={settings.tax.taxIncludedInPrices} onCheckedChange={() => {}} />
                    </div>
                  </div>

                  <div
                    onClick={() =>
                      updateSetting("tax", "autoEmailInvoice", !settings.tax.autoEmailInvoice)
                    }
                    className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                        Automatically Email Tax Invoice PDF
                      </div>
                      <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                        Generate and send a signed GST invoice PDF attachment as soon as order is placed.
                      </div>
                    </div>
                    <div className="pointer-events-none">
                      <Toggle checked={settings.tax.autoEmailInvoice} onCheckedChange={() => {}} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 5: NOTIFICATIONS & SOUND ──────────────────────────────── */}
          {activeTab === "notifications" && (
            <div className="space-y-8">
              <div className="border-b border-[var(--admin-border)]/70 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                    Notifications & Sound Alerts
                  </h2>
                  <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                    Configure real-time audio bells for incoming live orders and admin email alert triggers.
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={testAudioChime}
                  className="text-xs h-9 px-3.5 shrink-0"
                >
                  <Volume2 size={14} className="mr-1.5 text-[var(--admin-primary)]" />
                  Play Test Sound
                </Button>
              </div>

              <div className="space-y-3.5">
                {/* Audio Chime Card */}
                <div
                  onClick={() =>
                    updateSetting(
                      "notifications",
                      "soundAlertsEnabled",
                      !settings.notifications.soundAlertsEnabled
                    )
                  }
                  className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-[10px] bg-[var(--admin-surface-2)] text-[var(--admin-primary)] mt-0.5">
                      <Volume2 size={17} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                        Live Order Audio Chime
                      </div>
                      <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                        Plays a pleasant bell sound when a customer places a new order in real time.
                      </div>
                    </div>
                  </div>

                  <div className="pointer-events-none">
                    <Toggle
                      checked={settings.notifications.soundAlertsEnabled}
                      onCheckedChange={() => {}}
                    />
                  </div>
                </div>

                {/* New Order Email Alert */}
                <div
                  onClick={() =>
                    updateSetting(
                      "notifications",
                      "newOrderEmailAlerts",
                      !settings.notifications.newOrderEmailAlerts
                    )
                  }
                  className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      New Order Email Alerts
                    </div>
                    <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      Send a transaction notification to {settings.security.adminEmail} when an order arrives.
                    </div>
                  </div>
                  <div className="pointer-events-none">
                    <Toggle
                      checked={settings.notifications.newOrderEmailAlerts}
                      onCheckedChange={() => {}}
                    />
                  </div>
                </div>

                {/* Low Stock Email Alert */}
                <div
                  onClick={() =>
                    updateSetting(
                      "notifications",
                      "lowStockEmailAlerts",
                      !settings.notifications.lowStockEmailAlerts
                    )
                  }
                  className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      Low-Stock Email Notifications
                    </div>
                    <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      Notify admin immediately when any SKU remaining count drops to 5 units or below.
                    </div>
                  </div>
                  <div className="pointer-events-none">
                    <Toggle
                      checked={settings.notifications.lowStockEmailAlerts}
                      onCheckedChange={() => {}}
                    />
                  </div>
                </div>

                {/* Daily Sales Summary */}
                <div
                  onClick={() =>
                    updateSetting(
                      "notifications",
                      "dailySalesDigest",
                      !settings.notifications.dailySalesDigest
                    )
                  }
                  className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      Daily Sales Digest
                    </div>
                    <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      Send an executive sales summary email at 11:59 PM IST daily with gross revenue and top SKUs.
                    </div>
                  </div>
                  <div className="pointer-events-none">
                    <Toggle
                      checked={settings.notifications.dailySalesDigest}
                      onCheckedChange={() => {}}
                    />
                  </div>
                </div>

                {/* Customer SMS Dispatch */}
                <div
                  onClick={() =>
                    updateSetting(
                      "notifications",
                      "customerSmsDispatched",
                      !settings.notifications.customerSmsDispatched
                    )
                  }
                  className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      Customer SMS Dispatch Tracking
                    </div>
                    <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      Send automated SMS with courier tracking link when orders are fulfilled.
                    </div>
                  </div>
                  <div className="pointer-events-none">
                    <Toggle
                      checked={settings.notifications.customerSmsDispatched}
                      onCheckedChange={() => {}}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 6: SECURITY & ACCESS ──────────────────────────────────── */}
          {activeTab === "security" && (
            <div className="space-y-8">
              <div className="border-b border-[var(--admin-border)]/70 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[17px] sm:text-[18px] font-bold text-[var(--admin-text-primary)] font-heading">
                    Super Admin Security & Access Controls
                  </h2>
                  <p className="text-[13px] text-[var(--admin-text-muted)] mt-1">
                    Primary root credentials, two-factor authentication, and portal session security.
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTwoFactorModalOpen(true)}
                  className="text-xs h-9 px-3.5 shrink-0"
                >
                  <Smartphone size={14} className="mr-1.5 text-[var(--admin-primary)]" />
                  Configure 2FA Authenticator
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Super Admin Display Name
                  </label>
                  <Input
                    value={settings.security.adminDisplayName}
                    onChange={(e) => updateSetting("security", "adminDisplayName", e.target.value)}
                    placeholder="Santhosh (Admin)"
                    className="h-11 text-sm rounded-[10px]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Super Admin Account Email
                  </label>
                  <Input
                    type="email"
                    value={settings.security.adminEmail}
                    onChange={(e) => updateSetting("security", "adminEmail", e.target.value)}
                    placeholder="admin@veyro.in"
                    className="h-11 text-sm rounded-[10px]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Session Inactivity Timeout
                  </label>
                  <Select
                    value={String(settings.security.sessionTimeoutMinutes)}
                    className="h-11 text-sm rounded-[10px]"
                    onChange={(e) => updateSetting("security", "sessionTimeoutMinutes", Number(e.target.value))}
                    options={[
                      { value: "15", label: "15 Minutes (Strict Security)" },
                      { value: "60", label: "1 Hour (Recommended)" },
                      { value: "240", label: "4 Hours" },
                      { value: "1440", label: "24 Hours" },
                    ]}
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="text-[13px] font-medium text-[var(--admin-text-primary)] mb-2">
                    Access Permission Level
                  </div>
                  <div className="h-11 px-3.5 rounded-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)] flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--admin-text-primary)]">Super Administrator</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-medium">
                      Full Root Access
                    </span>
                  </div>
                </div>
              </div>

              {/* 2FA Status Card */}
              <div
                onClick={() =>
                  updateSetting("security", "twoFactorEnabled", !settings.security.twoFactorEnabled)
                }
                className="flex items-center justify-between p-4 sm:p-5 rounded-[12px] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-primary)]/50 transition-all cursor-pointer select-none"
              >
                <div>
                  <div className="text-sm font-semibold text-[var(--admin-text-primary)] flex items-center gap-2">
                    <span>Two-Factor Authentication (2FA)</span>
                    {settings.security.twoFactorEnabled && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20">
                        Protected
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Require Google Authenticator or OTP passkey verification on every new admin device login.
                  </div>
                </div>

                <div className="pointer-events-none">
                  <Toggle checked={settings.security.twoFactorEnabled} onCheckedChange={() => {}} />
                </div>
              </div>

              {/* Active Sessions List */}
              <div className="rounded-[14px] border border-[var(--admin-border)] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-[var(--admin-text-primary)]">
                    Active Admin Sessions
                  </div>
                  <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                    2 devices recognized
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between p-3.5 rounded-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-primary)] shrink-0">
                        <Laptop size={16} />
                      </div>
                      <div>
                        <div className="font-semibold text-[var(--admin-text-primary)] text-[13px] flex items-center gap-2">
                          <span>Linux x64 · Chrome 130.0</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-medium">Current Session</span>
                        </div>
                        <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                          IP: 192.168.1.104 · Bengaluru, IN
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-600">Active Now</span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-[10px] bg-[var(--admin-surface-2)] border border-[var(--admin-border)]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-[8px] bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-text-muted)] shrink-0">
                        <Smartphone size={16} />
                      </div>
                      <div>
                        <div className="font-semibold text-[var(--admin-text-primary)] text-[13px]">
                          Apple iPhone · Mobile Safari 18.1
                        </div>
                        <div className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                          IP: 49.37.12.89 · Mumbai, IN
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-[var(--admin-text-muted)]">Last active 2 hrs ago</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL 1: ADD STAFF MEMBER ───────────────────────────────────────── */}
      {addStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <UserPlus size={18} className="text-[var(--admin-primary)]" />
                <h3 className="text-sm font-bold text-[var(--admin-text-primary)] font-heading">
                  Add Staff Team Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddStaffModalOpen(false)}
                className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--admin-text-muted)]">
              Create employee credentials and assign an operational role with restricted module access.
            </p>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Full Name
                </label>
                <Input
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Arun Sethupathi"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Work Email Address
                </label>
                <Input
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="e.g. arun@veyro.in"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Assigned Operational Role
                </label>
                <Select
                  value={newStaffRoleId}
                  onChange={(e) => setNewStaffRoleId(e.target.value)}
                  options={settings.rbac.roles.map((r) => ({
                    value: r.id,
                    label: `${r.name} (${r.isSystem ? "Standard" : "Custom"})`,
                  }))}
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Temporary Password
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    value={newStaffPassword}
                    onChange={(e) => setNewStaffPassword(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setNewStaffPassword(`Veyro#${Math.floor(1000 + Math.random() * 9000)}`)
                    }
                    className="text-xs shrink-0"
                  >
                    Generate
                  </Button>
                </div>
                <p className="text-[10px] text-[var(--admin-text-muted)] mt-1">
                  Staff member will be prompted to set their permanent password on initial login.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAddStaffModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddStaffMember}
                className="text-xs"
              >
                Create Account & Invite
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: CREATE CUSTOM ROLE ─────────────────────────────────────── */}
      {createRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <Shield size={18} className="text-[var(--admin-primary)]" />
                <h3 className="text-sm font-bold text-[var(--admin-text-primary)] font-heading">
                  Create Custom Role
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateRoleModalOpen(false)}
                className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--admin-text-muted)]">
              Define a tailored operational role. You can customize its exact module permissions immediately after creation.
            </p>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Role Title
                </label>
                <Input
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Warehouse Logistics Specialist"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[var(--admin-text-primary)] mb-1">
                  Role Purpose & Description
                </label>
                <Input
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="e.g. Manages parcel packing, dispatch labels, and courier handovers"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCreateRoleModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleCreateCustomRole}
                className="text-xs"
              >
                Save Role & Configure
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: 2FA CONFIGURATION ───────────────────────────────────────── */}
      {twoFactorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <QrCode size={18} className="text-[var(--admin-primary)]" />
                <h3 className="text-sm font-bold text-[var(--admin-text-primary)] font-heading">
                  Configure Authenticator App
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTwoFactorModalOpen(false)}
                className="p-1 rounded-[6px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--admin-text-muted)]">
              Scan this QR code with Google Authenticator, 1Password, or Authy to generate your 6-digit TOTP codes.
            </p>

            {/* Simulated Clean SVG QR Code */}
            <div className="flex justify-center p-4 bg-white rounded-[12px] border border-neutral-200">
              <svg width="140" height="140" viewBox="0 0 140 140" fill="none">
                <rect width="140" height="140" fill="white" />
                <rect x="10" y="10" width="40" height="40" rx="4" fill="#0F172A" />
                <rect x="18" y="18" width="24" height="24" rx="2" fill="white" />
                <rect x="24" y="24" width="12" height="12" fill="#0F172A" />

                <rect x="90" y="10" width="40" height="40" rx="4" fill="#0F172A" />
                <rect x="98" y="18" width="24" height="24" rx="2" fill="white" />
                <rect x="104" y="24" width="12" height="12" fill="#0F172A" />

                <rect x="10" y="90" width="40" height="40" rx="4" fill="#0F172A" />
                <rect x="18" y="98" width="24" height="24" rx="2" fill="white" />
                <rect x="24" y="104" width="12" height="12" fill="#0F172A" />

                <rect x="58" y="14" width="8" height="8" fill="#0F172A" />
                <rect x="72" y="22" width="8" height="8" fill="#0F172A" />
                <rect x="58" y="34" width="8" height="8" fill="#0F172A" />
                <rect x="24" y="62" width="8" height="8" fill="#0F172A" />
                <rect x="42" y="62" width="8" height="8" fill="#0F172A" />
                <rect x="62" y="58" width="14" height="14" fill="#0F172A" />
                <rect x="84" y="62" width="8" height="8" fill="#0F172A" />
                <rect x="108" y="62" width="8" height="8" fill="#0F172A" />
                <rect x="62" y="84" width="8" height="8" fill="#0F172A" />
                <rect x="80" y="90" width="12" height="12" fill="#0F172A" />
                <rect x="102" y="94" width="8" height="8" fill="#0F172A" />
                <rect x="62" y="112" width="8" height="8" fill="#0F172A" />
                <rect x="90" y="118" width="14" height="14" fill="#0F172A" />
              </svg>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[var(--admin-text-muted)] mb-1">
                Manual Setup Key
              </div>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value="VYRO-8841-K9X2-M07Q"
                  className="font-mono text-xs text-center tracking-widest bg-[var(--admin-surface-2)]"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyToClipboard("VYRO-8841-K9X2-M07Q", "2fa")}
                  className="shrink-0 text-xs"
                >
                  {copiedKey === "2fa" ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                </Button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[var(--admin-text-primary)] mb-1">
                Enter 6-Digit Authenticator Code
              </div>
              <Input
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="e.g. 582914"
                className="font-mono text-center tracking-widest text-sm"
              />
            </div>

            {twoFactorVerified && (
              <div className="p-2.5 rounded-[8px] bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                <span>Authenticator paired successfully! 2FA is active.</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTwoFactorModalOpen(false)}
                className="text-xs"
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (twoFactorCode.length === 6) {
                    setTwoFactorVerified(true);
                    updateSetting("security", "twoFactorEnabled", true);
                    triggerToast("Two-Factor Authentication verified and enabled");
                    setTimeout(() => setTwoFactorModalOpen(false), 1500);
                  } else {
                    triggerToast("Please enter a valid 6-digit code");
                  }
                }}
                className="text-xs"
              >
                Verify & Activate
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating System Confirmation Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 bg-[var(--admin-primary)] text-white text-xs font-semibold rounded-[10px] shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
