import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const logs = db
    .prepare("SELECT * FROM whatsapp_logs WHERE restaurant_id = ? ORDER BY created_at DESC LIMIT 40")
    .all(session.restaurantId);
  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;

  return NextResponse.json({
    whatsappNumber: waRow?.value || "919876543210",
    logs,
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const phone = String(body.recipient_phone || "").trim();
  const message = String(body.message || "").trim();
  if (!phone || !message) {
    return NextResponse.json({ error: "Recipient phone and message required" }, { status: 400 });
  }

  const db = getDb();
  const id = newId("wa");
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO whatsapp_logs (id, restaurant_id, recipient_phone, recipient_name, template_name, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'dispatched', ?)
  `).run(
    id,
    session.restaurantId,
    phone,
    String(body.recipient_name || "Guest"),
    String(body.template_name || "Custom Message"),
    message,
    now
  );

  const created = db.prepare("SELECT * FROM whatsapp_logs WHERE id = ?").get(id);
  return NextResponse.json({ log: created }, { status: 201 });
}
