"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AppState, StoredMessage, TopicProgress } from "@/lib/types";
import Markdown from "@/components/Markdown";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";

interface UiMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const DEFAULT_QUICK_REPLIES = ["qr.hint", "qr.simpler", "qr.check", "qr.dont_understand"];

/** Подбирает кнопки-подсказки под последний ответ ментора (ключи словаря). */
function suggestReplies(lastAssistant: string | undefined): string[] {
  const t = (lastAssistant ?? "").toLowerCase();
  const out: string[] = [];
  const push = (s: string) => {
    if (!out.includes(s)) out.push(s);
  };

  const isQuestion = t.includes("?");
  const asksExplain = /(почему|как ты думаешь|что значит|что такое|своими словами|как ты понял|объясни|неге|қалай|не деген|өз сөзіңмен|түсіндір)/.test(t);
  const praised = /(молодец|отлично|верно|правильно|здорово|разобрал|справил|именно|точно|отличн|жарайсың|керемет|дұрыс|өте жақсы|тамаша)/.test(t);
  const gaveHint = /(подсказк|правило|попробуй|например|шаг|давай|вспомни|кеңес|ереже|байқап көр|мысалы|қадам)/.test(t);
  const refused = /(не решаю|не скажу|не дам|сам|самостоятельно|не выдам|не буду|шешпеймін|айтпаймын|өзің)/.test(t);

  if (isQuestion || asksExplain) {
    push("qr.dont_know");
    push("qr.simpler");
  }
  if (gaveHint) {
    push("qr.more_hint");
    push("qr.check");
  }
  if (praised) {
    push("qr.next");
    push("qr.check");
  }
  if (refused && !isQuestion) {
    push("qr.explain_myself");
    push("qr.hint");
  }

  for (const d of DEFAULT_QUICK_REPLIES) {
    if (out.length >= 4) break;
    push(d);
  }
  return out.slice(0, 4);
}

const statusDot: Record<string, string> = {
  mastered: "bg-emerald-500",
  in_progress: "bg-sky-500",
  stuck: "bg-amber-500",
  not_started: "bg-slate-300",
};

export default function ChatPage() {
  const { t, lang } = useLang();
  const [messages, setMessages] = useState<UiMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState<TopicProgress[]>([]);
  const [topicId, setTopicId] = useState<string>("");
  const [forest, setForest] = useState({ xp: 0, level: 1, streak: 0 });
  const [book, setBook] = useState<{ fileName: string | null; chunkCount: number }>({
    fileName: null,
    chunkCount: 0,
  });
  const [bookLoading, setBookLoading] = useState(false);
  const [bookError, setBookError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const bookInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: AppState & { conversation: StoredMessage[] }) => {
        setMessages(
          (d.conversation ?? []).map((m, i) => ({
            id: `${m.ts}-${i}`,
            role: m.role,
            content: m.content,
          })),
        );
        setTopics(d.topics ?? []);
        setForest({ xp: d.forest.xp, level: d.forest.level, streak: d.forest.streak });
        setBook({ fileName: d.book.fileName, chunkCount: d.book.chunkCount });
        const active =
          (d.topics ?? []).find((x) => x.status === "in_progress") ??
          (d.topics ?? []).find((x) => x.status === "not_started") ??
          (d.topics ?? [])[0];
        if (active) setTopicId(active.id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg: UiMsg = { id: crypto.randomUUID(), role: "user", content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          topicId,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: data.reply ?? "…" },
      ]);
      if (data.state) {
        setForest({
          xp: data.state.forest.xp,
          level: data.state.forest.level,
          streak: data.state.forest.streak,
        });
        setTopics(data.state.topics ?? []);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: t("chat.error_server") },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function onBookFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBookLoading(true);
    setBookError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/book", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка загрузки");
      setBook({ fileName: data.fileName, chunkCount: data.chunks });
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setBookLoading(false);
      e.target.value = "";
    }
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.content;
  const quickReplies = suggestReplies(lastAssistant);

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-3xl flex-col px-4 py-4">
      {/* Верх: ментор + лес + книга */}
      <div className="mb-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">{t("chat.mentor")}</p>
            <p className="text-xs text-slate-500">{t("chat.subject_line")}</p>
          </div>
          <Link
            href="/forest"
            className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
            title={t("forest.title")}
          >
            🌲 {t("chat.level_short")} {forest.level} · {forest.xp} XP · 🔥 {forest.streak}
          </Link>
        </div>

        {/* Темы */}
        <div className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <button
              key={topic.id}
              onClick={() => setTopicId(topic.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition ${
                topicId === topic.id
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${statusDot[topic.status]}`} />
              {topicName(lang, topic.id)}
            </button>
          ))}
        </div>

        {/* Книга */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <input
            ref={bookInputRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={onBookFile}
          />
          <button
            onClick={() => bookInputRef.current?.click()}
            disabled={bookLoading}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {bookLoading ? t("chat.uploading") : t("chat.upload_book")}
          </button>
          {book.fileName ? (
            <span className="text-emerald-700">
              {t("chat.book_loaded", { file: book.fileName, chunks: book.chunkCount })}
            </span>
          ) : (
            <span className="text-slate-400">{t("chat.book_none")}</span>
          )}
        </div>
        {bookError && <p className="mt-1 text-xs text-red-600">{bookError}</p>}
      </div>

      {/* Сообщения */}
      <div className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
        {messages.length === 0 && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-800">
              <p className="whitespace-pre-wrap">{t("chat.greeting")}</p>
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"
              }`}
            >
              {m.role === "user" ? (
                <p className="whitespace-pre-wrap">{m.content}</p>
              ) : (
                <Markdown>{m.content}</Markdown>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500">{t("chat.thinking")}</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Быстрые ответы */}
      <div className="mt-3 flex flex-wrap gap-2">
        {quickReplies.map((key) => (
          <button
            key={key}
            onClick={() => send(t(key))}
            disabled={loading}
            className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            {t(key)}
          </button>
        ))}
      </div>

      {/* Ввод */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-2 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("chat.input_placeholder")}
          className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          {t("chat.send")}
        </button>
      </form>
    </div>
  );
}
