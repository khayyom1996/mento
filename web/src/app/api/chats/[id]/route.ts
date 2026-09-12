import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const chat = await repo.getChatDetail(id);
  if (!chat || chat.childId !== session.childId) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const forest = await repo.getForest(session.childId);
  return NextResponse.json({ chat, forest });
}
