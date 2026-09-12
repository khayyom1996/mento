import { NextResponse } from "next/server";
import { getMentorReply } from "@/lib/mentor";
import { retrieveChunks } from "@/lib/retrieve";
import * as store from "@/lib/store";
import type { ChatMessage, StoredMessage } from "@/lib/types";

export async function POST(req: Request) {
  let body: { messages?: ChatMessage[]; topicId?: string; lang?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const messages = body.messages;
  const topicId = body.topicId;
  const lang = body.lang === "kk" ? "kk" : "ru";

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages[] is required" }, { status: 400 });
  }

  try {
    // RAG: ищем подходящие куски учебника под последний вопрос ученика.
    const book = await store.getBook();
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const bookChunks = book.chunks.length
      ? retrieveChunks(book.chunks, lastUser?.content ?? "")
      : [];

    const { reply, solved } = await getMentorReply(messages, { bookChunks, lang });

    // Сохраняем новое сообщение ученика и ответ ментора в историю.
    const toStore: StoredMessage[] = [];
    const newUser = messages[messages.length - 1];
    if (newUser && newUser.role === "user") {
      toStore.push({ role: "user", content: newUser.content, ts: new Date().toISOString() });
    }
    toStore.push({ role: "assistant", content: reply, ts: new Date().toISOString() });

    await store.recordUserMessage(topicId);
    if (solved) await store.recordSolved(topicId);
    await store.appendMessages(toStore);

    const state = await store.getAppState();
    return NextResponse.json({ reply, solved, state });
  } catch (err) {
    console.error("chat route error:", err);
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
