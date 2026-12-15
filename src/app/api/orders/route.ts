import { NextRequest, NextResponse } from "next/server";
import { getCmsConfig, getDb, mapOrderRow, newId } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { attachQrOrderToTable } from "@/lib/db-pos";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim();

  // Public live single-order tracking by orderNumber
  if (orderNumber) {
    const row = db
      .prepare("SELECT * FROM orders WHERE order_number = ?")
      .get(orderNumber) as Record<string, unknown> | undefined;
    if (!row) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ order: mapOrderRow(row) });
  }

  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
  return NextResponse.json({
    orders: rows.map((r) => mapOrderRow(r as Record<string, unknown>)),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || items.length === 0) {
      return NextResponse.json(
        { error: "Name, phone number, and at least one item are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const cms = getCmsConfig(db);
    const gstPercent = Number(cms.commerce?.gstPercent ?? 5);

    const subtotal = items.reduce(
      (sum: number, item: { unitPrice: number; quantity: number }) =>
        sum + Number(item.unitPrice || 0) * Number(item.quantity || 1),
      0
    );
    const tax = Math.round(subtotal * (gstPercent / 100));
    const total = subtotal + tax;

    const id = newId("ord");
    const orderNumber = `NT-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();

    const channel = body.channel === "whatsapp" ? "whatsapp" : body.channel === "qr" ? "qr" : "web";
    const tableOrAddress = String(body.table_or_address || "");
    const deliveryType = String(body.delivery_type || "dine_in");
    const paymentMethod = String(body.payment_method || "Pay at Counter");
    const paymentStatus = body.payment_status === "paid" ? "paid" : "unpaid";
    const razorpayPaymentId = String(body.razorpay_payment_id || "");

    db.prepare(`
      INSERT INTO orders (
        id, order_number, customer_name, customer_phone, customer_email,
        delivery_type, table_or_address, notes, items_json, subtotal, tax, total, status, channel,
        payment_method, payment_status, razorpay_payment_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)
    `).run(
      id,
      orderNumber,
      customerName,
      customerPhone,
      String(body.customer_email || ""),
      deliveryType,
      tableOrAddress,
      String(body.notes || ""),
      JSON.stringify(items),
      subtotal,
      tax,
      total,
      channel,
      paymentMethod,
      paymentStatus,
      razorpayPaymentId,
      now
    );

    if (deliveryType === "dine_in" && tableOrAddress) {
      attachQrOrderToTable(
        db,
        "rest-nord-flagship",
        tableOrAddress,
        customerName,
        customerPhone,
        String(body.notes || ""),
        items,
        {
          paymentMethod,
          paymentStatus,
          razorpayPaymentId,
          subtotal,
          tax,
          total,
        }
      );
    }

    const created = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ order: mapOrderRow(created) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const allowed = ["pending", "preparing", "ready", "completed", "cancelled"];
    const nextStatus =
      body.status && allowed.includes(String(body.status))
        ? String(body.status)
        : String(existing.status);
    const nextPayStatus =
      body.payment_status === "paid" || body.payment_status === "unpaid"
        ? String(body.payment_status)
        : String(existing.payment_status || "unpaid");
    const nextPayMethod =
      body.payment_method !== undefined
        ? String(body.payment_method)
        : String(existing.payment_method || "Pay at Counter");
    const nextRzpId =
      body.razorpay_payment_id !== undefined
        ? String(body.razorpay_payment_id)
        : String(existing.razorpay_payment_id || "");

    db.prepare(
      "UPDATE orders SET status = ?, payment_status = ?, payment_method = ?, razorpay_payment_id = ? WHERE id = ?"
    ).run(nextStatus, nextPayStatus, nextPayMethod, nextRzpId, id);

    const updated = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ order: mapOrderRow(updated) });
  } catch (err) {
    console.error("PATCH /api/orders error:", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
