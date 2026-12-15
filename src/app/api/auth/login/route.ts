import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyEnvCredentials,
  type StaffRole,
} from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { verifyHashedPassword } from "@/lib/db-platform";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    const db = getDb();
    let role: StaffRole | null = verifyEnvCredentials(username, password);
    let restaurantId = "rest-nord-flagship";

    // Also check platform_users table in SQLite
    const userRow = db
      .prepare("SELECT * FROM platform_users WHERE username = ?")
      .get(username) as Record<string, unknown> | undefined;

    if (userRow) {
      if (!userRow.is_active) {
        db.prepare(
          "INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at) VALUES (?, ?, ?, 'login', 'blocked', 'Account deactivated', ?)"
        ).run(newId("sec"), username, String(userRow.role), new Date().toISOString());
        return NextResponse.json({ error: "Account is deactivated" }, { status: 403 });
      }
      if (!role && verifyHashedPassword(password, String(userRow.password_hash || ""))) {
        role = userRow.role === "superadmin" ? "superadmin" : "admin";
        restaurantId = String(userRow.restaurant_id || "rest-nord-flagship");
      }
    }

    if (!role) {
      db.prepare(
        "INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at) VALUES (?, ?, 'unknown', 'login', 'failed', 'Invalid username or password', ?)"
      ).run(newId("sec"), username || "anonymous", new Date().toISOString());
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const now = new Date().toISOString();
    if (userRow) {
      db.prepare("UPDATE platform_users SET last_login_at = ? WHERE id = ?").run(
        now,
        userRow.id
      );
    }
    db.prepare(
      "INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at) VALUES (?, ?, ?, 'login', 'success', 'Authenticated session', ?)"
    ).run(newId("sec"), username, role, now);

    const token = createSessionToken(username, role, restaurantId);
    const res = NextResponse.json({ ok: true, username, role, restaurantId });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
