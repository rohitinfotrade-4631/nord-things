import { NextRequest, NextResponse } from "next/server";
import { getDb, mapMenuItemRow, newId, slugify } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       ORDER BY m.display_order ASC, m.name ASC`
    )
    .all();
  return NextResponse.json({
    items: rows.map((r) => mapMenuItemRow(r as Record<string, unknown>)),
  });
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const categoryId = String(body.category_id || "").trim();
    const price = Number(body.price);

    if (!name || !categoryId || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { error: "Name, category_id, and valid price are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = newId("item");
    const slug = `${slugify(name)}-${id.slice(-4)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO menu_items (
        id, category_id, name, slug, description, full_description, price, image_url,
        is_veg, is_bestseller, is_chef_special, is_available,
        sizes_json, variations_json, customizations_json, prep_time, calories, display_order,
        show_on_public, show_on_qr, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      categoryId,
      name,
      slug,
      String(body.description || ""),
      String(body.full_description || body.description || ""),
      Math.round(price),
      String(body.image_url || "/images/story-beef.jpg"),
      body.is_veg === false ? 0 : 1,
      body.is_bestseller ? 1 : 0,
      body.is_chef_special ? 1 : 0,
      body.is_available === false ? 0 : 1,
      JSON.stringify(Array.isArray(body.sizes) ? body.sizes : []),
      JSON.stringify(Array.isArray(body.variations) ? body.variations : []),
      JSON.stringify(Array.isArray(body.customizations) ? body.customizations : []),
      String(body.prep_time || "15 mins"),
      String(body.calories || ""),
      Number(body.display_order || 0),
      body.show_on_public === false ? 0 : 1,
      body.show_on_qr === false ? 0 : 1,
      now
    );

    const created = db
      .prepare(
        `SELECT m.*, c.name as category_name, c.slug as category_slug
         FROM menu_items m JOIN categories c ON m.category_id = c.id
         WHERE m.id = ?`
      )
      .get(id) as Record<string, unknown>;

    return NextResponse.json({ item: mapMenuItemRow(created) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/items error:", err);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Item id is required" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    db.prepare(`
      UPDATE menu_items SET
        category_id = ?,
        name = ?,
        description = ?,
        full_description = ?,
        price = ?,
        image_url = ?,
        is_veg = ?,
        is_bestseller = ?,
        is_chef_special = ?,
        is_available = ?,
        sizes_json = ?,
        variations_json = ?,
        customizations_json = ?,
        prep_time = ?,
        calories = ?,
        display_order = ?,
        show_on_public = ?,
        show_on_qr = ?
      WHERE id = ?
    `).run(
      body.category_id !== undefined ? String(body.category_id) : existing.category_id,
      body.name !== undefined ? String(body.name).trim() : existing.name,
      body.description !== undefined ? String(body.description) : existing.description,
      body.full_description !== undefined ? String(body.full_description) : existing.full_description,
      body.price !== undefined ? Math.round(Number(body.price)) : existing.price,
      body.image_url !== undefined ? String(body.image_url) : existing.image_url,
      body.is_veg !== undefined ? (body.is_veg ? 1 : 0) : existing.is_veg,
      body.is_bestseller !== undefined ? (body.is_bestseller ? 1 : 0) : existing.is_bestseller,
      body.is_chef_special !== undefined ? (body.is_chef_special ? 1 : 0) : existing.is_chef_special,
      body.is_available !== undefined ? (body.is_available ? 1 : 0) : existing.is_available,
      body.sizes !== undefined ? JSON.stringify(body.sizes) : existing.sizes_json,
      body.variations !== undefined ? JSON.stringify(body.variations) : existing.variations_json,
      body.customizations !== undefined ? JSON.stringify(body.customizations) : existing.customizations_json,
      body.prep_time !== undefined ? String(body.prep_time) : existing.prep_time,
      body.calories !== undefined ? String(body.calories) : existing.calories,
      body.display_order !== undefined ? Number(body.display_order) : existing.display_order,
      body.show_on_public !== undefined ? (body.show_on_public ? 1 : 0) : (existing.show_on_public ?? 1),
      body.show_on_qr !== undefined ? (body.show_on_qr ? 1 : 0) : (existing.show_on_qr ?? 1),
      id
    );

    const updated = db
      .prepare(
        `SELECT m.*, c.name as category_name, c.slug as category_slug
         FROM menu_items m JOIN categories c ON m.category_id = c.id
         WHERE m.id = ?`
      )
      .get(id) as Record<string, unknown>;

    return NextResponse.json({ item: mapMenuItemRow(updated) });
  } catch (err) {
    console.error("PUT /api/items error:", err);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Item id is required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM menu_items WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
