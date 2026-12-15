import { NextRequest, NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();
  if (!subject || !message) {
    return NextResponse.json({ error: "Subject and message are required" }, { status: 400 });
  }

  const db = getDb();
  const id = newId("tkt");
  const ticketNumber = `TKT-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO support_tickets (id, ticket_number, restaurant_id, restaurant_name, subject, message, priority, status, admin_reply, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', '', ?, ?)`
  ).run(
    id,
    ticketNumber,
    String(body.restaurant_id || "rest-nord-flagship"),
    String(body.restaurant_name || "Nord Things Flagship"),
    subject,
    message,
    String(body.priority || "medium"),
    now,
    now
  );

  const ticket = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(id);
  return NextResponse.json({ ticket }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "Ticket id is required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE support_tickets SET
       status = ?,
       priority = ?,
       admin_reply = ?,
       updated_at = ?
     WHERE id = ?`
  ).run(
    body.status !== undefined ? String(body.status) : existing.status,
    body.priority !== undefined ? String(body.priority) : existing.priority,
    body.admin_reply !== undefined ? String(body.admin_reply) : existing.admin_reply,
    now,
    id
  );

  const ticket = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(id);
  return NextResponse.json({ ticket });
}
