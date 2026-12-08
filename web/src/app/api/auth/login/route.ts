import { NextResponse } from "next/server";
import { loginParent } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { email?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await loginParent(body.email ?? "", body.password ?? "");
  if (!result.ok) {
    const status = result.error === "FIREBASE_NOT_CONFIGURED" ? 503 : 401;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ ok: true, name: result.data.name });
}
