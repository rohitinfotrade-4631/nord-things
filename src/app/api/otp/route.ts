import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function ensureOtpTable() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS otp_codes (
      phone TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);
  return db;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = String(body.phone || "").replace(/\s+/g, "").trim();
    if (phone.length < 8) {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const code = String(Math.floor(1000 + Math.random() * 9000));
    const expiresAt = Date.now() + 1000 * 60 * 10; // 10 minutes
    const db = ensureOtpTable();

    db.prepare(
      "INSERT OR REPLACE INTO otp_codes (phone, code, expires_at) VALUES (?, ?, ?)"
    ).run(phone, code, expiresAt);

    // Local demo mode returns the generated 4-digit OTP so it can be tested immediately without an external SMS gateway
    return NextResponse.json({ sent: true, demoOtp: code });
  } catch (err) {
    console.error("POST /api/otp error:", err);
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = String(body.phone || "").replace(/\s+/g, "").trim();
    const code = String(body.code || "").trim();

    if (!phone || !/^\d{4}$/.test(code)) {
      return NextResponse.json(
        { error: "Enter a valid 4-digit OTP." },
        { status: 400 }
      );
    }

    const db = ensureOtpTable();
    const row = db
      .prepare("SELECT code, expires_at FROM otp_codes WHERE phone = ?")
      .get(phone) as { code: string; expires_at: number } | undefined;

    if (!row || Date.now() > row.expires_at) {
      return NextResponse.json(
        { error: "OTP expired or not requested. Please resend." },
        { status: 400 }
      );
    }

    if (row.code !== code) {
      return NextResponse.json({ error: "Incorrect 4-digit OTP." }, { status: 400 });
    }

    db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(phone);
    return NextResponse.json({ verified: true });
  } catch (err) {
    console.error("PUT /api/otp error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
