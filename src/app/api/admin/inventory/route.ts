import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const items = db
    .prepare("SELECT * FROM inventory_items WHERE restaurant_id = ? ORDER BY name ASC")
    .all(session.restaurantId);
  const logs = db
    .prepare("SELECT * FROM inventory_logs WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 40")
    .all(session.restaurantId);

  return NextResponse.json({ items, logs });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Ingredient name required" }, { status: 400 });

  const db = getDb();
  const id = newId("inv");
  const now = new Date().toISOString();
  const stock = Number(body.current_stock || 0);

  db.prepare(`
    INSERT INTO inventory_items (id, restaurant_id, name, category, unit, current_stock, min_stock, cost_per_unit, supplier_name, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    session.restaurantId,
    name,
    String(body.category || "Produce"),
    String(body.unit || "kg"),
    stock,
    Number(body.min_stock || 5),
    Number(body.cost_per_unit || 0),
    String(body.supplier_name || ""),
    now
  );

  db.prepare(`
    INSERT INTO inventory_logs (id, restaurant_id, item_id, item_name, action, quantity_delta, note, created_at)
    VALUES (?, ?, ?, ?, 'initial', ?, 'Added to inventory', ?)
  `).run(newId("ilog"), session.restaurantId, id, name, stock, now);

  const created = db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(id);
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = String(body.id || "");
  const delta = Number(body.delta || 0);
  const action = String(body.action || "adjustment"); // purchase | wastage | adjustment
  const note = String(body.note || "");

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM inventory_items WHERE id = ? AND restaurant_id = ?")
    .get(id, session.restaurantId) as Record<string, unknown> | undefined;

  if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });

  const nextStock = Math.max(0, Number(existing.current_stock || 0) + delta);
  const now = new Date().toISOString();

  db.prepare("UPDATE inventory_items SET current_stock = ?, updated_at = ? WHERE id = ?").run(
    nextStock,
    now,
    id
  );
  db.prepare(`
    INSERT INTO inventory_logs (id, restaurant_id, item_id, item_name, action, quantity_delta, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(newId("ilog"), session.restaurantId, id, String(existing.name), action, delta, note, now);

  const updated = db.prepare("SELECT * FROM inventory_items WHERE id = ?").get(id);
  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM inventory_items WHERE id = ? AND restaurant_id = ?").run(
    id,
    session.restaurantId
  );
  return NextResponse.json({ ok: true });
}
