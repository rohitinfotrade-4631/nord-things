import React from "react";
import { getCmsConfig, getDb, mapCategoryRow, mapMenuItemRow } from "@/lib/db";
import { QrMenuClient } from "@/components/QrMenuClient";

export const dynamic = "force-dynamic";

export default async function QrMenuPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const params = await searchParams;
  const db = getDb();
  const cms = getCmsConfig(db);

  const categories = db
    .prepare("SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC")
    .all()
    .map((r) => mapCategoryRow(r as Record<string, unknown>));

  const items = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       WHERE m.is_available = 1 AND c.is_active = 1 AND COALESCE(m.show_on_qr, 1) = 1
       ORDER BY m.display_order ASC, m.name ASC`
    )
    .all()
    .map((r) => mapMenuItemRow(r as Record<string, unknown>));

  return (
    <QrMenuClient
      categories={categories}
      items={items}
      brandName={cms.brand.name}
      tagline={cms.brand.tagline}
      tableName={params.table}
    />
  );
}
