"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Award,
  BarChart3,
  Bot,
  Calendar,
  ChefHat,
  CreditCard,
  Globe,
  LayoutDashboard,
  MessageCircle,
  Package,
  QrCode,
  Receipt,
  Shield,
  UserCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardShell, usePanelTheme, type NavGroup } from "@/components/DashboardShell";
import { AdminOverviewAnalytics } from "@/components/admin/AdminOverviewAnalytics";
import { AdminPosKds } from "@/components/admin/AdminPosKds";
import { AdminOperations } from "@/components/admin/AdminOperations";
import { AdminCustomerGrowth } from "@/components/admin/AdminCustomerGrowth";
import { AdminReservationsAi } from "@/components/admin/AdminReservationsAi";
import { QrMenuStudioPanel } from "@/components/QrMenuStudioPanel";
import { MenuAndCmsManager } from "@/components/MenuAndCmsManager";
import type {
  AdminOrder,
  ExpenseRecord,
  InventoryItem,
  InventoryLog,
  LoyaltyAccount,
  LoyaltyCampaign,
  PosOverviewData,
  StaffMember,
  WhatsAppLog,
} from "@/components/admin/AdminTypes";
import type { Category, CmsConfig, MenuItem, ReservationRecord } from "@/types";

interface AdminDashboardClientProps {
  username: string;
  role: "admin" | "superadmin";
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialOrders: AdminOrder[];
  initialReservations: ReservationRecord[];
  initialWhatsapp: string;
  initialInventory: InventoryItem[];
  initialInventoryLogs: InventoryLog[];
  initialStaff: StaffMember[];
  initialExpenses: ExpenseRecord[];
  initialLoyaltyAccounts: LoyaltyAccount[];
  initialLoyaltyCampaigns: LoyaltyCampaign[];
  initialWhatsappLogs: WhatsAppLog[];
  initialPosData: PosOverviewData;
  initialCms: CmsConfig;
}

