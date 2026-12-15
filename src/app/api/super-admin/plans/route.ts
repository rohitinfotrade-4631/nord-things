import { NextRequest, NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Plan name is required" }, { status: 400 });
  }

  const db = getDb();
  const id = newId("plan");
  const features = Array.isArray(body.features)
    ? JSON.stringify(body.features)
    : JSON.stringify(
        String(body.features_text || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );

  db.prepare(
    `INSERT INTO subscription_plans (id, name, monthly_price, yearly_price, trial_days, max_staff, max_branches, features_json, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    name,
    Number(body.monthly_price || 0),
    Number(body.yearly_price || 0),
    Number(body.trial_days ?? 14),
    Number(body.max_staff || 25),
    Number(body.max_branches || 1),
    features,
    body.is_active === false ? 0 : 1
  );

  const plan = db.prepare("SELECT * FROM subscription_plans WHERE id = ?").get(id);
  return NextResponse.json({ plan }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "Plan id is required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM subscription_plans WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  db.prepare(
    `UPDATE subscription_plans SET
       name = ?,
       monthly_price = ?,
       yearly_price = ?,
       trial_days = ?,
       max_staff = ?,
       max_branches = ?,
       is_active = ?
     WHERE id = ?`
  ).run(
    body.name !== undefined ? String(body.name) : existing.name,
    body.monthly_price !== undefined ? Number(body.monthly_price) : existing.monthly_price,
    body.yearly_price !== undefined ? Number(body.yearly_price) : existing.yearly_price,
    body.trial_days !== undefined ? Number(body.trial_days) : existing.trial_days,
    body.max_staff !== undefined ? Number(body.max_staff) : existing.max_staff,
    body.max_branches !== undefined ? Number(body.max_branches) : existing.max_branches,
    body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
    id
  );

  const plan = db.prepare("SELECT * FROM subscription_plans WHERE id = ?").get(id);
  return NextResponse.json({ plan });
}
