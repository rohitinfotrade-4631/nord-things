import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const db = getDb();
  const now = new Date().toISOString();

  if (body.type === "webhook") {
    const name = String(body.name || "").trim();
    const url = String(body.url || "").trim();
    if (!name || !url) {
      return NextResponse.json({ error: "Webhook name and URL are required" }, { status: 400 });
    }
    const id = newId("whk");
    db.prepare(
      `INSERT INTO webhooks (id, name, url, event_type, is_active, created_at)
       VALUES (?, ?, ?, ?, 1, ?)`
    ).run(id, name, url, String(body.event_type || "order.created"), now);
    const webhook = db.prepare("SELECT * FROM webhooks WHERE id = ?").get(id);
    return NextResponse.json({ webhook }, { status: 201 });
  }

  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "API key name is required" }, { status: 400 });
  }

  const rawSecret = `nt_live_${crypto.randomBytes(18).toString("hex")}`;
  const keyPrefix = rawSecret.slice(0, 14);
  const keyHash = crypto.createHash("sha256").update(rawSecret).digest("hex");
  const id = newId("key");

  db.prepare(
    `INSERT INTO api_keys (id, name, key_prefix, key_hash, permissions, is_active, requests_count, last_used_at, created_at)
     VALUES (?, ?, ?, ?, ?, 1, 0, '', ?)`
  ).run(id, name, keyPrefix, keyHash, String(body.permissions || "read:menu,write:orders"), now);

  db.prepare(
    `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
     VALUES (?, ?, 'superadmin', 'apikey.created', 'success', ?, ?)`
  ).run(newId("sec"), session.sub, `Issued API key ${name} (${keyPrefix}...)`, now);

  const apiKey = db
    .prepare(
      "SELECT id, name, key_prefix, permissions, is_active, requests_count, last_used_at, created_at FROM api_keys WHERE id = ?"
    )
    .get(id);

  return NextResponse.json({ apiKey, plainTextKeyOnce: rawSecret }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "Id is required" }, { status: 400 });
  }

  const db = getDb();
  if (body.type === "webhook") {
    db.prepare("UPDATE webhooks SET is_active = ? WHERE id = ?").run(body.is_active ? 1 : 0, id);
    const webhook = db.prepare("SELECT * FROM webhooks WHERE id = ?").get(id);
    return NextResponse.json({ webhook });
  }

  db.prepare("UPDATE api_keys SET is_active = ? WHERE id = ?").run(body.is_active ? 1 : 0, id);
  const apiKey = db
    .prepare(
      "SELECT id, name, key_prefix, permissions, is_active, requests_count, last_used_at, created_at FROM api_keys WHERE id = ?"
    )
    .get(id);
  return NextResponse.json({ apiKey });
}

export async function DELETE(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const type = searchParams.get("type");
  if (!id) {
    return NextResponse.json({ error: "Id is required" }, { status: 400 });
  }

  const db = getDb();
  if (type === "webhook") {
    db.prepare("DELETE FROM webhooks WHERE id = ?").run(id);
  } else {
    db.prepare("DELETE FROM api_keys WHERE id = ?").run(id);
  }
  return NextResponse.json({ ok: true });
}
