"use client";

import { useEffect, useRef, useState } from "react";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  image?: string;
}

const initialMessages: Msg[] = [
  {
    id: "greeting",
    role: "assistant",
    content:
      "Привет! 👋 Я твой ментор. Пришли задачу (фото или текстом), и мы разберём её вместе. Только уговор: ответ я тебе не скажу — но помогу дойти до него самому.",
  },
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if ((!text && !image) || loading) return;

    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      content: text || "Вот фото задачи.",
      image: image ?? undefined,
    };

    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setImage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({
            role: m.role,
            content: m.content,
            image: m.image,
          })),
        }),
      });
      const data = await res.json();
      const reply: Msg = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply ?? "Хм, я запутался. Попробуй ещё раз.",
      };
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Не получилось связаться с сервером. Попробуй ещё раз.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-3xl flex-col px-4 py-4">
      <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="font-semibold">Ментор</p>
          <p className="text-xs text-slate-500">Математика · 6 класс · тема: Проценты</p>
        </div>
        <div className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
          🔥 6 дней
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-800"
              }`}
            >
              {m.image && (
                <img src={m.image} alt="задача" className="mb-2 max-h-48 rounded-lg" />
              )}
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500">
              Ментор думает…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {image && (
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <img src={image} alt="превью" className="h-12 w-12 rounded object-cover" />
          <span className="text-sm text-slate-600">Фото прикреплено</span>
          <button
            onClick={() => setImage(null)}
            className="ml-auto text-sm text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickImage} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg hover:bg-slate-50"
          title="Прикрепить фото задачи"
        >
          📷
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Напиши задачу или свой ход мысли…"
          className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
        />
        <button
          type="submit"
          disabled={loading || (!input.trim() && !image)}
          className="h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          Отправить
        </button>
      </form>
    </div>
  );
}
