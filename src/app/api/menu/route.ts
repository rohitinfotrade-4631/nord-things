import { NextRequest, NextResponse } from "next/server";
import { getDb, mapCategoryRow, mapMenuItemRow } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const includeAll = req.nextUrl.searchParams.get("all") === "1";
    const isAdmin = includeAll ? Boolean(await getAdminSession()) : false;

    const catSql = isAdmin
      ? "SELECT * FROM categories ORDER BY display_order ASC, name ASC"
      : "SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC";

    const itemSql = isAdmin
      ? `SELECT m.*, c.name as category_name, c.slug as category_slug
         FROM menu_items m
         JOIN categories c ON m.category_id = c.id
         ORDER BY m.display_order ASC, m.name ASC`
      : `SELECT m.*, c.name as category_name, c.slug as category_slug
         FROM menu_items m
         JOIN categories c ON m.category_id = c.id
         WHERE m.is_available = 1 AND c.is_active = 1
         ORDER BY m.display_order ASC, m.name ASC`;

    const categories = db.prepare(catSql).all().map((r) => mapCategoryRow(r as Record<string, unknown>));
    const items = db.prepare(itemSql).all().map((r) => mapMenuItemRow(r as Record<string, unknown>));

    const waRow = db.prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'").get() as
      | { value: string }
      | undefined;

    return NextResponse.json({
      categories,
      items,
      whatsappNumber: waRow?.value || "919876543210",
    });
  } catch (err) {
    console.error("GET /api/menu error:", err);
    return NextResponse.json({ error: "Failed to load menu" }, { status: 500 });
  }
}
