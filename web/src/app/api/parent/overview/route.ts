import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "parent" || !session.userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const children = await repo.getParentChildrenWithOverview(session.userId);
  return NextResponse.json({ children });
}
