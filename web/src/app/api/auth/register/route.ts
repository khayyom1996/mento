import { NextResponse } from "next/server";
import { registerParent, setSession } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { email?: string; password?: string; name?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await registerParent(body.email ?? "", body.password ?? "", body.name ?? "");
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.error === "EMAIL_TAKEN" ? 409 : 400 });
  }

  await setSession({ role: "parent", userId: result.data.userId });
  return NextResponse.json({ ok: true });
}
