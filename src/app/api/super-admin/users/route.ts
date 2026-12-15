import { NextRequest, NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { hashPassword } from "@/lib/db-platform";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "").trim();
  const fullName = String(body.full_name || "").trim();

  if (!username || !password || !fullName) {
    return NextResponse.json(
      { error: "Username, password, and full name are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const exists = db.prepare("SELECT id FROM platform_users WHERE username = ?").get(username);
  if (exists) {
    return NextResponse.json({ error: "Username already exists" }, { status: 409 });
  }

  const id = newId("usr");
  const now = new Date().toISOString();
  const role = body.role === "superadmin" ? "superadmin" : "admin";

  db.prepare(
    `INSERT INTO platform_users (id, username, password_hash, full_name, email, role, restaurant_id, is_active, last_login_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, '', ?)`
  ).run(
    id,
    username,
    hashPassword(password),
    fullName,
    String(body.email || ""),
    role,
    String(body.restaurant_id || "rest-nord-flagship"),
    now
  );

  db.prepare(
    `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
     VALUES (?, ?, 'superadmin', 'user.created', 'success', ?, ?)`
  ).run(newId("sec"), session.sub, `Created ${role} user ${username}`, now);

  const user = db
    .prepare(
      "SELECT id, username, full_name, email, role, restaurant_id, is_active, last_login_at, created_at FROM platform_users WHERE id = ?"
    )
    .get(id);
  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM platform_users WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const newHash = body.new_password
    ? hashPassword(String(body.new_password))
    : String(existing.password_hash);

  db.prepare(
    `UPDATE platform_users SET
       full_name = ?,
       email = ?,
       role = ?,
       restaurant_id = ?,
       is_active = ?,
       password_hash = ?
     WHERE id = ?`
  ).run(
    body.full_name !== undefined ? String(body.full_name) : existing.full_name,
    body.email !== undefined ? String(body.email) : existing.email,
    body.role === "superadmin" || body.role === "admin" ? body.role : existing.role,
    body.restaurant_id !== undefined ? String(body.restaurant_id) : existing.restaurant_id,
    body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
    newHash,
    id
  );

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
     VALUES (?, ?, 'superadmin', ?, 'success', ?, ?)`
  ).run(
    newId("sec"),
    session.sub,
    body.new_password ? "user.password_reset" : "user.updated",
    `Updated account ${String(existing.username)}`,
    now
  );

  const user = db
    .prepare(
      "SELECT id, username, full_name, email, role, restaurant_id, is_active, last_login_at, created_at FROM platform_users WHERE id = ?"
    )
    .get(id);
  return NextResponse.json({ user });
}

export async function DELETE(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  const db = getDb();
  const target = db.prepare("SELECT username FROM platform_users WHERE id = ?").get(id) as
    | { username: string }
    | undefined;
  if (target?.username === "superadmin" || target?.username === "admin") {
    return NextResponse.json(
      { error: "Primary system accounts cannot be deleted" },
      { status: 400 }
    );
  }

  db.prepare("DELETE FROM platform_users WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
