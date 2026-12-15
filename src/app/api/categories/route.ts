import { NextRequest, NextResponse } from "next/server";
import { getDb, mapCategoryRow, newId, slugify } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM categories ORDER BY display_order ASC, name ASC").all();
  return NextResponse.json({
    categories: rows.map((r) => mapCategoryRow(r as Record<string, unknown>)),
  });
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const db = getDb();
    const id = newId("cat");
    let slug = slugify(body.slug || name);
    const existing = db.prepare("SELECT id FROM categories WHERE slug = ?").get(slug);
    if (existing) {
      slug = `${slug}-${id.slice(-4)}`;
    }

    const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM categories").get() as { m: number };
    const displayOrder = typeof body.display_order === "number" ? body.display_order : maxOrder.m + 1;

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO categories (id, name, slug, description, image_url, icon, display_order, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      name,
      slug,
      String(body.description || ""),
      String(body.image_url || "/images/hero-interior.jpg"),
      String(body.icon || "UtensilsCrossed"),
      displayOrder,
      body.is_active === false ? 0 : 1,
      now
    );

    const created = db.prepare("SELECT * FROM categories WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ category: mapCategoryRow(created) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/categories error:", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const db = getDb();

    // Batch reorder support
    if (Array.isArray(body.order)) {
      const stmt = db.prepare("UPDATE categories SET display_order = ? WHERE id = ?");
      const tx = db.transaction((items: { id: string; display_order: number }[]) => {
        for (const item of items) {
          stmt.run(item.display_order, item.id);
        }
      });
      tx(body.order);
      return NextResponse.json({ ok: true });
    }

    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Category id is required" }, { status: 400 });
    }

    const existing = db.prepare("SELECT * FROM categories WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    db.prepare(`
      UPDATE categories
      SET name = ?, description = ?, image_url = ?, icon = ?, display_order = ?, is_active = ?
      WHERE id = ?
    `).run(
      body.name !== undefined ? String(body.name).trim() : existing.name,
      body.description !== undefined ? String(body.description) : existing.description,
      body.image_url !== undefined ? String(body.image_url) : existing.image_url,
      body.icon !== undefined ? String(body.icon) : existing.icon || "UtensilsCrossed",
      body.display_order !== undefined ? Number(body.display_order) : existing.display_order,
      body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
      id
    );

    const updated = db.prepare("SELECT * FROM categories WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ category: mapCategoryRow(updated) });
  } catch (err) {
    console.error("PUT /api/categories error:", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Category id is required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
