import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "crypto";
import { firebaseAdminConfigured, getAdminAuth, getAdminDb } from "./firebase-admin";

const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 дней
const SESSION_TTL_MS = SESSION_TTL_SEC * 1000;
const PARENT_COOKIE = "mento_parent_sid";
const CHILD_COOKIE = "mento_child_sid";

export type Session = {
  role: "parent" | "child";
  userId?: string;
  childId?: string;
};

export type AuthResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  };
}

function sessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.FIREBASE_PRIVATE_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "mento-kz-dev-session-secret-change-in-prod"
  );
}

function signChildToken(childId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ role: "child", childId, exp })).toString("base64url");
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyChildToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: string;
      childId?: string;
      exp?: number;
    };
    if (parsed.role !== "child" || !parsed.childId || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed.childId;
  } catch {
    return null;
  }
}

// --- сессии (Firebase Session Cookie для родителя + HMAC cookie для ученика, без Redis) ---

export async function setParentSessionFromIdToken(
  idToken: string,
): Promise<AuthResult<{ userId: string; email: string; name: string }>> {
  if (!firebaseAdminConfigured()) {
    return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };
  }
  try {
    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: SESSION_TTL_MS });

    const email = (decoded.email ?? "").toLowerCase();
    const name = decoded.name || email.split("@")[0] || "Родитель";
    await ensureParentProfile(decoded.uid, email, name);

    const c = await cookies();
    c.set(CHILD_COOKIE, "", { maxAge: 0, path: "/" });
    c.set(PARENT_COOKIE, sessionCookie, cookieOptions());

    return { ok: true, data: { userId: decoded.uid, email, name } };
  } catch (err) {
    console.error("setParentSessionFromIdToken error:", err);
    return { ok: false, error: "INVALID_TOKEN" };
  }
}

export async function setChildSession(childId: string): Promise<void> {
  const c = await cookies();
  c.set(PARENT_COOKIE, "", { maxAge: 0, path: "/" });
  c.set(CHILD_COOKIE, signChildToken(childId), cookieOptions());
}

export async function getSession(): Promise<Session | null> {
  const c = await cookies();

  const childToken = c.get(CHILD_COOKIE)?.value;
  if (childToken) {
    const childId = verifyChildToken(childToken);
    if (childId) return { role: "child", childId };
  }

  const parentCookie = c.get(PARENT_COOKIE)?.value;
  if (parentCookie && firebaseAdminConfigured()) {
    try {
      const decoded = await getAdminAuth().verifySessionCookie(parentCookie, true);
      return { role: "parent", userId: decoded.uid };
    } catch {
      return null;
    }
  }

  return null;
}

export async function clearSession(): Promise<void> {
  const c = await cookies();
  c.set(PARENT_COOKIE, "", { maxAge: 0, path: "/" });
  c.set(CHILD_COOKIE, "", { maxAge: 0, path: "/" });
}

// --- родитель (Firebase Auth + Firestore users/{uid}) ---

export async function ensureParentProfile(uid: string, email: string, name: string): Promise<void> {
  const db = getAdminDb();
  const ref = db.collection("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      email: email.trim().toLowerCase(),
      name: name.trim() || "Родитель",
      createdAt: new Date().toISOString(),
    });
  } else if (name.trim() && !snap.data()?.name) {
    await ref.update({ name: name.trim() });
  }
}

export async function getParentProfile(uid: string) {
  if (!firebaseAdminConfigured()) return null;
  const snap = await getAdminDb().collection("users").doc(uid).get();
  if (!snap.exists) {
    try {
      const u = await getAdminAuth().getUser(uid);
      return { id: u.uid, email: u.email ?? "", name: u.displayName ?? u.email ?? "Родитель" };
    } catch {
      return null;
    }
  }
  const d = snap.data()!;
  return { id: snap.id, email: String(d.email ?? ""), name: String(d.name ?? "") };
}

