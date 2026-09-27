import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const [rewards, forest] = await Promise.all([
    prisma.reward.findMany({ where: { childId: session.childId }, orderBy: { createdAt: "asc" } }),
    prisma.forest.findUnique({ where: { childId: session.childId } }),
  ]);
  return NextResponse.json({ rewards, mastered: forest?.masteredTopics?.length ?? 0 });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "parent" || !session.userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { childId?: string; title?: string; emoji?: string; cost?: number } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const cost = Number(body.cost);
  if (!body.childId || !body.title?.trim() || !cost || cost < 1) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const child = await prisma.child.findFirst({
    where: { id: body.childId, parentId: session.userId },
  });
  if (!child) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const reward = await prisma.reward.create({
    data: { childId: child.id, title: body.title.trim(), emoji: body.emoji || "🎁", cost },
  });
  return NextResponse.json({ reward });
}
