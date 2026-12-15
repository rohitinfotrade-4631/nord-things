import React from "react";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import {
  getCmsConfig,
  getDb,
  mapMenuItemRow,
  mapOrderRow,
  mapReservationRow,
} from "@/lib/db";
import { ReceptionDeskClient } from "@/components/ReceptionDeskClient";

export const dynamic = "force-dynamic";

export default async function ReceptionPage() {
  const session = await getStaffSession();
  if (!session) {
    redirect("/reception/login");
  }

  const db = getDb();
  const cms = getCmsConfig(db);
  const orders = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC")
    .all()
    .map((r) => mapOrderRow(r as Record<string, unknown>));

  const reservations = db
    .prepare("SELECT * FROM reservations ORDER BY date ASC, time ASC")
    .all()
    .map((r) => mapReservationRow(r as Record<string, unknown>));

  const menuItems = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       WHERE m.is_available = 1
       ORDER BY m.display_order ASC, m.name ASC`
    )
    .all()
    .map((r) => mapMenuItemRow(r as Record<string, unknown>));

  return (
    <ReceptionDeskClient
      initialOrders={orders}
      initialReservations={reservations}
      menuItems={menuItems}
      gstPercent={cms.commerce.gstPercent}
      username={session.sub}
    />
  );
}