export function AdminDashboardClient({
  username,
  role,
  initialCategories,
  initialItems,
  initialOrders,
  initialReservations,
  initialWhatsapp,
  initialInventory,
  initialInventoryLogs,
  initialStaff,
  initialExpenses,
  initialLoyaltyAccounts,
  initialLoyaltyCampaigns,
  initialWhatsappLogs,
  initialPosData,
  initialCms,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [theme, toggleTheme] = usePanelTheme();
  const [activeId, setActiveId] = useState("dashboard");

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [cms, setCms] = useState<CmsConfig>(initialCms);

  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [reservations, setReservations] = useState<ReservationRecord[]>(initialReservations);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(initialInventoryLogs);
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(initialExpenses);
  const [loyaltyAccounts, setLoyaltyAccounts] = useState<LoyaltyAccount[]>(initialLoyaltyAccounts);
  const [loyaltyCampaigns, setLoyaltyCampaigns] = useState<LoyaltyCampaign[]>(initialLoyaltyCampaigns);
  const [whatsappLogs, setWhatsappLogs] = useState<WhatsAppLog[]>(initialWhatsappLogs);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsapp);

  const pendingKitchenCount = orders.filter((o) =>
    ["pending", "preparing"].includes(o.status)
  ).length;
  const lowStockCount = inventory.filter((i) => i.current_stock <= i.min_stock).length;
  const pendingResCount = reservations.filter((r) => r.status === "pending").length;

  const navGroups: NavGroup[] = [
    {
      title: "Overview",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Restaurant Operations",
      items: [
        { id: "analytics", label: "Sales Analytics", icon: BarChart3 },
        { id: "pos", label: "POS", icon: CreditCard },
        {
          id: "inventory",
          label: "Inventory Management",
          icon: Package,
          badge: lowStockCount > 0 ? lowStockCount : undefined,
        },
        {
          id: "kds",
          label: "Kitchen Display System (KDS)",
          icon: ChefHat,
          badge: pendingKitchenCount > 0 ? pendingKitchenCount : undefined,
        },
        { id: "staff", label: "Staff Management", icon: UserCheck },
        { id: "menu-cms", label: "Menu & Categories", icon: UtensilsCrossed },
        { id: "qr", label: "QR Menu Studio", icon: QrCode },
      ],
    },
    {
      title: "Customer Management",
      items: [
        { id: "crm", label: "CRM", icon: Users },
        { id: "loyalty", label: "Loyalty & Rewards", icon: Award },
        { id: "whatsapp", label: "WhatsApp Automation", icon: MessageCircle },
      ],
    },
    {
      title: "Business Management",
      items: [
        { id: "expenses", label: "Expenses", icon: Receipt },
        {
          id: "reservations",
          label: "Reservations",
          icon: Calendar,
          badge: pendingResCount > 0 ? pendingResCount : undefined,
        },
        { id: "site-cms", label: "Website & Brand CMS", icon: Globe },
        { id: "ai", label: "AI Assistant", icon: Bot },
      ],
    },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <DashboardShell
      portalName="Nord Things"
      portalSubtitle="Restaurant Operations"
      navGroups={navGroups}
      activeId={activeId}
      onSelect={setActiveId}
      username={username}
      roleLabel={role === "superadmin" ? "Super Admin" : "Restaurant Admin"}
      onLogout={handleLogout}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerActions={
        role === "superadmin" ? (
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857]/15 px-3 py-1.5 text-xs font-medium text-[#D4A857] border border-[#D4A857]/30 hover:bg-[#D4A857]/25"
          >
            <Shield className="h-3.5 w-3.5" />
            Super Admin
          </Link>
        ) : null
      }
    >
      {(activeId === "dashboard" || activeId === "analytics") && (
        <AdminOverviewAnalytics
          mode={activeId}
          theme={theme}
          orders={orders}
          reservations={reservations}
          inventory={inventory}
          expenses={expenses}
          categories={categories}
          items={items}
          onNavigate={setActiveId}
        />
      )}

      {(activeId === "pos" || activeId === "kds") && (
        <AdminPosKds
          mode={activeId}
          theme={theme}
          categories={categories}
          items={items}
          orders={orders}
          initialPosData={initialPosData}
          onOrderCreated={(order) => setOrders((prev) => [order, ...prev])}
          onOrderUpdated={(order) =>
            setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)))
          }
          onRefreshOrders={async () => {
            const res = await fetch("/api/orders");
            if (res.ok) {
              const d = await res.json();
              if (Array.isArray(d.orders)) setOrders(d.orders);
            }
          }}
        />
      )}

      {(activeId === "inventory" || activeId === "staff" || activeId === "expenses") && (
        <AdminOperations
          mode={activeId}
          theme={theme}
          inventory={inventory}
          inventoryLogs={inventoryLogs}
          staff={staff}
          expenses={expenses}
          orders={orders}
          onInventoryChange={(nextInv, nextLogs) => {
            setInventory(nextInv);
            if (nextLogs) setInventoryLogs(nextLogs);
          }}
          onStaffChange={setStaff}
          onExpensesChange={setExpenses}
        />
      )}

      {(activeId === "crm" || activeId === "loyalty" || activeId === "whatsapp") && (
        <AdminCustomerGrowth
          mode={activeId}
          theme={theme}
          orders={orders}
          reservations={reservations}
          loyaltyAccounts={loyaltyAccounts}
          loyaltyCampaigns={loyaltyCampaigns}
          whatsappLogs={whatsappLogs}
          whatsappNumber={whatsappNumber}
          onLoyaltyChange={(accs, camps) => {
            setLoyaltyAccounts(accs);
            setLoyaltyCampaigns(camps);
          }}
          onWhatsappLog={(log) => setWhatsappLogs((prev) => [log, ...prev])}
          onWhatsappNumberSaved={setWhatsappNumber}
        />
      )}

      {(activeId === "reservations" || activeId === "ai") && (
        <AdminReservationsAi
          mode={activeId}
          theme={theme}
          reservations={reservations}
          onReservationUpdated={(r) =>
            setReservations((prev) => prev.map((item) => (item.id === r.id ? r : item)))
          }
        />
      )}

      {activeId === "qr" && (
        <QrMenuStudioPanel theme={theme} tables={initialPosData.tables} />
      )}

      {(activeId === "menu-cms" || activeId === "site-cms") && (
        <MenuAndCmsManager
          mode={activeId === "menu-cms" ? "menu" : "cms"}
          theme={theme}
          categories={categories}
          items={items}
          cms={cms}
          whatsappNumber={whatsappNumber}
          onCategoriesChange={setCategories}
          onItemsChange={setItems}
          onCmsSaved={(nextCms, nextWa) => {
            setCms(nextCms);
            setWhatsappNumber(nextWa);
          }}
        />
      )}
    </DashboardShell>
  );
}
