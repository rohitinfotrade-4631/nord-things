import React from "react";
import { getCmsConfig, getDb, mapCategoryRow, mapMenuItemRow } from "@/lib/db";
import { NordHomeClient } from "@/components/NordHomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();

  const categories = db
    .prepare("SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC")
    .all()
    .map((r) => mapCategoryRow(r as Record<string, unknown>));

  const items = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       WHERE m.is_available = 1 AND c.is_active = 1 AND COALESCE(m.show_on_public, 1) = 1
       ORDER BY m.display_order ASC, m.name ASC`
    )
    .all()
    .map((r) => mapMenuItemRow(r as Record<string, unknown>));

  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;

  const cms = getCmsConfig(db);

  return (
    <NordHomeClient
      initialCategories={categories}
      initialItems={items}
      whatsappNumber={waRow?.value || "919876543210"}
      cms={cms}
    />
  );
}
