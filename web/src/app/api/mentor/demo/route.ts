import { streamMentorReply, type MentorMode } from "@/lib/mentor";
import { subjectName, topicName, type Lang } from "@/lib/i18n";
import type { ChatMessage } from "@/lib/types";

const MAX_DEMO_USER_TURNS = 8;

function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Гостевой демо-эндпоинт AI-ментора: позволяет школьнику или родителю
 * сразу поговорить с наставником без регистрации (до 8 сообщений в диалоге).
 */
export async function POST(req: Request) {
  let body: {
    messages?: ChatMessage[];
    subject?: string;
    grade?: string;
    topicId?: string;
    mode?: MentorMode;
    lang?: string;
    masterySteps?: number;
  } = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const messages: ChatMessage[] = rawMessages
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        (typeof m.content === "string" || m.image || m.audio),
    )
    .slice(-16)
    .map((m) => ({
      role: m.role,
      content: (m.content ?? "").slice(0, 4000),
      ...(typeof m.image === "string" && m.image.startsWith("data:image/") && m.image.length < 3_500_000
        ? { image: m.image }
        : {}),
      ...(typeof m.audio === "string" && m.audio.startsWith("data:audio/") && m.audio.length < 5_000_000
        ? { audio: m.audio }
        : {}),
    }));

  const userTurns = messages.filter((m) => m.role === "user").length;
  if (userTurns === 0) {
    return Response.json({ error: "messages[] is required" }, { status: 400 });
  }
  if (userTurns > MAX_DEMO_USER_TURNS) {
    return Response.json({ error: "demo_limit_reached", limit: MAX_DEMO_USER_TURNS }, { status: 429 });
  }

  const lang: Lang = body.lang === "kk" ? "kk" : body.lang === "tg" ? "tg" : "ru";
  const subject = typeof body.subject === "string" && body.subject ? body.subject : "math";
  const grade = typeof body.grade === "string" && body.grade ? body.grade : "6";
  const topicId = typeof body.topicId === "string" && body.topicId ? body.topicId : "fractions";
  const mode: MentorMode =
    body.mode === "explain" || body.mode === "check" || body.mode === "homework"
      ? body.mode
      : "explain";
  const masterySteps = Math.max(0, Math.min(3, Math.floor(Number(body.masterySteps) || 0)));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sseEvent(event, data)));
      };

      try {
        const { reply, meta } = await streamMentorReply(
          messages,
          {
            subjectName: subjectName(lang, subject),
            grade,
            topicName: topicName(lang, topicId),
            mode,
            attempts: userTurns,
            masterySteps,
            lang,
          },
          (chunk) => send("delta", { text: chunk }),
        );

        const nextSteps = meta.understood ? Math.min(3, masterySteps + 1) : masterySteps;
        send("done", {
          reply,
          meta,
          transcript: meta.transcript ?? null,
          masterySteps: nextSteps,
          masteredNow: nextSteps >= 3 && masterySteps < 3,
          remainingTurns: Math.max(0, MAX_DEMO_USER_TURNS - userTurns),
        });
      } catch (err) {
        console.error("demo mentor error:", err);
        send("error", { error: "stream_failed" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
