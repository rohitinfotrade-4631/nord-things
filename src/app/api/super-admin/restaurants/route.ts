import { NextRequest, NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId, slugify } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Restaurant name is required" }, { status: 400 });
  }

  const db = getDb();
  const id = newId("rest");
  const baseSlug = slugify(body.slug || name) || id;
  const slugExists = db.prepare("SELECT id FROM restaurants WHERE slug = ?").get(baseSlug);
  const finalSlug = slugExists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO restaurants (id, name, slug, city, address, phone, email, owner_name, admin_username, plan_id, status, monthly_orders_limit, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    name,
    finalSlug,
    String(body.city || "Hyderabad"),
    String(body.address || ""),
    String(body.phone || ""),
    String(body.email || ""),
    String(body.owner_name || ""),
    String(body.admin_username || "admin"),
    String(body.plan_id || "plan-starter"),
    String(body.status || "active"),
    Number(body.monthly_orders_limit || 5000),
    now
  );

  db.prepare(
    `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
     VALUES (?, ?, 'superadmin', 'restaurant.created', 'success', ?, ?)`
  ).run(newId("sec"), session.sub, `Created restaurant ${name} (${id})`, now);

  const created = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(id);
  return NextResponse.json({ restaurant: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "Restaurant id is required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  db.prepare(
    `UPDATE restaurants SET
       name = ?,
       city = ?,
       address = ?,
       phone = ?,
       email = ?,
       owner_name = ?,
       admin_username = ?,
       plan_id = ?,
       status = ?,
       monthly_orders_limit = ?
     WHERE id = ?`
  ).run(
    body.name !== undefined ? String(body.name) : existing.name,
    body.city !== undefined ? String(body.city) : existing.city,
    body.address !== undefined ? String(body.address) : existing.address,
    body.phone !== undefined ? String(body.phone) : existing.phone,
    body.email !== undefined ? String(body.email) : existing.email,
    body.owner_name !== undefined ? String(body.owner_name) : existing.owner_name,
    body.admin_username !== undefined ? String(body.admin_username) : existing.admin_username,
    body.plan_id !== undefined ? String(body.plan_id) : existing.plan_id,
    body.status !== undefined ? String(body.status) : existing.status,
    body.monthly_orders_limit !== undefined
      ? Number(body.monthly_orders_limit)
      : existing.monthly_orders_limit,
    id
  );

  const updated = db.prepare("SELECT * FROM restaurants WHERE id = ?").get(id);
  return NextResponse.json({ restaurant: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Restaurant id is required" }, { status: 400 });
  }
  if (id === "rest-nord-flagship") {
    return NextResponse.json(
      { error: "Flagship restaurant cannot be deleted" },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare("DELETE FROM restaurants WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
