import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "parent" || !session.userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const children = await prisma.child.findMany({
    where: { parentId: session.userId },
    orderBy: { createdAt: "asc" },
    include: {
      forest: true,
      chats: { orderBy: { createdAt: "asc" }, include: { progress: true } },
      rewards: { orderBy: { createdAt: "asc" } },
    },
  });

  return NextResponse.json({ children });
}
