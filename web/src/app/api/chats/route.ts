import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const chats = await repo.getChildChats(session.childId);
  return NextResponse.json({ chats });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { subject?: string; grade?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  try {
    const chat = await repo.createChat(session.childId, body.subject ?? "", body.grade ?? "");
    return NextResponse.json({ chat });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
