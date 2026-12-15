import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getCmsConfig, getDb, newId } from "@/lib/db";
import {
  getOrCreateActiveSession,
  getPosOverview,
  recalculateSessionStatus,
} from "@/lib/db-pos";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const cms = getCmsConfig(db);
  const gstPercent = Number(cms.commerce?.gstPercent ?? 5);
  const overview = getPosOverview(db, session.restaurantId || "rest-nord-flagship", gstPercent);
  return NextResponse.json(overview);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const action = String(body.action || "");
  const db = getDb();
  const restaurantId = session.restaurantId || "rest-nord-flagship";
  const cms = getCmsConfig(db);
  const gstPercent = Number(cms.commerce?.gstPercent ?? 5);
  const now = new Date().toISOString();

  try {
    if (action === "add_item") {
      const tableId = String(body.tableId || "");
      if (!tableId) {
        return NextResponse.json({ error: "tableId is required" }, { status: 400 });
      }

      const tx = db.transaction(() => {
        const activeSess = getOrCreateActiveSession(
          db,
          restaurantId,
          tableId,
          String(body.customer_name || "Walk-in Guest"),
          String(body.customer_phone || "")
        );
        const sessionId = String(activeSess.id);

        // Find or create current unsent draft round
        let draftRound = db
          .prepare(
            "SELECT * FROM table_order_rounds WHERE session_id = ? AND sent_to_kitchen = 0 ORDER BY round_number DESC LIMIT 1"
          )
          .get(sessionId) as { id: string; round_number: number } | undefined;

        if (!draftRound) {
          const maxRow = db
            .prepare("SELECT COALESCE(MAX(round_number), 0) as m FROM table_order_rounds WHERE session_id = ?")
            .get(sessionId) as { m: number };
          const nextRoundNum = Number(maxRow.m) + 1;
          const rndId = newId("rnd");
          db.prepare(
            `INSERT INTO table_order_rounds (id, session_id, round_number, source, sent_to_kitchen, created_at)
             VALUES (?, ?, ?, 'pos', 0, ?)`
          ).run(rndId, sessionId, nextRoundNum, now);
          draftRound = { id: rndId, round_number: nextRoundNum };
        }

        const itemId = String(body.item_id || "");
        const size = String(body.size || "");
        const variation = String(body.variation || "");
        const customizationsJson = JSON.stringify(
          Array.isArray(body.customizations) ? body.customizations : []
        );

        const existingItem = db
          .prepare(
            `SELECT * FROM table_order_items
             WHERE session_id = ? AND round_id = ? AND item_id = ? AND size = ? AND variation = ? AND customizations_json = ? AND kitchen_status = 'draft'`
          )
          .get(sessionId, draftRound.id, itemId, size, variation, customizationsJson) as
          | { id: string; quantity: number }
          | undefined;

        if (existingItem) {
          db.prepare(
            "UPDATE table_order_items SET quantity = quantity + ?, updated_at = ? WHERE id = ?"
          ).run(Math.max(1, Number(body.quantity || 1)), now, existingItem.id);
        } else {
          db.prepare(
            `INSERT INTO table_order_items (
              id, session_id, round_id, round_number, item_id, name, unit_price, quantity,
              size, variation, customizations_json, notes, kitchen_status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
          ).run(
            newId("toi"),
            sessionId,
            draftRound.id,
            draftRound.round_number,
            itemId,
            String(body.name || "Dish"),
            Number(body.unit_price || 0),
            Math.max(1, Number(body.quantity || 1)),
            size,
            variation,
            customizationsJson,
            String(body.notes || ""),
            now,
            now
          );
        }

        recalculateSessionStatus(db, sessionId);
      });

      tx();
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "update_item") {
      const orderItemId = String(body.orderItemId || "");
      const quantity = Number(body.quantity ?? 1);
      const row = db
        .prepare("SELECT * FROM table_order_items WHERE id = ?")
        .get(orderItemId) as { id: string; session_id: string; kitchen_status: string } | undefined;

      if (!row) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }

      if (quantity <= 0) {
        db.prepare("DELETE FROM table_order_items WHERE id = ?").run(orderItemId);
      } else {
        db.prepare("UPDATE table_order_items SET quantity = ?, updated_at = ? WHERE id = ?").run(
          quantity,
          now,
          orderItemId
        );
      }
      recalculateSessionStatus(db, row.session_id);
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "update_session") {
      const sessionId = String(body.sessionId || "");
      const existing = db
        .prepare("SELECT * FROM table_sessions WHERE id = ? AND status != 'completed'")
        .get(sessionId) as Record<string, unknown> | undefined;
      if (!existing) {
        return NextResponse.json({ error: "Active session not found" }, { status: 404 });
      }

      db.prepare(
        "UPDATE table_sessions SET customer_name = ?, customer_phone = ?, notes = ? WHERE id = ?"
      ).run(
        body.customer_name !== undefined ? String(body.customer_name) : existing.customer_name,
        body.customer_phone !== undefined ? String(body.customer_phone) : existing.customer_phone,
        body.notes !== undefined ? String(body.notes) : existing.notes,
        sessionId
      );
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "send_to_kitchen") {
      const sessionId = String(body.sessionId || "");
      const tx = db.transaction(() => {
        const draftItems = db
          .prepare("SELECT * FROM table_order_items WHERE session_id = ? AND kitchen_status = 'draft'")
          .all(sessionId) as { id: string; round_id: string }[];

        if (draftItems.length === 0) return 0;

        db.prepare(
          "UPDATE table_order_items SET kitchen_status = 'new', updated_at = ? WHERE session_id = ? AND kitchen_status = 'draft'"
        ).run(now, sessionId);

        db.prepare(
          "UPDATE table_order_rounds SET sent_to_kitchen = 1 WHERE session_id = ? AND sent_to_kitchen = 0"
        ).run(sessionId);

        recalculateSessionStatus(db, sessionId);
        return draftItems.length;
      });

      const count = tx();
      if (count === 0) {
        return NextResponse.json({ error: "No new draft items to send to kitchen" }, { status: 400 });
      }
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "update_kitchen_item") {
      const orderItemId = String(body.orderItemId || "");
      const kitchenStatus = String(body.kitchen_status || "");
      if (!["new", "preparing", "ready", "served"].includes(kitchenStatus)) {
        return NextResponse.json({ error: "Invalid kitchen status" }, { status: 400 });
      }
      const row = db
        .prepare("SELECT session_id FROM table_order_items WHERE id = ?")
        .get(orderItemId) as { session_id: string } | undefined;
      if (!row) {
        return NextResponse.json({ error: "Order item not found" }, { status: 404 });
      }
      db.prepare("UPDATE table_order_items SET kitchen_status = ?, updated_at = ? WHERE id = ?").run(
        kitchenStatus,
        now,
        orderItemId
      );
      recalculateSessionStatus(db, row.session_id);
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "request_bill") {
      const sessionId = String(body.sessionId || "");
      const discount = Math.max(0, Number(body.discount || 0));

      const tx = db.transaction(() => {
        const sess = db
          .prepare("SELECT * FROM table_sessions WHERE id = ? AND status != 'completed'")
          .get(sessionId) as { id: string; table_id: string } | undefined;
        if (!sess) throw new Error("Active session not found");

        const table = db
          .prepare("SELECT table_number FROM restaurant_tables WHERE id = ?")
          .get(sess.table_id) as { table_number: string } | undefined;

        const items = db
          .prepare("SELECT * FROM table_order_items WHERE session_id = ?")
          .all(sessionId) as { unit_price: number; quantity: number }[];
        if (items.length === 0) throw new Error("Cannot generate bill for empty order");

        const subtotal = items.reduce(
          (sum, it) => sum + Number(it.unit_price || 0) * Number(it.quantity || 1),
          0
        );
        const discountedSub = Math.max(0, subtotal - discount);
        const tax = Math.round(discountedSub * (gstPercent / 100));
        const total = discountedSub + tax;

        const existingBill = db
          .prepare("SELECT * FROM table_bills WHERE session_id = ? ORDER BY created_at DESC LIMIT 1")
          .get(sessionId) as { id: string; paid_amount: number } | undefined;

        if (existingBill) {
          const nextStatus =
            existingBill.paid_amount >= total
              ? "paid"
              : existingBill.paid_amount > 0
                ? "partial"
                : "unpaid";
          db.prepare(
            "UPDATE table_bills SET subtotal = ?, tax = ?, discount = ?, total = ?, status = ? WHERE id = ?"
          ).run(subtotal, tax, discount, total, nextStatus, existingBill.id);
        } else {
          const billNumber = `BILL-${Date.now().toString().slice(-6)}`;
          db.prepare(
            `INSERT INTO table_bills (id, bill_number, session_id, table_id, table_number, subtotal, tax, discount, total, paid_amount, status, created_at, paid_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'unpaid', ?, '')`
          ).run(
            newId("bill"),
            billNumber,
            sessionId,
            sess.table_id,
            table?.table_number || "Table",
            subtotal,
            tax,
            discount,
            total,
            now
          );
        }

        recalculateSessionStatus(db, sessionId);
      });

      tx();
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "record_payment") {
      const sessionId = String(body.sessionId || "");
      const amount = Math.max(0, Number(body.amount || 0));
      const method = String(body.method || "UPI");
      const reference = String(body.reference || "");

      if (amount <= 0) {
        return NextResponse.json({ error: "Payment amount must be greater than 0" }, { status: 400 });
      }

      const tx = db.transaction(() => {
        const sess = db
          .prepare("SELECT * FROM table_sessions WHERE id = ? AND status != 'completed'")
          .get(sessionId) as
          | { id: string; table_id: string; customer_name: string; customer_phone: string; notes: string }
          | undefined;
        if (!sess) throw new Error("Active session not found");

        const bill = db
          .prepare("SELECT * FROM table_bills WHERE session_id = ? ORDER BY created_at DESC LIMIT 1")
          .get(sessionId) as
          | { id: string; bill_number: string; table_number: string; subtotal: number; tax: number; discount: number; total: number; paid_amount: number }
          | undefined;
        if (!bill) throw new Error("Generate the table bill before recording payment");

        db.prepare(
          `INSERT INTO table_payments (id, bill_id, session_id, amount, method, reference, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(newId("pay"), bill.id, sessionId, amount, method, reference, now);

        const newPaid = Number(bill.paid_amount || 0) + amount;
        const isSettled = newPaid >= Number(bill.total || 0);
        const nextBillStatus = isSettled ? "paid" : "partial";

        db.prepare("UPDATE table_bills SET paid_amount = ?, status = ?, paid_at = ? WHERE id = ?").run(
          newPaid,
          nextBillStatus,
          isSettled ? now : "",
          bill.id
        );

        if (isSettled) {
          db.prepare("UPDATE table_sessions SET status = 'completed', closed_at = ? WHERE id = ?").run(
            now,
            sessionId
          );

          // Record completed order in main orders ledger for Analytics & CRM
          const sessionItems = db
            .prepare("SELECT * FROM table_order_items WHERE session_id = ?")
            .all(sessionId) as {
              item_id: string;
              name: string;
              unit_price: number;
              quantity: number;
              size: string;
              variation: string;
              customizations_json: string;
            }[];

          const mappedItems = sessionItems.map((it) => ({
            id: it.item_id,
            name: it.name,
            quantity: it.quantity,
            unitPrice: it.unit_price,
            size: it.size || undefined,
            variation: it.variation || undefined,
            customizations: (() => {
              try {
                return JSON.parse(it.customizations_json || "[]");
              } catch {
                return [];
              }
            })(),
          }));

          db.prepare(
            `INSERT INTO orders (
              id, order_number, customer_name, customer_phone, customer_email,
              delivery_type, table_or_address, notes, items_json, subtotal, tax, total,
              status, channel, payment_method, discount, restaurant_id, created_at
            ) VALUES (?, ?, ?, ?, '', 'dine_in', ?, ?, ?, ?, ?, ?, 'completed', 'pos', ?, ?, ?, ?)`
          ).run(
            newId("ord"),
            bill.bill_number,
            sess.customer_name || "Walk-in Guest",
            sess.customer_phone || "9999999999",
            bill.table_number,
            sess.notes || "",
            JSON.stringify(mappedItems),
            bill.subtotal,
            bill.tax,
            bill.total,
            method,
            bill.discount,
            restaurantId,
            now
          );
        } else {
          recalculateSessionStatus(db, sessionId);
        }
      });

      tx();
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "transfer_table") {
      const fromSessionId = String(body.sessionId || "");
      const targetTableId = String(body.targetTableId || "");

      const targetBusy = db
        .prepare("SELECT id FROM table_sessions WHERE table_id = ? AND status != 'completed'")
        .get(targetTableId);
      if (targetBusy) {
        return NextResponse.json({ error: "Target table already has an active session" }, { status: 400 });
      }

      db.prepare("UPDATE table_sessions SET table_id = ? WHERE id = ?").run(targetTableId, fromSessionId);
      db.prepare("UPDATE table_bills SET table_id = ? WHERE session_id = ?").run(
        targetTableId,
        fromSessionId
      );
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "merge_tables") {
      const sourceSessionId = String(body.sourceSessionId || "");
      const targetSessionId = String(body.targetSessionId || "");
      if (!sourceSessionId || !targetSessionId || sourceSessionId === targetSessionId) {
        return NextResponse.json({ error: "Select two distinct active tables to merge" }, { status: 400 });
      }

      const tx = db.transaction(() => {
        const maxRound = (
          db
            .prepare("SELECT COALESCE(MAX(round_number), 0) as m FROM table_order_rounds WHERE session_id = ?")
            .get(targetSessionId) as { m: number }
        ).m;

        const srcRounds = db
          .prepare("SELECT * FROM table_order_rounds WHERE session_id = ? ORDER BY round_number ASC")
          .all(sourceSessionId) as { id: string; round_number: number }[];

        srcRounds.forEach((r, idx) => {
          const newRoundNum = maxRound + idx + 1;
          db.prepare("UPDATE table_order_rounds SET session_id = ?, round_number = ? WHERE id = ?").run(
            targetSessionId,
            newRoundNum,
            r.id
          );
          db.prepare("UPDATE table_order_items SET session_id = ?, round_number = ? WHERE round_id = ?").run(
            targetSessionId,
            newRoundNum,
            r.id
          );
        });

        db.prepare(
          "UPDATE table_sessions SET status = 'completed', closed_at = ?, merged_from_table_id = ? WHERE id = ?"
        ).run(now, targetSessionId, sourceSessionId);

        recalculateSessionStatus(db, targetSessionId);
      });

      tx();
      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    if (action === "manage_table") {
      const mode = String(body.mode || "create");
      if (mode === "create") {
        const tableNumber = String(body.table_number || "").trim();
        const name = String(body.name || tableNumber).trim();
        if (!tableNumber) {
          return NextResponse.json({ error: "Table number is required" }, { status: 400 });
        }
        const maxOrder = (
          db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM restaurant_tables").get() as {
            m: number;
          }
        ).m;
        db.prepare(
          `INSERT INTO restaurant_tables (id, restaurant_id, table_number, name, capacity, is_active, display_order, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
        ).run(newId("tbl"), restaurantId, tableNumber, name, Number(body.capacity || 4), maxOrder + 1, now);
      } else if (mode === "update") {
        const tableId = String(body.tableId || "");
        db.prepare(
          "UPDATE restaurant_tables SET table_number = ?, name = ?, capacity = ?, is_active = ? WHERE id = ?"
        ).run(
          String(body.table_number || ""),
          String(body.name || ""),
          Number(body.capacity || 4),
          body.is_active ? 1 : 0,
          tableId
        );
      } else if (mode === "set_visible_count") {
        const count = Math.max(1, Math.min(30, Number(body.count || 8)));
        const existingTables = db
          .prepare("SELECT * FROM restaurant_tables WHERE restaurant_id = ? ORDER BY display_order ASC, table_number ASC")
          .all(restaurantId) as { id: string; display_order: number }[];

        for (let i = existingTables.length + 1; i <= count; i++) {
          const numStr = `Table ${String(i).padStart(2, "0")}`;
          db.prepare(
            `INSERT INTO restaurant_tables (id, restaurant_id, table_number, name, capacity, is_active, display_order, created_at)
             VALUES (?, ?, ?, ?, 4, 1, ?, ?)`
          ).run(newId("tbl"), restaurantId, numStr, numStr, i, now);
        }

        const allTables = db
          .prepare("SELECT id FROM restaurant_tables WHERE restaurant_id = ? ORDER BY display_order ASC, table_number ASC")
          .all(restaurantId) as { id: string }[];

        allTables.forEach((tb, idx) => {
          const shouldBeActive = idx < count ? 1 : 0;
          if (!shouldBeActive) {
            const hasSess = db
              .prepare("SELECT id FROM table_sessions WHERE table_id = ? AND status != 'completed'")
              .get(tb.id);
            if (hasSess) return;
          }
          db.prepare("UPDATE restaurant_tables SET is_active = ? WHERE id = ?").run(shouldBeActive, tb.id);
        });
      } else if (mode === "delete") {
        const tableId = String(body.tableId || "");
        const hasActive = db
          .prepare("SELECT id FROM table_sessions WHERE table_id = ? AND status != 'completed'")
          .get(tableId);
        if (hasActive) {
          return NextResponse.json(
            { error: "Cannot delete a table with an active order or unpaid bill." },
            { status: 400 }
          );
        }
        db.prepare("DELETE FROM restaurant_tables WHERE id = ?").run(tableId);
      }

      return NextResponse.json(getPosOverview(db, restaurantId, gstPercent));
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "POS operation failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
