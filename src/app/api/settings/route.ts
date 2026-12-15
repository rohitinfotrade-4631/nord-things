import { NextRequest, NextResponse } from "next/server";
import { getCmsConfig, getDb } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { mergeCmsConfig } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'").get() as
    | { value: string }
    | undefined;
  return NextResponse.json({
    whatsappNumber: row?.value || "919876543210",
    cms: getCmsConfig(db),
  });
}

export async function PUT(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const db = getDb();

  if (body.whatsappNumber !== undefined) {
    const whatsappNumber = String(body.whatsappNumber).replace(/[^0-9]/g, "");
    if (!whatsappNumber) {
      return NextResponse.json({ error: "Valid WhatsApp number required" }, { status: 400 });
    }
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('whatsapp_number', ?)").run(
      whatsappNumber
    );
  }

  if (body.cms !== undefined) {
    const merged = mergeCmsConfig(JSON.stringify(body.cms));
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('cms_config', ?)").run(
      JSON.stringify(merged)
    );
  }

  const waRow = db.prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'").get() as
    | { value: string }
    | undefined;

  return NextResponse.json({
    whatsappNumber: waRow?.value || "919876543210",
    cms: getCmsConfig(db),
  });
}
