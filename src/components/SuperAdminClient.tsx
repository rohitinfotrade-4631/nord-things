"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Building2,
  CreditCard,
  Database,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  QrCode,
  Shield,
  Store,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardShell, usePanelTheme, type NavGroup } from "@/components/DashboardShell";
import { SuperAdminBusiness } from "@/components/super-admin/SuperAdminBusiness";
import { SuperAdminPlatform } from "@/components/super-admin/SuperAdminPlatform";
import { QrMenuStudioPanel } from "@/components/QrMenuStudioPanel";
import { MenuAndCmsManager } from "@/components/MenuAndCmsManager";
import type { Category, CmsConfig, MenuItem } from "@/types";
import type {
  ApiKeyRecord,
  BackupLog,
  PlatformInvoice,
  PlatformUser,
  RestaurantRecord,
  SecurityLog,
  SubscriptionPlan,
  SupportTicket,
  SystemHealth,
  WebhookRecord,
} from "@/components/super-admin/SuperAdminTypes";

interface Props {
  username: string;
  initialRestaurants: RestaurantRecord[];
  initialPlans: SubscriptionPlan[];
  initialInvoices: PlatformInvoice[];
  initialUsers: PlatformUser[];
  initialSecurityLogs: SecurityLog[];
  initialSupportTickets: SupportTicket[];
  initialApiKeys: ApiKeyRecord[];
  initialWebhooks: WebhookRecord[];
  initialBackups: BackupLog[];
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialCms: CmsConfig;
  initialWhatsapp: string;
  initialSystemHealth: SystemHealth;
}

export function SuperAdminClient({
  username,
  initialRestaurants,
  initialPlans,
  initialInvoices,
  initialUsers,
  initialSecurityLogs,
  initialSupportTickets,
  initialApiKeys,
  initialWebhooks,
  initialBackups,
  initialCategories,
  initialItems,
  initialCms,
  initialWhatsapp,
  initialSystemHealth,
}: Props) {
  const router = useRouter();
  const [theme, toggleTheme] = usePanelTheme();
  const [activeId, setActiveId] = useState("dashboard");

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [cms, setCms] = useState<CmsConfig>(initialCms);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsapp);

  const [restaurants, setRestaurants] = useState<RestaurantRecord[]>(initialRestaurants);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(initialPlans);
  const [invoices, setInvoices] = useState<PlatformInvoice[]>(initialInvoices);
  const [users, setUsers] = useState<PlatformUser[]>(initialUsers);
  const [securityLogs] = useState<SecurityLog[]>(initialSecurityLogs);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(initialSupportTickets);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>(initialApiKeys);
  const [webhooks, setWebhooks] = useState<WebhookRecord[]>(initialWebhooks);
  const [backups, setBackups] = useState<BackupLog[]>(initialBackups);

  const openTickets = supportTickets.filter((t) => t.status !== "resolved").length;

  const navGroups: NavGroup[] = [
    {
      title: "Overview",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Restaurant Management",
      items: [
        { id: "restaurants", label: "Multi-Restaurant Management", icon: Building2 },
        { id: "plans", label: "Subscriptions", icon: Layers },
        { id: "billing", label: "Billing", icon: CreditCard },
        { id: "menu-cms", label: "Menu & Categories", icon: UtensilsCrossed },
        { id: "site-cms", label: "Website & Brand CMS", icon: Globe },
        { id: "qr", label: "QR Menu Studio", icon: QrCode },
      ],
    },
    {
      title: "Analytics",
      items: [{ id: "revenue", label: "Revenue Analytics", icon: TrendingUp }],
    },
    {
      title: "Platform Administration",
      items: [
        { id: "users", label: "User Control", icon: Users },
        { id: "security", label: "Security", icon: Shield },
        { id: "monitoring", label: "System Monitoring", icon: Activity },
        { id: "backups", label: "Backups", icon: Database },
        {
          id: "support",
          label: "Support",
          icon: LifeBuoy,
          badge: openTickets > 0 ? openTickets : undefined,
        },
        { id: "api", label: "API Management", icon: KeyRound },
      ],
    },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/super-admin/login");
    router.refresh();
  };

  return (
    <DashboardShell
      portalName="Nord Platform"
      portalSubtitle="Super Admin Console"
      navGroups={navGroups}
      activeId={activeId}
      onSelect={setActiveId}
      username={username}
      roleLabel="Super Admin"
      onLogout={handleLogout}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerActions={
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:opacity-80"
        >
          <Store className="h-3.5 w-3.5" />
          Restaurant Admin
        </Link>
      }
    >
      {(activeId === "dashboard" ||
        activeId === "restaurants" ||
        activeId === "plans" ||
        activeId === "billing" ||
        activeId === "revenue") && (
        <SuperAdminBusiness
          mode={activeId}
          theme={theme}
          restaurants={restaurants}
          plans={plans}
          invoices={invoices}
          securityLogs={securityLogs}
          systemHealth={initialSystemHealth}
          onRestaurantsChange={setRestaurants}
          onPlansChange={setPlans}
          onInvoicesChange={setInvoices}
        />
      )}

      {(activeId === "users" ||
        activeId === "security" ||
        activeId === "monitoring" ||
        activeId === "backups" ||
        activeId === "support" ||
        activeId === "api") && (
        <SuperAdminPlatform
          mode={activeId}
          theme={theme}
          restaurants={restaurants}
          users={users}
          securityLogs={securityLogs}
          systemHealth={initialSystemHealth}
          backups={backups}
          supportTickets={supportTickets}
          apiKeys={apiKeys}
          webhooks={webhooks}
          onUsersChange={setUsers}
          onBackupsChange={setBackups}
          onTicketsChange={setSupportTickets}
          onApiKeysChange={(keys, hooks) => {
            setApiKeys(keys);
            setWebhooks(hooks);
          }}
        />
      )}
      {activeId === "qr" && (
        <QrMenuStudioPanel theme={theme} restaurants={restaurants} />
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
