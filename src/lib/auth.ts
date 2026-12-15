import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "nord_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type StaffRole = "admin" | "reception";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "nord-things-editorial-secret-2026-key";
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(username: string, password: string): StaffRole | null {
  const adminUser = process.env.ADMIN_USERNAME || "admin";
  const adminPass = process.env.ADMIN_PASSWORD || "nordthings2026";
  if (safeEqual(username, adminUser) && safeEqual(password, adminPass)) {
    return "admin";
  }

  const recUser = process.env.RECEPTION_USERNAME || "reception";
  const recPass = process.env.RECEPTION_PASSWORD || "reception2026";
  if (safeEqual(username, recUser) && safeEqual(password, recPass)) {
    return "reception";
  }

  return null;
}

export function createSessionToken(username: string, role: StaffRole): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): { sub: string; role: StaffRole } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    const role: StaffRole = parsed.role === "reception" ? "reception" : "admin";
    return { sub: String(parsed.sub || "admin"), role };
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<{ sub: string; role: StaffRole } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getAdminSession(): Promise<{ sub: string; role: StaffRole } | null> {
  const session = await getStaffSession();
  if (!session || session.role !== "admin") return null;
  return session;
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
