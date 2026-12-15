import { NextRequest, NextResponse } from "next/server";
import { getCmsConfig, getDb, newId } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface TableBillItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface TableBillRecord {
  id: string;
  table_name: string;
  guest_name: string;
  reservation_code: string;
  items: TableBillItem[];
  subtotal: number;
  gst_percent: number;
  tax: number;
  advance_deducted: number;
  total: number;
  payment_method: string;
  status: "open" | "paid";
  created_at: string;
  updated_at: string;
}

function mapBill(row: Record<string, unknown>): TableBillRecord {
  let items: TableBillItem[] = [];
  try {
    items = JSON.parse(String(row.items_json || "[]"));
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    table_name: String(row.table_name),
    guest_name: String(row.guest_name || "Walk-in Guest"),
    reservation_code: String(row.reservation_code || ""),
    items,
    subtotal: Number(row.subtotal || 0),
    gst_percent: Number(row.gst_percent ?? 5),
    tax: Number(row.tax || 0),
    advance_deducted: Number(row.advance_deducted || 0),
    total: Number(row.total || 0),
    payment_method: String(row.payment_method || ""),
    status: row.status === "paid" ? "paid" : "open",
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function GET() {
  if (!(await getStaffSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM table_bills ORDER BY updated_at DESC LIMIT 50")
    .all();
  return NextResponse.json({
    bills: rows.map((r) => mapBill(r as Record<string, unknown>)),
  });
}

export async function POST(req: NextRequest) {
  if (!(await getStaffSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const tableName = String(body.table_name || "").trim();
    if (!tableName) {
      return NextResponse.json({ error: "table_name is required" }, { status: 400 });
    }

    const db = getDb();
    const cms = getCmsConfig(db);
    const gstPercent = Number(cms.commerce?.gstPercent ?? 5);
    const items: TableBillItem[] = Array.isArray(body.items) ? body.items : [];
    const subtotal = items.reduce(
      (s, i) => s + Number(i.price || 0) * Number(i.quantity || 1),
      0
    );
    const tax = Math.round(subtotal * (gstPercent / 100));
    const advanceDeducted = Math.max(0, Number(body.advance_deducted || 0));
    const total = Math.max(0, subtotal + tax - advanceDeducted);
    const now = new Date().toISOString();

    const existingOpen = db
      .prepare("SELECT id FROM table_bills WHERE table_name = ? AND status = 'open'")
      .get(tableName) as { id: string } | undefined;

    let id = existingOpen?.id;
    if (id) {
      db.prepare(`
        UPDATE table_bills SET
          guest_name = ?, reservation_code = ?, items_json = ?,
          subtotal = ?, gst_percent = ?, tax = ?, advance_deducted = ?, total = ?, updated_at = ?
        WHERE id = ?
      `).run(
        String(body.guest_name || "Walk-in Guest"),
        String(body.reservation_code || ""),
        JSON.stringify(items),
        subtotal,
        gstPercent,
        tax,
        advanceDeducted,
        total,
        now,
        id
      );
    } else {
      id = newId("bill");
      db.prepare(`
        INSERT INTO table_bills (
          id, table_name, guest_name, reservation_code, items_json,
          subtotal, gst_percent, tax, advance_deducted, total, payment_method, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'open', ?, ?)
      `).run(
        id,
        tableName,
        String(body.guest_name || "Walk-in Guest"),
        String(body.reservation_code || ""),
        JSON.stringify(items),
        subtotal,
        gstPercent,
        tax,
        advanceDeducted,
        total,
        now,
        now
      );
    }

    const saved = db
      .prepare("SELECT * FROM table_bills WHERE id = ?")
      .get(id) as Record<string, unknown>;
    return NextResponse.json({ bill: mapBill(saved) });
  } catch (err) {
    console.error("POST /api/table-bills error:", err);
    return NextResponse.json({ error: "Failed to save table bill" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await getStaffSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const paymentMethod = String(body.payment_method || "UPI");
    if (!id) {
      return NextResponse.json({ error: "Bill id required" }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE table_bills SET status = 'paid', payment_method = ?, updated_at = ? WHERE id = ?"
    ).run(paymentMethod, now, id);

    const updated = db
      .prepare("SELECT * FROM table_bills WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;
    if (!updated) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }
    return NextResponse.json({ bill: mapBill(updated) });
  } catch (err) {
    console.error("PATCH /api/table-bills error:", err);
    return NextResponse.json({ error: "Failed to settle bill" }, { status: 500 });
  }
}
