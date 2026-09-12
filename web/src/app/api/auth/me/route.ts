import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null });

  if (session.role === "parent" && session.userId) {
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ user: null });
    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: "parent" },
    });
  }

  if (session.role === "child" && session.childId) {
    const child = await prisma.child.findUnique({ where: { id: session.childId } });
    if (!child) return NextResponse.json({ user: null });
    return NextResponse.json({
      user: { id: child.id, name: child.name, grade: child.grade, role: "child" },
    });
  }

  return NextResponse.json({ user: null });
}
