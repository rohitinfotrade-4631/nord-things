import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, mapOrderRow, mapReservationRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const question = String(body.question || "").toLowerCase().trim();
  const db = getDb();

  const orders = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC")
    .all()
    .map((r) => mapOrderRow(r as Record<string, unknown>));

  const reservations = db
    .prepare("SELECT * FROM reservations ORDER BY date ASC")
    .all()
    .map((r) => mapReservationRow(r as Record<string, unknown>));

  const inventory = db
    .prepare("SELECT * FROM inventory_items WHERE restaurant_id = ?")
    .all(session.restaurantId) as {
    name: string;
    current_stock: number;
    min_stock: number;
    unit: string;
  }[];

  const expenses = db
    .prepare("SELECT * FROM expenses WHERE restaurant_id = ?")
    .all(session.restaurantId) as { title: string; amount: number; category: string }[];

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const lowStock = inventory.filter((i) => i.current_stock <= i.min_stock);

  // Dish popularity from actual orders
  const dishCounts: Record<string, number> = {};
  for (const o of orders) {
    for (const item of o.items) {
      dishCounts[item.name] = (dishCounts[item.name] || 0) + item.quantity;
    }
  }
  const topDishes = Object.entries(dishCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  let answer = "";

  if (question.includes("inventory") || question.includes("stock")) {
    answer =
      lowStock.length > 0
        ? `Inventory Alert: ${lowStock.length} item(s) are at or below minimum stock: ${lowStock
            .map((i) => `${i.name} (${i.current_stock} ${i.unit} left, min ${i.min_stock})`)
            .join("; ")}. Recommend creating a supplier restock order today.`
        : `All ${inventory.length} tracked ingredients are healthy and above minimum stock thresholds.`;
  } else if (question.includes("expense") || question.includes("profit")) {
    const net = totalRevenue - totalExpenses;
    answer = `Total Revenue from ${orders.length} order(s) is ₹${totalRevenue.toLocaleString("en-IN")}. Recorded Expenses total ₹${totalExpenses.toLocaleString("en-IN")}, yielding a current net margin of ₹${net.toLocaleString("en-IN")}.`;
  } else if (question.includes("reservation") || question.includes("booking")) {
    const upcoming = reservations.filter(
      (r) => r.status === "pending" || r.status === "confirmed"
    );
    answer = `You have ${reservations.length} total reservation(s), with ${upcoming.length} upcoming/pending booking(s) and ${reservations.reduce((s, r) => s + r.guests, 0)} total expected guests.`;
  } else if (question.includes("dish") || question.includes("popular") || question.includes("best")) {
    answer =
      topDishes.length > 0
        ? `Top-performing dishes based on live orders: ${topDishes
            .map(([name, qty]) => `${name} (${qty} ordered)`)
            .join(", ")}.`
        : "No dish order volume recorded yet. Once POS or online orders arrive, top dishes will be ranked here.";
  } else {
    answer = [
      `Live Restaurant Summary:`,
      `• Revenue: ₹${totalRevenue.toLocaleString("en-IN")} across ${orders.length} order(s) (${orders.filter((o) => o.status === "pending").length} pending).`,
      `• Reservations: ${reservations.length} total (${reservations.filter((r) => r.status === "pending" || r.status === "confirmed").length} upcoming).`,
      `• Expenses: ₹${totalExpenses.toLocaleString("en-IN")} across ${expenses.length} entries.`,
      `• Inventory Alerts: ${lowStock.length} low-stock item(s)${lowStock.length > 0 ? ` (${lowStock.map((i) => i.name).join(", ")})` : ""}.`,
      topDishes.length > 0
        ? `• Top Dish: ${topDishes[0][0]} (${topDishes[0][1]} units).`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return NextResponse.json({
    answer,
    metrics: {
      totalRevenue,
      totalExpenses,
      ordersCount: orders.length,
      reservationsCount: reservations.length,
      lowStockCount: lowStock.length,
    },
  });
}
