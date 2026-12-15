import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import {
  getCmsConfig,
  getDb,
  mapCategoryRow,
  mapMenuItemRow,
  mapOrderRow,
  mapReservationRow,
} from "@/lib/db";
import { getPosOverview } from "@/lib/db-pos";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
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

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = getDb();
  const restId = session.restaurantId || "rest-nord-flagship";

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

  const orders = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        ...mapOrderRow(row),
        priority: (row.priority as AdminOrder["priority"]) || "normal",
        payment_method: String(row.payment_method || "UPI"),
        discount: Number(row.discount || 0),
      };
    });

  const reservations = db
    .prepare("SELECT * FROM reservations ORDER BY date ASC, time ASC")
    .all()
    .map((r) => mapReservationRow(r as Record<string, unknown>));

  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;

  const inventory = db
    .prepare("SELECT * FROM inventory_items WHERE restaurant_id = ? ORDER BY name ASC")
    .all(restId) as InventoryItem[];

  const inventoryLogs = db
    .prepare(
      "SELECT * FROM inventory_logs WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 40"
    )
    .all(restId) as InventoryLog[];

  const staff = db
    .prepare("SELECT * FROM staff_members WHERE restaurant_id = ? ORDER BY created_at DESC")
    .all(restId) as StaffMember[];

  const expenses = db
    .prepare("SELECT * FROM expenses WHERE restaurant_id = ? ORDER BY expense_date DESC")
    .all(restId) as ExpenseRecord[];

  const loyaltyAccounts = db
    .prepare("SELECT * FROM loyalty_accounts WHERE restaurant_id = ? ORDER BY points_balance DESC")
    .all(restId) as LoyaltyAccount[];

  const loyaltyCampaigns = db
    .prepare("SELECT * FROM loyalty_campaigns WHERE restaurant_id = ? ORDER BY created_at DESC")
    .all(restId) as LoyaltyCampaign[];

  const whatsappLogs = db
    .prepare("SELECT * FROM whatsapp_logs WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(restId) as WhatsAppLog[];

  const cms = getCmsConfig(db);
  const posData = getPosOverview(db, restId, Number(cms.commerce?.gstPercent ?? 5)) as unknown as PosOverviewData;

  return (
    <AdminDashboardClient
      username={session.sub}
      role={session.role}
      initialCategories={categories}
      initialItems={items}
      initialOrders={orders}
      initialReservations={reservations}
      initialWhatsapp={waRow?.value || "919876543210"}
      initialInventory={inventory}
      initialInventoryLogs={inventoryLogs}
      initialStaff={staff}
      initialExpenses={expenses}
      initialLoyaltyAccounts={loyaltyAccounts}
      initialLoyaltyCampaigns={loyaltyCampaigns}
      initialWhatsappLogs={whatsappLogs}
      initialPosData={posData}
      initialCms={cms}
    />
  );
}
