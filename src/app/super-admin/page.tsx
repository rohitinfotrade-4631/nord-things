import { redirect } from "next/navigation";
import { getSuperAdminSession } from "@/lib/auth";
import { getCmsConfig, getDb, mapCategoryRow, mapMenuItemRow } from "@/lib/db";
import { SuperAdminClient } from "@/components/SuperAdminClient";
import type {
  ApiKeyRecord,
  BackupLog,
  PlatformInvoice,
  PlatformUser,
  RestaurantRecord,
  SecurityLog,
  SubscriptionPlan,
  SupportTicket,
  WebhookRecord,
} from "@/components/super-admin/SuperAdminTypes";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getSuperAdminSession();
  if (!session) {
    redirect("/super-admin/login");
  }

  const db = getDb();
  const restaurants = db
    .prepare("SELECT * FROM restaurants ORDER BY created_at DESC")
    .all() as RestaurantRecord[];
  const plans = db
    .prepare("SELECT * FROM subscription_plans ORDER BY monthly_price ASC")
    .all() as SubscriptionPlan[];
  const invoices = db
    .prepare("SELECT * FROM platform_invoices ORDER BY created_at DESC")
    .all() as PlatformInvoice[];
  const users = db
    .prepare(
      "SELECT id, username, full_name, email, role, restaurant_id, is_active, last_login_at, created_at FROM platform_users ORDER BY created_at DESC"
    )
    .all() as PlatformUser[];
  const securityLogs = db
    .prepare("SELECT * FROM security_logs ORDER BY created_at DESC LIMIT 100")
    .all() as SecurityLog[];
  const supportTickets = db
    .prepare("SELECT * FROM support_tickets ORDER BY created_at DESC")
    .all() as SupportTicket[];
  const apiKeys = db
    .prepare(
      "SELECT id, name, key_prefix, permissions, is_active, requests_count, last_used_at, created_at FROM api_keys ORDER BY created_at DESC"
    )
    .all() as ApiKeyRecord[];
  const webhooks = db
    .prepare("SELECT * FROM webhooks ORDER BY created_at DESC")
    .all() as WebhookRecord[];
  const backups = db
    .prepare("SELECT * FROM backup_logs ORDER BY created_at DESC LIMIT 50")
    .all() as BackupLog[];

  const ordersCount = (db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number }).c;
  const reservationsCount = (
    db.prepare("SELECT COUNT(*) as c FROM reservations").get() as { c: number }
  ).c;
  const menuCount = (db.prepare("SELECT COUNT(*) as c FROM menu_items").get() as { c: number }).c;
  const categories = db
    .prepare("SELECT * FROM categories ORDER BY display_order ASC, name ASC")
    .all()
    .map((r) => mapCategoryRow(r as Record<string, unknown>));
  const items = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       ORDER BY m.display_order ASC, m.name ASC`
    )
    .all()
    .map((r) => mapMenuItemRow(r as Record<string, unknown>));
  const cms = getCmsConfig(db);
  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;
  const mem = process.memoryUsage();

  return (
    <SuperAdminClient
      username={session.sub}
      initialRestaurants={restaurants}
      initialPlans={plans}
      initialInvoices={invoices}
      initialUsers={users}
      initialSecurityLogs={securityLogs}
      initialSupportTickets={supportTickets}
      initialApiKeys={apiKeys}
      initialWebhooks={webhooks}
      initialBackups={backups}
      initialCategories={categories}
      initialItems={items}
      initialCms={cms}
      initialWhatsapp={waRow?.value || "919876543210"}
      initialSystemHealth={{
        dbStatus: "connected",
        ordersCount,
        reservationsCount,
        menuCount,
        uptimeSeconds: Math.floor(process.uptime()),
        memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
        heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        nodeVersion: process.version,
        environment: process.env.VERCEL ? "vercel-serverless" : "local-node",
        timestamp: new Date().toISOString(),
      }}
    />
  );
}
