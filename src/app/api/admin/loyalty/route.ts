import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const accounts = db
    .prepare("SELECT * FROM loyalty_accounts WHERE restaurant_id = ? ORDER BY points_balance DESC")
    .all(session.restaurantId);
  const campaigns = db
    .prepare("SELECT * FROM loyalty_campaigns WHERE restaurant_id = ? ORDER BY created_at DESC")
    .all(session.restaurantId);

  return NextResponse.json({ accounts, campaigns });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  const now = new Date().toISOString();

  if (body.type === "campaign") {
    const id = newId("loy-c");
    db.prepare(`
      INSERT INTO loyalty_campaigns (id, restaurant_id, name, points_per_100, reward_threshold, reward_description, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      id,
      session.restaurantId,
      String(body.name || "New Reward Campaign"),
      Number(body.points_per_100 || 10),
      Number(body.reward_threshold || 250),
      String(body.reward_description || ""),
      now
    );
    const created = db.prepare("SELECT * FROM loyalty_campaigns WHERE id = ?").get(id);
    return NextResponse.json({ campaign: created }, { status: 201 });
  }

  // Award or redeem points for a customer
  const phone = String(body.customer_phone || "").trim();
  const name = String(body.customer_name || "Guest").trim();
  const pointsDelta = Math.round(Number(body.points || 0));
  if (!phone || pointsDelta === 0) {
    return NextResponse.json({ error: "Phone and points required" }, { status: 400 });
  }

  const existing = db
    .prepare("SELECT * FROM loyalty_accounts WHERE customer_phone = ? AND restaurant_id = ?")
    .get(phone, session.restaurantId) as Record<string, unknown> | undefined;

  if (existing) {
    const balance = Math.max(0, Number(existing.points_balance || 0) + pointsDelta);
    const earned =
      Number(existing.total_earned || 0) + (pointsDelta > 0 ? pointsDelta : 0);
    const redeemed =
      Number(existing.total_redeemed || 0) + (pointsDelta < 0 ? Math.abs(pointsDelta) : 0);
    const tier = balance >= 500 ? "Platinum" : balance >= 250 ? "Gold" : "Silver";

    db.prepare(`
      UPDATE loyalty_accounts SET points_balance = ?, total_earned = ?, total_redeemed = ?, tier = ?, updated_at = ?
      WHERE id = ?
    `).run(balance, earned, redeemed, tier, now, existing.id);

    const updated = db.prepare("SELECT * FROM loyalty_accounts WHERE id = ?").get(existing.id);
    return NextResponse.json({ account: updated });
  }

  const id = newId("loy-a");
  const bal = Math.max(0, pointsDelta);
  const tier = bal >= 500 ? "Platinum" : bal >= 250 ? "Gold" : "Silver";
  db.prepare(`
    INSERT INTO loyalty_accounts (id, restaurant_id, customer_phone, customer_name, points_balance, total_earned, total_redeemed, tier, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(id, session.restaurantId, phone, name, bal, bal, tier, now);

  const created = db.prepare("SELECT * FROM loyalty_accounts WHERE id = ?").get(id);
  return NextResponse.json({ account: created }, { status: 201 });
}
