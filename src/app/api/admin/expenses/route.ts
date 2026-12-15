import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const expenses = db
    .prepare("SELECT * FROM expenses WHERE restaurant_id = ? ORDER BY expense_date DESC, created_at DESC")
    .all(session.restaurantId);
  return NextResponse.json({ expenses });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const title = String(body.title || "").trim();
  const amount = Math.round(Number(body.amount || 0));
  if (!title || amount <= 0) {
    return NextResponse.json({ error: "Title and valid amount required" }, { status: 400 });
  }

  const db = getDb();
  const id = newId("exp");
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO expenses (id, restaurant_id, title, category, amount, payment_method, expense_date, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    session.restaurantId,
    title,
    String(body.category || "Ingredients"),
    amount,
    String(body.payment_method || "UPI"),
    String(body.expense_date || now.slice(0, 10)),
    String(body.notes || ""),
    now
  );

  const created = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
  return NextResponse.json({ expense: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM expenses WHERE id = ? AND restaurant_id = ?").run(
    id,
    session.restaurantId
  );
  return NextResponse.json({ ok: true });
}
