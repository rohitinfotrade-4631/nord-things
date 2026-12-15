import type Database from "better-sqlite3";
import crypto from "node:crypto";

function uid(prefix: string) {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

export function initPosSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS restaurant_tables (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      table_number TEXT NOT NULL,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS table_sessions (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      table_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'occupied',
      customer_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
      customer_phone TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      opened_at TEXT NOT NULL,
      closed_at TEXT NOT NULL DEFAULT '',
      merged_from_table_id TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS table_order_rounds (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      round_number INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'pos',
      sent_to_kitchen INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS table_order_items (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      round_id TEXT NOT NULL,
      round_number INTEGER NOT NULL,
      item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      size TEXT NOT NULL DEFAULT '',
      variation TEXT NOT NULL DEFAULT '',
      customizations_json TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      kitchen_status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS table_bills (
      id TEXT PRIMARY KEY,
      bill_number TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      table_id TEXT NOT NULL,
      table_number TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      tax INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid',
      created_at TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS table_payments (
      id TEXT PRIMARY KEY,
      bill_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT 'UPI',
      reference TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  // Migrate legacy Receptionist table_bills if present without session_id
  const billCols = db.prepare("PRAGMA table_info(table_bills)").all() as { name: string }[];
  if (billCols.length > 0 && !billCols.some((c) => c.name === "session_id")) {
    db.exec(`
      DROP TABLE IF EXISTS table_bills;
      CREATE TABLE table_bills (
        id TEXT PRIMARY KEY,
        bill_number TEXT NOT NULL UNIQUE,
        session_id TEXT NOT NULL,
        table_id TEXT NOT NULL,
        table_number TEXT NOT NULL,
        subtotal INTEGER NOT NULL,
        tax INTEGER NOT NULL,
        discount INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL,
        paid_amount INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'unpaid',
        created_at TEXT NOT NULL,
        paid_at TEXT NOT NULL DEFAULT ''
      );
    `);
  }

  const count = (db.prepare("SELECT COUNT(*) as c FROM restaurant_tables").get() as { c: number }).c;
  if (count === 0) {
    const now = new Date().toISOString();
    const insert = db.prepare(
      `INSERT INTO restaurant_tables (id, restaurant_id, table_number, name, capacity, is_active, display_order, created_at)
       VALUES (?, 'rest-nord-flagship', ?, ?, ?, 1, ?, ?)`
    );
    const defaults = [
      ["Table 01", "Window Booth 01", 2],
      ["Table 02", "Classic Dining 02", 4],
      ["Table 03", "Classic Dining 03", 4],
      ["Table 04", "Chef's Counter 04", 2],
      ["Table 05", "Nordic Lounge 05", 6],
      ["Table 06", "Nordic Lounge 06", 6],
      ["Table 07", "Family Table 07", 8],
      ["Table 08", "Private Alcove 08", 6],
    ] as const;
    defaults.forEach(([num, name, cap], idx) => {
      insert.run(`tbl-${idx + 1}`, num, name, cap, idx + 1, now);
    });
  }
}

export function getOrCreateActiveSession(
  db: Database.Database,
  restaurantId: string,
  tableId: string,
  customerName = "Walk-in Guest",
  customerPhone = ""
) {
  const existing = db
    .prepare(
      "SELECT * FROM table_sessions WHERE restaurant_id = ? AND table_id = ? AND status != 'completed' ORDER BY opened_at DESC LIMIT 1"
    )
    .get(restaurantId, tableId) as Record<string, unknown> | undefined;
  if (existing) return existing;

  const id = uid("sess");
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO table_sessions (id, restaurant_id, table_id, status, customer_name, customer_phone, notes, opened_at, closed_at, merged_from_table_id)
     VALUES (?, ?, ?, 'occupied', ?, ?, '', ?, '', '')`
  ).run(id, restaurantId, tableId, customerName || "Walk-in Guest", customerPhone || "", now);

  return db.prepare("SELECT * FROM table_sessions WHERE id = ?").get(id) as Record<string, unknown>;
}

export function recalculateSessionStatus(db: Database.Database, sessionId: string) {
  const session = db
    .prepare("SELECT * FROM table_sessions WHERE id = ?")
    .get(sessionId) as { status: string } | undefined;
  if (!session || session.status === "completed") return;

  const bill = db
    .prepare("SELECT * FROM table_bills WHERE session_id = ? ORDER BY created_at DESC LIMIT 1")
    .get(sessionId) as { status: string; paid_amount: number; total: number } | undefined;

  if (bill && bill.status !== "paid") {
    const next = bill.paid_amount > 0 ? "payment_pending" : "bill_requested";
    db.prepare("UPDATE table_sessions SET status = ? WHERE id = ?").run(next, sessionId);
    return;
  }

  const items = db
    .prepare("SELECT kitchen_status FROM table_order_items WHERE session_id = ?")
    .all(sessionId) as { kitchen_status: string }[];

  if (items.length === 0) {
    db.prepare("UPDATE table_sessions SET status = 'occupied' WHERE id = ?").run(sessionId);
    return;
  }

  const submitted = items.filter((i) => i.kitchen_status !== "draft");
  if (submitted.some((i) => i.kitchen_status === "preparing" || i.kitchen_status === "new")) {
    db.prepare("UPDATE table_sessions SET status = 'preparing' WHERE id = ?").run(sessionId);
  } else if (submitted.length > 0 && submitted.every((i) => i.kitchen_status === "ready" || i.kitchen_status === "served")) {
    db.prepare("UPDATE table_sessions SET status = 'ready' WHERE id = ?").run(sessionId);
  } else {
    db.prepare("UPDATE table_sessions SET status = 'occupied' WHERE id = ?").run(sessionId);
  }
}

export function attachQrOrderToTable(
  db: Database.Database,
  restaurantId: string,
  tableLabel: string,
  customerName: string,
  customerPhone: string,
  notes: string,
  items: {
    id?: string;
    item_id?: string;
    name: string;
    unitPrice?: number;
    unit_price?: number;
    quantity: number;
    size?: string;
    variation?: string;
    customizations?: string[];
  }[],
  payment?: {
    paymentMethod?: string;
    paymentStatus?: "paid" | "unpaid";
    razorpayPaymentId?: string;
    total?: number;
    subtotal?: number;
    tax?: number;
  }
) {
  const normalized = tableLabel.trim().toLowerCase();
  if (!normalized) return null;

  const tables = db
    .prepare("SELECT * FROM restaurant_tables WHERE restaurant_id = ? AND is_active = 1")
    .all(restaurantId) as { id: string; table_number: string; name: string }[];

  const match = tables.find(
    (t) =>
      t.table_number.toLowerCase() === normalized ||
      t.name.toLowerCase() === normalized ||
      t.table_number.replace(/\D/g, "") === normalized.replace(/\D/g, "")
  );
  if (!match) return null;

  const session = getOrCreateActiveSession(db, restaurantId, match.id, customerName, customerPhone);
  const sessionId = String(session.id);

  const maxRoundRow = db
    .prepare("SELECT COALESCE(MAX(round_number), 0) as m FROM table_order_rounds WHERE session_id = ?")
    .get(sessionId) as { m: number };
  const nextRound = Number(maxRoundRow.m) + 1;
  const roundId = uid("rnd");
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO table_order_rounds (id, session_id, round_number, source, sent_to_kitchen, created_at)
     VALUES (?, ?, ?, 'qr', 1, ?)`
  ).run(roundId, sessionId, nextRound, now);

  const insertItem = db.prepare(
    `INSERT INTO table_order_items (
      id, session_id, round_id, round_number, item_id, name, unit_price, quantity,
      size, variation, customizations_json, notes, kitchen_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
  );

  for (const it of items) {
    insertItem.run(
      uid("toi"),
      sessionId,
      roundId,
      nextRound,
      String(it.id || it.item_id || uid("item")),
      String(it.name),
      Number(it.unitPrice ?? it.unit_price ?? 0),
      Math.max(1, Number(it.quantity || 1)),
      String(it.size || ""),
      String(it.variation || ""),
      JSON.stringify(it.customizations || []),
      notes || "",
      now,
      now
    );
  }

  // If paid online (e.g. Razorpay), record an immediate bill/payment entry on the table session
  if (payment?.paymentStatus === "paid" && Number(payment.total || 0) > 0) {
    const existingBill = db
      .prepare("SELECT * FROM table_bills WHERE session_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(sessionId) as { id: string; subtotal: number; tax: number; total: number; paid_amount: number } | undefined;

    let billId = existingBill?.id;
    const paidAmt = Number(payment.total || 0);
    if (!existingBill) {
      billId = uid("bill");
      db.prepare(
        `INSERT INTO table_bills (id, bill_number, session_id, table_id, table_number, subtotal, tax, discount, total, paid_amount, status, created_at, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'paid', ?, ?)`
      ).run(
        billId,
        `BILL-${Date.now().toString().slice(-6)}`,
        sessionId,
        match.id,
        match.table_number,
        Number(payment.subtotal || paidAmt),
        Number(payment.tax || 0),
        paidAmt,
        paidAmt,
        now,
        now
      );
    } else {
      const nextTotal = Number(existingBill.total) + paidAmt;
      const nextPaid = Number(existingBill.paid_amount) + paidAmt;
      db.prepare(
        "UPDATE table_bills SET subtotal = subtotal + ?, tax = tax + ?, total = ?, paid_amount = ?, status = ? WHERE id = ?"
      ).run(
        Number(payment.subtotal || paidAmt),
        Number(payment.tax || 0),
        nextTotal,
        nextPaid,
        nextPaid >= nextTotal ? "paid" : "partial",
        billId
      );
    }

    db.prepare(
      `INSERT INTO table_payments (id, bill_id, session_id, amount, method, reference, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      uid("pay"),
      billId,
      sessionId,
      paidAmt,
      payment.paymentMethod || "Razorpay",
      payment.razorpayPaymentId || "",
      now
    );
  }

  recalculateSessionStatus(db, sessionId);
  return sessionId;
}

export function getPosOverview(db: Database.Database, restaurantId: string, gstPercent = 5) {
  const tables = db
    .prepare("SELECT * FROM restaurant_tables WHERE restaurant_id = ? ORDER BY display_order ASC, table_number ASC")
    .all(restaurantId) as Record<string, unknown>[];

  const activeSessionsRaw = db
    .prepare("SELECT * FROM table_sessions WHERE restaurant_id = ? AND status != 'completed' ORDER BY opened_at DESC")
    .all(restaurantId) as Record<string, unknown>[];

  const enrichSession = (s: Record<string, unknown>) => {
    const sid = String(s.id);
    const rounds = db
      .prepare("SELECT * FROM table_order_rounds WHERE session_id = ? ORDER BY round_number ASC")
      .all(sid) as Record<string, unknown>[];
    const items = db
      .prepare("SELECT * FROM table_order_items WHERE session_id = ? ORDER BY round_number ASC, created_at ASC")
      .all(sid) as Record<string, unknown>[];
    const bill = db
      .prepare("SELECT * FROM table_bills WHERE session_id = ? ORDER BY created_at DESC LIMIT 1")
      .get(sid) as Record<string, unknown> | undefined;
    const payments = bill
      ? (db
          .prepare("SELECT * FROM table_payments WHERE bill_id = ? ORDER BY created_at DESC")
          .all(String(bill.id)) as Record<string, unknown>[])
      : [];

    const subtotal = items.reduce(
      (sum, it) => sum + Number(it.unit_price || 0) * Number(it.quantity || 1),
      0
    );
    const itemCount = items.reduce((sum, it) => sum + Number(it.quantity || 1), 0);
    const discount = Number(bill?.discount || 0);
    const discountedSub = Math.max(0, subtotal - discount);
    const tax = Math.round(discountedSub * (gstPercent / 100));
    const total = discountedSub + tax;

    return {
      ...s,
      rounds,
      items: items.map((it) => ({
        ...it,
        customizations: (() => {
          try {
            return JSON.parse(String(it.customizations_json || "[]")) as string[];
          } catch {
            return [];
          }
        })(),
      })),
      bill: bill || null,
      payments,
      subtotal,
      tax,
      total,
      itemCount,
    };
  };

  const activeSessions = activeSessionsRaw.map(enrichSession);

  const completedSessionsRaw = db
    .prepare("SELECT * FROM table_sessions WHERE restaurant_id = ? AND status = 'completed' ORDER BY closed_at DESC LIMIT 25")
    .all(restaurantId) as Record<string, unknown>[];

  const completedSessions = completedSessionsRaw.map(enrichSession);

  return {
    tables,
    activeSessions,
    completedSessions,
    gstPercent,
  };
}