/** Серверная регистрация родителя через Firebase Auth + обмен на Session Cookie. */
export async function registerParent(
  email: string,
  password: string,
  name: string,
): Promise<AuthResult<{ userId: string }>> {
  if (!firebaseAdminConfigured()) return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes("@") || password.length < 6) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  try {
    const auth = getAdminAuth();
    const user = await auth.createUser({
      email: normalized,
      password,
      displayName: name.trim(),
    });
    await ensureParentProfile(user.uid, normalized, name);

    // Получаем idToken через Identity Toolkit, чтобы сразу выдать Firebase Session Cookie
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (apiKey) {
      const signIn = await signInWithFirebasePassword(normalized, password, apiKey);
      if (signIn.ok) {
        await setParentSessionFromIdToken(signIn.data.idToken);
      }
    }
    return { ok: true, data: { userId: user.uid } };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "auth/email-already-exists") return { ok: false, error: "EMAIL_TAKEN" };
    console.error("registerParent error:", err);
    return { ok: false, error: "INVALID_INPUT" };
  }
}

async function signInWithFirebasePassword(
  email: string,
  password: string,
  apiKey: string,
): Promise<AuthResult<{ idToken: string; localId: string }>> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  if (!res.ok) return { ok: false, error: "INVALID_CREDENTIALS" };
  const data = (await res.json()) as { idToken?: string; localId?: string };
  if (!data.idToken || !data.localId) return { ok: false, error: "INVALID_CREDENTIALS" };
  return { ok: true, data: { idToken: data.idToken, localId: data.localId } };
}

export async function loginParent(
  email: string,
  password: string,
): Promise<AuthResult<{ userId: string; name: string }>> {
  if (!firebaseAdminConfigured()) return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };

  const signIn = await signInWithFirebasePassword(email.trim().toLowerCase(), password, apiKey);
  if (!signIn.ok) return { ok: false, error: "INVALID_CREDENTIALS" };

  const sessionRes = await setParentSessionFromIdToken(signIn.data.idToken);
  if (!sessionRes.ok) return { ok: false, error: sessionRes.error };

  return { ok: true, data: { userId: sessionRes.data.userId, name: sessionRes.data.name } };
}

// --- ученик (Firestore children/{childId}, вход по коду MENTO-XXXXXX + PIN) ---

function generateFamilyCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `MENTO-${code}`;
}

export async function createChild(
  parentId: string,
  name: string,
  grade: string,
  pin: string,
): Promise<AuthResult<{ familyCode: string }>> {
  if (!firebaseAdminConfigured()) return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: "INVALID_PIN" };

  const db = getAdminDb();
  const pinHash = await bcrypt.hash(pin, 10);
  let familyCode = generateFamilyCode();

  for (let i = 0; i < 5; i++) {
    const snap = await db.collection("children").where("familyCode", "==", familyCode).limit(1).get();
    if (snap.empty) break;
    familyCode = generateFamilyCode();
  }

  await db.collection("children").add({
    name: name.trim(),
    grade: String(grade),
    familyCode,
    pinHash,
    parentId,
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    combo: 0,
    masteredTopics: [],
    createdAt: new Date().toISOString(),
  });

  return { ok: true, data: { familyCode } };
}

export async function loginChild(
  familyCode: string,
  pin: string,
): Promise<AuthResult<{ childId: string; name: string }>> {
  if (!firebaseAdminConfigured()) return { ok: false, error: "FIREBASE_NOT_CONFIGURED" };
  const db = getAdminDb();
  const snap = await db
    .collection("children")
    .where("familyCode", "==", familyCode.trim().toUpperCase())
    .limit(1)
    .get();

  if (snap.empty) return { ok: false, error: "INVALID_CREDENTIALS" };
  const doc = snap.docs[0];
  const data = doc.data();
  const valid = await bcrypt.compare(pin, String(data.pinHash ?? ""));
  if (!valid) return { ok: false, error: "INVALID_CREDENTIALS" };

  return { ok: true, data: { childId: doc.id, name: String(data.name ?? "") } };
}
