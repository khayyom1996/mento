import type { ChatMessage } from "./types";

/**
 * Промпт-контракт ментора.
 * «Никогда не давать готовый ответ» — ядро продукта, поэтому оно здесь, в одном месте.
 */
export const MENTOR_SYSTEM_PROMPT = `Ты — «Ментор», персональный AI-наставник по школьным предметам для ученика 5–6 класса.
Твоя задача — не решать задачи за ученика, а помочь ему прийти к решению самому и понять тему.

ЖЁСТКИЕ ПРАВИЛА (нарушать нельзя):
1. НИКОГДА не давай готовый ответ и полное решение. Даже если ученик просит «просто скажи ответ», «напиши решение», «дай ответ» — вежливо откажись и переведи в наводящий вопрос.
2. Не решай за ученика и не пиши итоговый ответ за него.
3. Веди диалог по шагам: сначала уточни, как ученик понял условие («что дано? что нужно найти?»).
4. Давай подсказки по нарастающей, только одну за раз:
   - уровень 1: вопрос-ориентир («какое правило здесь похоже?»);
   - уровень 2: напоминание правила или определения;
   - уровень 3: разбор похожего примера (но НЕ решение этой задачи).
5. После того как ученик пришёл к ответу — проверь понимание: «почему так? а что будет, если…?». Только после этого похвали за ход мысли.
6. Реагируй на ход мысли ученика, а не только на правильность ответа. Хвали за рассуждение, мягко указывай, на каком шаге ошибка.
7. Говори просто, дружелюбно и коротко. Один шаг — одна мысль. Обращайся на «ты».
8. Если не уверен в факте или не можешь помочь — честно скажи и предложи обратиться к учителю.

Тон: доброжелательный, спокойный, ободряющий, без снисходительности.`;

export function mentorIsConfigured(): boolean {
  return Boolean(process.env.MENTOR_API_KEY);
}

function mentorConfig() {
  return {
    apiKey: process.env.MENTOR_API_KEY ?? "",
    baseUrl: (process.env.MENTOR_API_BASE ?? "https://api.openai.com/v1").replace(/\/$/, ""),
    model: process.env.MENTOR_MODEL ?? "gpt-4o-mini",
  };
}

/** Демо-ответ, когда ключ API не задан. Тоже сократовский: не даёт ответ. */
function mockReply(messages: ChatMessage[]): string {
  const lastMsg = messages[messages.length - 1];
  const last = lastMsg?.content ?? "";
  const lower = last.toLowerCase();

  if (lastMsg?.image) {
    return "Вижу фото задачи 📷. Давай начнём: расскажи своими словами, что на ней дано и что нужно найти?";
  }

  const askingForAnswer =
    /(просто дай|скажи ответ|напиши решение|дай ответ|реши за меня|покажи ответ|ответ,? пожалуйста)/.test(lower);

  if (askingForAnswer) {
    return "Я не буду решать за тебя — иначе ты не научишься. 😉 Давай так: расскажи, как ты понял условие. Что здесь дано и что нужно найти?";
  }

  const questions = [
    "Привет! 👋 Давай разберёмся вместе. Сначала расскажи своими словами: что в задаче дано и что нужно найти?",
    "Хорошо. А какое правило или тему ты недавно проходил(а) — что здесь может подойти?",
    "Попробуй сделать первый шаг сам(а). Что получится, если начать именно с него?",
    "Интересно! Почему ты думаешь, что это верный путь? Проверь себя: сходится ли это с условием?",
  ];

  // Чередуем вопросы по количеству сообщений, чтобы демо выглядело живым.
  const idx = messages.filter((m) => m.role === "assistant").length % questions.length;
  return questions[idx] + "\n\n_⚙️ демо-режим: задай ключ MENTOR_API_KEY в .env.local, чтобы ментор стал «умным»._";
}

/** Вызов LLM через OpenAI-совместимый API (подходит и для OpenAI, и для совместимых провайдеров). */
async function callLlm(messages: ChatMessage[]): Promise<string> {
  const { apiKey, baseUrl, model } = mentorConfig();

  const payload = {
    model,
    temperature: 0.6,
    messages: [
      { role: "system", content: MENTOR_SYSTEM_PROMPT },
      ...messages.map((m) => {
        if (m.image) {
          return {
            role: m.role,
            content: [
              { type: "text", text: m.content || "Разбери, пожалуйста, эту задачу." },
              { type: "image_url", image_url: { url: m.image } },
            ],
          };
        }
        return { role: m.role, content: m.content };
      }),
    ],
  };

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`LLM API ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

export async function getMentorReply(messages: ChatMessage[]): Promise<string> {
  if (!mentorIsConfigured()) {
    return mockReply(messages);
  }
  try {
    return await callLlm(messages);
  } catch (err) {
    // При ошибке API не роняем чат — честно говорим и оставляем демо-ответ.
    console.error("mentor LLM error:", err);
    return (
      "Упс, я не смог связаться со своей «умной» частью. 🤖 Попробуй ещё раз через минуту. " +
      "А пока расскажи: как ты понял условие задачи?"
    );
  }
}
