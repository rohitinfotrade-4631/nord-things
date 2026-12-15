import { NextRequest, NextResponse } from "next/server";
import { getDb, mapReservationRow, newId } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const code = req.nextUrl.searchParams.get("code")?.trim();

  // Guest lookup for a single reservation by reservation_code
  if (code) {
    const row = db
      .prepare("SELECT * FROM reservations WHERE reservation_code = ?")
      .get(code) as Record<string, unknown> | undefined;
    if (!row) {
      return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
    }
    return NextResponse.json({ reservation: mapReservationRow(row) });
  }

  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = db
    .prepare("SELECT * FROM reservations ORDER BY date ASC, time ASC, created_at DESC")
    .all();
  return NextResponse.json({
    reservations: rows.map((r) => mapReservationRow(r as Record<string, unknown>)),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const phone = String(body.phone || "").trim();
    const date = String(body.date || "").trim();
    const time = String(body.time || "").trim();
    const guests = Number(body.guests || 2);
    const tableType = String(body.table_type || "4-Seater Classic Table").trim();
    const advanceAmount = Number(body.advance_amount ?? 500);

    if (!customerName || !phone || !date || !time || guests < 1 || guests > 24) {
      return NextResponse.json(
        { error: "Please provide valid name, phone, date, time, and guest count (1-24)." },
        { status: 400 }
      );
    }

    const id = newId("res");
    const code = `NTR-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();

    const db = getDb();
    db.prepare(`
      INSERT INTO reservations (
        id, reservation_code, customer_name, phone, date, time, guests, table_type, advance_amount, special_requests, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      id,
      code,
      customerName,
      phone,
      date,
      time,
      guests,
      tableType,
      advanceAmount,
      String(body.special_requests || ""),
      now
    );

    const created = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Record<string, unknown>;
    return NextResponse.json({ reservation: mapReservationRow(created) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reservations error:", err);
    return NextResponse.json({ error: "Failed to submit reservation" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();
    const isStaff = Boolean(await getAdminSession());

    // Guest self-service: cancel or reschedule by reservation_code + phone
    if (!isStaff) {
      const code = String(body.reservation_code || "").trim();
      const phone = String(body.phone || "").replace(/\s+/g, "").trim();
      if (!code || !phone) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const existing = db
        .prepare("SELECT * FROM reservations WHERE reservation_code = ?")
        .get(code) as Record<string, unknown> | undefined;

      if (
        !existing ||
        String(existing.phone || "").replace(/\s+/g, "").trim() !== phone
      ) {
        return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
      }

      if (body.action === "cancel") {
        db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(
          existing.id
        );
      } else if (body.action === "reschedule") {
        db.prepare(
          "UPDATE reservations SET date = ?, time = ?, guests = ?, status = 'pending' WHERE id = ?"
        ).run(
          String(body.date || existing.date),
          String(body.time || existing.time),
          Number(body.guests || existing.guests),
          existing.id
        );
      } else {
        return NextResponse.json({ error: "Invalid guest action" }, { status: 400 });
      }

      const updated = db
        .prepare("SELECT * FROM reservations WHERE id = ?")
        .get(existing.id) as Record<string, unknown>;
      return NextResponse.json({ reservation: mapReservationRow(updated) });
    }

    // Admin status update
    const id = String(body.id || "");
    const status = String(body.status || "");
    const allowed = ["pending", "confirmed", "seated", "completed", "cancelled"];
    if (!id || !allowed.includes(status)) {
      return NextResponse.json({ error: "Invalid reservation id or status" }, { status: 400 });
    }

    db.prepare("UPDATE reservations SET status = ? WHERE id = ?").run(status, id);
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    if (!updated) {
      return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
    }
    return NextResponse.json({ reservation: mapReservationRow(updated) });
  } catch (err) {
    console.error("PATCH /api/reservations error:", err);
    return NextResponse.json({ error: "Failed to update reservation" }, { status: 500 });
  }
}
