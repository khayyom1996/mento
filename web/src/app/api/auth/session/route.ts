import { NextResponse } from "next/server";
import { setParentSessionFromIdToken } from "@/lib/auth";

/**
 * Принимает Firebase Auth ID Token (после Google Sign-In или Email/Password на клиенте)
 * и устанавливает защищённую HttpOnly Firebase Session Cookie.
 */
export async function POST(req: Request) {
  let body: { idToken?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!body.idToken) {
    return NextResponse.json({ error: "idToken required" }, { status: 400 });
  }

  const result = await setParentSessionFromIdToken(body.idToken);
  if (!result.ok) {
    const status = result.error === "FIREBASE_NOT_CONFIGURED" ? 503 : 401;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ ok: true, user: result.data });
}
