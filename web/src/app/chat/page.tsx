"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Markdown from "@/components/Markdown";
import KidTabs from "@/components/KidTabs";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";
import { CHAT_TEMPLATES, chatDisplayTitle } from "@/lib/subjects";
import { levelForXp } from "@/lib/progress";
import type { TopicProgress } from "@/lib/types";

interface ChatItem {
  id: string;
  subject: string;
  grade: string;
  bookName: string | null;
  progress: TopicProgress[];
}

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const DEFAULT_QUICK_REPLIES = ["qr.hint", "qr.simpler", "qr.check", "qr.dont_understand"];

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
  const router = useRouter();
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [progress, setProgress] = useState<TopicProgress[]>([]);
  const [forest, setForest] = useState({ xp: 0, level: 1, streak: 0 });
  const [book, setBook] = useState<{ fileName: string | null }>({ fileName: null });
  const [topicId, setTopicId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [bookLoading, setBookLoading] = useState(false);
  const [bookError, setBookError] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const bookInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCanSpeak(
      Boolean(
        typeof window !== "undefined" &&
          ((window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ||
            (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition),
      ),
    );
  }, []);

  async function loadChats(selectId?: string) {
    const res = await fetch("/api/chats");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setChats(data.chats ?? []);
    const target = selectId ?? data.chats?.[0]?.id ?? null;
    if (target) setActiveId(target);
  }

  async function loadChat(id: string) {
    const res = await fetch(`/api/chats/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setMessages(
      (data.chat.messages ?? []).map((m: { id: string; role: string; content: string }) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    );
    setProgress(data.chat.progress ?? []);
    setBook({ fileName: data.chat.bookName ?? null });
    setForest({
      xp: data.forest.xp,
      level: levelForXp(data.forest.xp),
      streak: data.forest.streak,
    });
    const p = data.chat.progress ?? [];
    const active =
      p.find((x: TopicProgress) => x.status === "in_progress") ??
      p.find((x: TopicProgress) => x.status === "not_started") ??
      p[0];
    if (active) setTopicId(active.topicId);
  }

  useEffect(() => {
    loadChats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeId) loadChat(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || loading || !activeId) return;

    const userMsg: Msg = { id: crypto.randomUUID(), role: "user", content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`/api/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          topicId,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: data.reply },
      ]);
      if (data.progress) setProgress(data.progress);
      if (data.forest) setForest({ ...data.forest, level: levelForXp(data.forest.xp) });
      if (data.solved) {
        setCelebrate(true);
        setTimeout(() => setCelebrate(false), 2500);
      }
      loadChats(activeId);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: t("chat.error_server") },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function startSpeech() {
    const SR = window as unknown as {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    };
    const Ctor = SR.SpeechRecognition || SR.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang === "kk" ? "kk-KZ" : "ru-RU";
    rec.interimResults = false;
    rec.onresult = (e: { results?: { [i: number]: { [i: number]: { transcript: string } } } }) => {
      const text = e.results?.[0]?.[0]?.transcript ?? "";
      if (text) setInput((prev) => (prev ? prev + " " + text : text));
    };
    rec.onend = () => setMicOn(false);
    rec.onerror = () => setMicOn(false);
    setMicOn(true);
    rec.start();
  }

  async function createChat(subject: string, grade: string) {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, grade }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setShowNew(false);
    await loadChats(data.chat.id);
  }

  async function onBookFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    setBookLoading(true);
    setBookError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch(`/api/chats/${activeId}/book`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "err");
      setBook({ fileName: data.fileName });
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "err");
    } finally {
      setBookLoading(false);
      e.target.value = "";
    }
  }

  const activeChat = chats.find((c) => c.id === activeId);
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.content;
  const quickReplies = suggestReplies(lastAssistant);

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-6xl flex-col px-3 py-3">
      <KidTabs />

      <div className="flex flex-1 gap-3 overflow-hidden">
        {/* Список чатов */}
        <aside className="flex w-60 shrink-0 flex-col rounded-xl border border-slate-200 bg-white sm:w-72">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-3">
            <p className="text-sm font-semibold">{t("chat.chats")}</p>
            <button
              onClick={() => setShowNew(true)}
              className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {t("chat.new")}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {chats.map((c) => {
              const done = c.progress.filter((p) => p.status === "mastered").length;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`mb-1 w-full rounded-xl px-3 py-2 text-left transition ${
                    activeId === c.id ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-slate-50"
                  }`}
                >
                  <p className="truncate text-sm font-semibold">{chatDisplayTitle(c.subject, c.grade, lang)}</p>
                  <p className="text-xs text-slate-500">
                    {t("chat.topics_done", { n: done, m: c.progress.length })}
                    {c.bookName ? " · 📚" : ""}
                  </p>
                </button>
              );
            })}
            {chats.length === 0 && (
              <p className="px-3 py-8 text-center text-xs text-slate-400">{t("chat.empty")}</p>
            )}
          </div>
        </aside>

        {/* Переписка */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
          {!activeChat ? (
            <div className="flex flex-1 items-center justify-center px-6 text-center text-slate-400">
              {t("chat.empty")}
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{chatDisplayTitle(activeChat.subject, activeChat.grade, lang)}</p>
                  <Link
                    href="/forest"
                    className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    🌲 {t("chat.level_short")} {forest.level} · {forest.xp} XP · 🔥 {forest.streak}
                  </Link>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {progress.map((p) => (
                    <button
                      key={p.topicId}
                      onClick={() => setTopicId(p.topicId)}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                        topicId === p.topicId
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${statusDot[p.status]}`} />
                      {topicName(lang, p.topicId)}
                    </button>
                  ))}
                </div>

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
                    <span className="text-emerald-700">✓ {book.fileName}</span>
                  ) : (
                    <span className="text-slate-400">{t("chat.book_none")}</span>
                  )}
                </div>
                {bookError && <p className="mt-1 text-xs text-red-600">{bookError}</p>}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-800">
                      <p className="whitespace-pre-wrap">{t("chat.greeting")}</p>
                    </div>
                  </div>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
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
                    <div className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500">
                      {t("chat.thinking")}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="flex flex-wrap gap-2 px-4 pb-2">
                {quickReplies.map((key) => (
                  <button
                    key={key}
                    onClick={() => send(t(key))}
                    disabled={loading}
                    className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {t(key)}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex items-center gap-2 px-4 pb-4"
              >
                {canSpeak && (
                  <button
                    type="button"
                    onClick={startSpeech}
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-lg ${
                      micOn ? "border-red-300 bg-red-50" : "border-slate-300 bg-white hover:bg-slate-50"
                    }`}
                    title={t("chat.mic")}
                  >
                    🎤
                  </button>
                )}
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t("chat.input_placeholder")}
                  className="h-12 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="h-12 shrink-0 rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  {t("chat.send")}
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold">{t("chat.new_title")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("chat.pick")}</p>
            <div className="mt-4 space-y-2">
              {CHAT_TEMPLATES.map((tmpl) => (
                <button
                  key={`${tmpl.subject}-${tmpl.grade}`}
                  onClick={() => createChat(tmpl.subject, tmpl.grade)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-indigo-300 hover:bg-indigo-50"
                >
                  <p className="font-semibold">{chatDisplayTitle(tmpl.subject, tmpl.grade, lang)}</p>
                  <p className="text-xs text-slate-500">
                    {tmpl.topics.map((tp) => topicName(lang, tp.id)).join(" · ")}
                  </p>
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowNew(false)}
              className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("chat.cancel")}
            </button>
          </div>
        </div>
      )}

      {celebrate && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="rounded-2xl bg-white p-8 text-center shadow-xl">
            <p className="text-5xl">🎉</p>
            <p className="mt-3 text-xl font-bold">{t("celeb.title")}</p>
            <p className="mt-1 text-slate-500">{t("celeb.text")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
