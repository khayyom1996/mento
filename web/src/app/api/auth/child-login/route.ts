import { NextResponse } from "next/server";
import { loginChild, setChildSession } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { familyCode?: string; pin?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await loginChild(body.familyCode ?? "", body.pin ?? "");
  if (!result.ok) {
    const status = result.error === "FIREBASE_NOT_CONFIGURED" ? 503 : 401;
    return NextResponse.json({ error: result.error }, { status });
  }

  await setChildSession(result.data.childId);
  return NextResponse.json({ ok: true, name: result.data.name });
}
