import { redirect } from "next/navigation";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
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
