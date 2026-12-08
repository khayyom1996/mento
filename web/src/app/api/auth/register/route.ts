import { NextResponse } from "next/server";
import { registerParent } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { email?: string; password?: string; name?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await registerParent(body.email ?? "", body.password ?? "", body.name ?? "");
  if (!result.ok) {
    const status =
      result.error === "FIREBASE_NOT_CONFIGURED"
        ? 503
        : result.error === "EMAIL_TAKEN"
          ? 409
          : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ ok: true });
}
