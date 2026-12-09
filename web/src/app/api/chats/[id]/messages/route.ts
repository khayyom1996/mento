import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";
import { streamMentorReply, type MentorMode } from "@/lib/mentor";
import { chunkText } from "@/lib/pdf";
import { buildRetrievalQuery, retrieveChunks } from "@/lib/retrieve";
import { subjectName, topicName, type Lang } from "@/lib/i18n";
import type { ChatMessage } from "@/lib/types";

function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const chat = await repo.getChat(id);
  if (!chat || chat.childId !== session.childId) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  let body: {
    message?: string;
    messages?: ChatMessage[];
    image?: string;
    audio?: string;
    topicId?: string;
    mode?: MentorMode;
    lang?: string;
  } = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  // Принимаем новое сообщение (или последнее user-сообщение из legacy-массива),
  // но всю прошлую историю берём ТОЛЬКО из БД (защита от подмены и переполнения контекста).
  const userText = (
    body.message ??
    [...(body.messages ?? [])].reverse().find((m) => m.role === "user")?.content ??
    ""
  )
    .trim()
    .slice(0, 8000);
  const image =
    typeof body.image === "string" && body.image.startsWith("data:image/") && body.image.length < 3_500_000
      ? body.image
      : undefined;
  const audio =
    typeof body.audio === "string" && body.audio.startsWith("data:audio/") && body.audio.length < 5_000_000
      ? body.audio
      : undefined;

  if (!userText && !image && !audio) {
    return Response.json({ error: "message, image, or audio is required" }, { status: 400 });
  }

  const topicId = typeof body.topicId === "string" && body.topicId ? body.topicId : undefined;
  const mode: MentorMode =
    body.mode === "explain" || body.mode === "check" || body.mode === "homework"
      ? body.mode
      : "homework";
  const lang: Lang = body.lang === "kk" ? "kk" : body.lang === "tg" ? "tg" : "ru";

  const [child, recentRows, topicProgress] = await Promise.all([
    repo.getChild(session.childId),
    repo.getRecentMessages(id, 20),
    repo.getTopicProgress(id, topicId),
  ]);

  const effectiveContent =
    userText ||
    (audio
      ? lang === "kk"
        ? "Менің дауыстық хабарламамды тыңдап, жауап бер."
        : lang === "tg"
          ? "Паёми овозии маро гӯш кун ва ҷавоб деҳ."
          : "Послушай моё голосовое сообщение и ответь по шагам."
      : lang === "kk"
        ? "Суреттегі есепті бірге талдайық."
        : lang === "tg"
          ? "Биё масъалаи дар акс бударо якҷоя таҳлил кунем."
          : "Помоги разобраться с задачей на фото.");

  const llmMessages: ChatMessage[] = [
    ...recentRows.map((m) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
      content: m.content,
    })),
    {
      role: "user",
      content: effectiveContent,
      ...(image ? { image } : {}),
      ...(audio ? { audio } : {}),
    },
  ];

  const resolvedTopicName = topicId ? topicName(lang, topicId) : subjectName(lang, chat.subject);
  const resolvedSubjectName = subjectName(lang, chat.subject);

  // RAG по учебнику: тема + последние 3 сообщения ученика (с поддержкой казахского алфавита)
  const recentUserTexts = llmMessages.filter((m) => m.role === "user").map((m) => m.content);
  const bookChunks = chat.bookText
    ? retrieveChunks(chunkText(chat.bookText), buildRetrievalQuery(resolvedTopicName, recentUserTexts))
    : [];

  const childId = session.childId;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sseEvent(event, data)));
      };

      try {
        const { reply, meta } = await streamMentorReply(
          llmMessages,
          {
            subjectName: resolvedSubjectName,
            grade: chat.grade,
            topicName: resolvedTopicName,
            mode,
            studentName: child?.name,
            attempts: topicProgress?.attempts ?? 0,
            hintsUsed: topicProgress?.hints ?? 0,
            masterySteps: Math.floor((topicProgress?.xp ?? 0) / 10),
            status: topicProgress?.status ?? "not_started",
            bookChunks,
            lang,
          },
          (chunk) => send("delta", { text: chunk }),
        );

        const storedUserContent = audio
          ? meta.transcript
            ? `🎤 ${meta.transcript}`
            : "[Голосовое сообщение]"
          : image
            ? `${effectiveContent}\n\n[Прикреплено фото задачи]`
            : effectiveContent;

        await repo.addMessage(id, "user", storedUserContent);
        await repo.addMessage(id, "assistant", reply);
        const outcome = await repo.applyMentorOutcome(childId, id, topicId, meta);
        const detail = await repo.getChatDetail(id);

        send("done", {
          reply,
          meta,
          transcript: meta.transcript ?? null,
          progress: detail?.progress ?? [],
          masteredNow: outcome.masteredNow,
          masterySteps: outcome.masterySteps,
        });
      } catch (err) {
        console.error("chat stream error:", err);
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
