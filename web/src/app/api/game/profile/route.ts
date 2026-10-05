import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: { avatar?: string; color?: string; nickname?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  await repo.updateProfile(session.childId, {
    avatar: body.avatar,
    color: body.color,
    nickname: body.nickname,
  });
  return NextResponse.json({ ok: true });
}
