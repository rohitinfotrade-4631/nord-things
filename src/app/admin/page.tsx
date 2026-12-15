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
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = getDb();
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
    .map((r) => mapOrderRow(r as Record<string, unknown>));

  const reservations = db
    .prepare("SELECT * FROM reservations ORDER BY date ASC, time ASC")
    .all()
    .map((r) => mapReservationRow(r as Record<string, unknown>));

  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;

  const cms = getCmsConfig(db);

  return (
    <AdminDashboardClient
      initialCategories={categories}
      initialItems={items}
      initialOrders={orders}
      initialReservations={reservations}
      initialWhatsapp={waRow?.value || "919876543210"}
      initialCms={cms}
    />
  );
}
