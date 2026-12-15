import { NextRequest, NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const restaurantId = String(body.restaurant_id || "");
  const amount = Number(body.amount || 0);
  if (!restaurantId || amount <= 0) {
    return NextResponse.json(
      { error: "Valid restaurant and positive amount are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const rest = db.prepare("SELECT name, plan_id FROM restaurants WHERE id = ?").get(restaurantId) as
    | { name: string; plan_id: string }
    | undefined;
  const plan = rest
    ? (db.prepare("SELECT name FROM subscription_plans WHERE id = ?").get(rest.plan_id) as
        | { name: string }
        | undefined)
    : undefined;

  const id = newId("inv");
  const invoiceNumber = `INV-NT-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();
  const status = String(body.status || "pending");

  db.prepare(
    `INSERT INTO platform_invoices (id, invoice_number, restaurant_id, restaurant_name, plan_name, amount, billing_cycle, status, due_date, paid_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    invoiceNumber,
    restaurantId,
    String(body.restaurant_name || rest?.name || "Restaurant"),
    String(body.plan_name || plan?.name || "Subscription"),
    amount,
    String(body.billing_cycle || "monthly"),
    status,
    String(body.due_date || now.slice(0, 10)),
    status === "paid" ? now : "",
    now
  );

  const invoice = db.prepare("SELECT * FROM platform_invoices WHERE id = ?").get(id);
  return NextResponse.json({ invoice }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  const status = String(body.status || "");
  if (!id || !status) {
    return NextResponse.json({ error: "Invoice id and status are required" }, { status: 400 });
  }

  const db = getDb();
  const paidAt = status === "paid" ? new Date().toISOString() : "";
  db.prepare("UPDATE platform_invoices SET status = ?, paid_at = ? WHERE id = ?").run(
    status,
    paidAt,
    id
  );

  const invoice = db.prepare("SELECT * FROM platform_invoices WHERE id = ?").get(id);
  return NextResponse.json({ invoice });
}
