import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const reward = await prisma.reward.findUnique({ where: { id } });
  if (!reward || reward.childId !== session.childId) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const forest = await prisma.forest.findUnique({ where: { childId: session.childId } });
  const mastered = forest?.masteredTopics?.length ?? 0;
  if (mastered < reward.cost) {
    return NextResponse.json({ error: "not_enough" }, { status: 400 });
  }

  const updated = await prisma.reward.update({ where: { id }, data: { claimed: true } });
  return NextResponse.json({ reward: updated });
}
