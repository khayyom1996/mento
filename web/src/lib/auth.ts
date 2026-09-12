import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { prisma } from "./db";
import { redis } from "./redis";

const SESSION_TTL = 60 * 60 * 24 * 7; // 7 дней (секунды)
const SESSION_COOKIE = "sid";

export type Session = {
  role: "parent" | "child";
  userId?: string;
  childId?: string;
};

export type AuthResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

// --- сессии ---

async function createSessionToken(data: Session): Promise<string> {
  const token = randomUUID();
  await redis.set(`session:${token}`, JSON.stringify(data), "EX", SESSION_TTL);
  return token;
}

export async function setSession(data: Session): Promise<void> {
  const token = await createSessionToken(data);
  const c = await cookies();
  c.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const raw = await redis.get(`session:${token}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) await redis.del(`session:${token}`);
  c.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
}

// --- родитель ---

export async function registerParent(
  email: string,
  password: string,
  name: string,
): Promise<AuthResult<{ userId: string }>> {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes("@") || password.length < 6) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) return { ok: false, error: "EMAIL_TAKEN" };

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email: normalized, name, passwordHash },
  });
  return { ok: true, data: { userId: user.id } };
}

export async function loginParent(
  email: string,
  password: string,
): Promise<AuthResult<{ userId: string; name: string }>> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) return { ok: false, error: "INVALID_CREDENTIALS" };
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return { ok: false, error: "INVALID_CREDENTIALS" };
  return { ok: true, data: { userId: user.id, name: user.name } };
}

// --- ученик ---

function generateFamilyCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `MENTOR-${code}`;
}

export async function createChild(
  parentId: string,
  name: string,
  grade: string,
  pin: string,
): Promise<AuthResult<{ familyCode: string }>> {
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: "INVALID_PIN" };

  const pinHash = await bcrypt.hash(pin, 10);
  let familyCode = generateFamilyCode();

  // редко, но защищаемся от коллизии кода
  for (let i = 0; i < 5; i++) {
    const exists = await prisma.child.findUnique({ where: { familyCode } });
    if (!exists) break;
    familyCode = generateFamilyCode();
  }

  const child = await prisma.child.create({
    data: { name, grade, familyCode, pinHash, parentId },
  });
  await prisma.forest.create({ data: { childId: child.id } });

  return { ok: true, data: { familyCode: child.familyCode } };
}

export async function loginChild(
  familyCode: string,
  pin: string,
): Promise<AuthResult<{ childId: string; name: string }>> {
  const child = await prisma.child.findUnique({ where: { familyCode: familyCode.trim().toUpperCase() } });
  if (!child) return { ok: false, error: "INVALID_CREDENTIALS" };
  const valid = await bcrypt.compare(pin, child.pinHash);
  if (!valid) return { ok: false, error: "INVALID_CREDENTIALS" };
  return { ok: true, data: { childId: child.id, name: child.name } };
}
