import { NextResponse } from "next/server";
import { loginParent, setSession } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { email?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await loginParent(body.email ?? "", body.password ?? "");
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  await setSession({ role: "parent", userId: result.data.userId });
  return NextResponse.json({ ok: true, name: result.data.name });
}
