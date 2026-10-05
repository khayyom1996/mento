import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";
import { getMentorReply } from "@/lib/mentor";
import { chunkText } from "@/lib/pdf";
import { retrieveChunks } from "@/lib/retrieve";
import type { ChatMessage } from "@/lib/types";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const chat = await repo.getChat(id);
  if (!chat || chat.childId !== session.childId) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: { messages?: ChatMessage[]; topicId?: string; lang?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages[] is required" }, { status: 400 });
  }
  const topicId = body.topicId;
  const lang = body.lang === "kk" ? "kk" : "ru";

  // RAG: контекст из прикреплённой книги
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const bookChunks = chat.bookText
    ? retrieveChunks(chunkText(chat.bookText), lastUser?.content ?? "")
    : [];

  const { reply, solved } = await getMentorReply(messages, { bookChunks, lang });

  const newUser = messages[messages.length - 1];
  if (newUser && newUser.role === "user") await repo.addMessage(id, "user", newUser.content);
  await repo.addMessage(id, "assistant", reply);

  await repo.recordUserMessage(session.childId, id, topicId);

  let solvedResult: { combo: number; xpGain: number; coinsGain: number } | null = null;
  if (solved) {
    solvedResult = await repo.recordSolved(session.childId, id, topicId);
  } else {
    await repo.resetCombo(session.childId);
  }

  const questCompleted = await repo.completeQuestIfNeeded(session.childId);

  const [forest, detail] = await Promise.all([
    repo.getForest(session.childId),
    repo.getChatDetail(id),
  ]);

  return NextResponse.json({
    reply,
    solved,
    forest,
    progress: detail?.progress ?? [],
    combo: forest.combo,
    questCompleted,
    reward: solvedResult ? { xp: solvedResult.xpGain, coins: solvedResult.coinsGain } : null,
  });
}
