import { NextResponse } from "next/server";
import { getAppState, getConversation } from "@/lib/store";

export async function GET() {
  const [state, conversation] = await Promise.all([getAppState(), getConversation()]);
  return NextResponse.json({ ...state, conversation });
}
