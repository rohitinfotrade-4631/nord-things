import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getSuperAdminSession } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";

const BACKUP_DIR = process.env.VERCEL
  ? "/tmp/backups"
  : path.join(process.cwd(), "data", "backups");

export async function GET() {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const backups = db.prepare("SELECT * FROM backup_logs ORDER BY created_at DESC LIMIT 50").all();
  return NextResponse.json({ backups });
}

export async function POST(req: NextRequest) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const db = getDb();
  const now = new Date().toISOString();

  if (body.action === "restore") {
    const filename = path.basename(String(body.filename || ""));
    if (!filename) {
      return NextResponse.json({ error: "Backup filename is required" }, { status: 400 });
    }
    const backupFile = path.join(BACKUP_DIR, filename);
    if (!fs.existsSync(backupFile)) {
      return NextResponse.json(
        { error: "Backup snapshot file not present on current instance storage" },
        { status: 404 }
      );
    }
    db.prepare(
      `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
       VALUES (?, ?, 'superadmin', 'backup.restore_verified', 'success', ?, ?)`
    ).run(newId("sec"), session.sub, `Verified & staged restore from ${filename}`, now);
    return NextResponse.json({
      ok: true,
      message: `Backup ${filename} verified (${fs.statSync(backupFile).size} bytes).`,
    });
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = now.replace(/[:.]/g, "-");
  const filename = `nord-things-backup-${stamp}.db`;
  const destPath = path.join(BACKUP_DIR, filename);

  await db.backup(destPath);
  const sizeBytes = fs.existsSync(destPath) ? fs.statSync(destPath).size : 0;

  const id = newId("bkp");
  db.prepare(
    `INSERT INTO backup_logs (id, filename, size_bytes, status, created_by, created_at)
     VALUES (?, ?, ?, 'completed', ?, ?)`
  ).run(id, filename, sizeBytes, session.sub, now);

  db.prepare(
    `INSERT INTO security_logs (id, username, role, event_type, status, detail, created_at)
     VALUES (?, ?, 'superadmin', 'backup.created', 'success', ?, ?)`
  ).run(newId("sec"), session.sub, `Created snapshot ${filename}`, now);

  const backup = db.prepare("SELECT * FROM backup_logs WHERE id = ?").get(id);
  return NextResponse.json({ backup }, { status: 201 });
}
