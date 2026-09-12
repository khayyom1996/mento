import { NextResponse } from "next/server";
import { createChild, getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "parent" || !session.userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const children = await prisma.child.findMany({
    where: { parentId: session.userId },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ children });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "parent" || !session.userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { name?: string; grade?: string; pin?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = await createChild(session.userId, body.name ?? "", body.grade ?? "", body.pin ?? "");
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, familyCode: result.data.familyCode });
}
