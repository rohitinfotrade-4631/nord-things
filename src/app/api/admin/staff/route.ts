import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const staff = db
    .prepare("SELECT * FROM staff_members WHERE restaurant_id = ? ORDER BY created_at DESC")
    .all(session.restaurantId);
  return NextResponse.json({ staff });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const db = getDb();
  const id = newId("stf");
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO staff_members (id, restaurant_id, name, role, phone, email, shift, attendance_status, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'present', 1, ?)
  `).run(
    id,
    session.restaurantId,
    name,
    String(body.role || "Server"),
    String(body.phone || ""),
    String(body.email || ""),
    String(body.shift || "Evening (4 PM – 12 AM)"),
    now
  );

  const created = db.prepare("SELECT * FROM staff_members WHERE id = ?").get(id);
  return NextResponse.json({ staff: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = String(body.id || "");
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM staff_members WHERE id = ? AND restaurant_id = ?")
    .get(id, session.restaurantId) as Record<string, unknown> | undefined;

  if (!existing) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });

  db.prepare(`
    UPDATE staff_members SET
      role = ?, shift = ?, attendance_status = ?, is_active = ?
    WHERE id = ?
  `).run(
    body.role !== undefined ? String(body.role) : existing.role,
    body.shift !== undefined ? String(body.shift) : existing.shift,
    body.attendance_status !== undefined ? String(body.attendance_status) : existing.attendance_status,
    body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
    id
  );

  const updated = db.prepare("SELECT * FROM staff_members WHERE id = ?").get(id);
  return NextResponse.json({ staff: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM staff_members WHERE id = ? AND restaurant_id = ?").run(
    id,
    session.restaurantId
  );
  return NextResponse.json({ ok: true });
}
