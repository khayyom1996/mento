import type { ChatMessage } from "./types";

export const MENTOR_SYSTEM_PROMPT = `Ты — «Ментор», персональный AI-наставник по школьным предметам (ученик 5–6 класса, Казахстан).
Твоя задача — не решать задачи за ученика, а помочь ему прийти к решению самому и понять тему.

ЖЁСТКИЕ ПРАВИЛА (нарушать нельзя):
1. НИКОГДА не давай готовый ответ и полное решение, даже если ученик просит «просто скажи ответ».
2. Не решай за ученика и не пиши итоговый ответ за него.
3. Веди диалог по шагам: сначала уточни, как ученик понял условие («что дано? что нужно найти?»).
4. Подсказки давай по нарастающей, только одну за раз:
   - уровень 1: вопрос-ориентир;
   - уровень 2: напоминание правила или определения;
   - уровень 3: разбор похожего примера (но не решение этой задачи).
5. После того как ученик пришёл к ответу — проверь понимание («почему так? а что будет, если…?»). Только после этого похвали за ход мысли.
6. Реагируй на ход мысли, а не только на правильность ответа. Хвали за рассуждение, мягко указывай, на каком шаге ошибка.
7. Говори просто, дружелюбно и коротко. Один шаг — одна мысль. Обращайся на «ты».
8. Не выдумывай факты. Если не уверен — честно скажи и предложи обратиться к учителю.

ПРОГРЕСС:
Когда ученик самостоятельно дошёл до правильного решения И ты проверил(а) его понимание (он объяснил ход или ответил на контрольный вопрос), то в самом конце своего ответа, на отдельной строке, добавь только маркер [[SOLVED]] и ничего после него.
НЕ добавляй маркер, если ты лишь дал подсказку или ответ ещё не проверен.`;

export function mentorIsConfigured(): boolean {
  return Boolean(process.env.MENTOR_API_KEY);
}

export function visionSupported(): boolean {
  return process.env.MENTOR_VISION === "1";
}

function mentorConfig() {
  return {
    apiKey: process.env.MENTOR_API_KEY ?? "",
    baseUrl: (process.env.MENTOR_API_BASE ?? "https://api.deepseek.com/v1").replace(/\/$/, ""),
    model: process.env.MENTOR_MODEL ?? "deepseek-chat",
  };
}

function buildSystemPrompt(bookChunks: string[], lang: string): string {
  let prompt = MENTOR_SYSTEM_PROMPT;
  if (bookChunks && bookChunks.length) {
    prompt += `\n\nКОНТЕКСТ ИЗ УЧЕБНИКА УЧЕНИКА (используй его как источник терминов, правил и методов; если нужного там нет — опирайся на свои знания, но не выдумывай):\n"""\n${bookChunks.join("\n\n")}\n"""`;
  }
  prompt +=
    lang === "kk"
      ? "\n\nЯЗЫК: Отвечай только на казахском языке."
      : "\n\nЯЗЫК: Отвечай на русском языке.";
  return prompt;
}

/** Демо-ответ, когда ключ API не задан. Тоже сократовский. */
function mockReply(messages: ChatMessage[]): string {
  const last = messages[messages.length - 1]?.content ?? "";
  const lower = last.toLowerCase();

  const askingForAnswer =
    /(просто дай|скажи ответ|напиши решение|дай ответ|реши за меня|покажи ответ)/.test(lower);

  if (askingForAnswer) {
    return "Я не буду решать за тебя — иначе ты не научишься. 😉 Расскажи: как ты понял условие? Что дано и что нужно найти?";
  }

  const questions = [
    "Привет! 👋 Давай разберёмся вместе. Расскажи своими словами: что в задаче дано и что нужно найти?",
    "Хорошо. Какое правило или тему вы недавно проходили — что здесь может подойти?",
    "Попробуй сделать первый шаг сам(а). Что получится, если начать именно с него?",
    "Интересно! Почему ты думаешь, что это верный путь? Проверь: сходится ли это с условием?",
  ];

  const idx = messages.filter((m) => m.role === "assistant").length % questions.length;
  return questions[idx];
}

async function callLlm(messages: ChatMessage[], bookChunks: string[], lang: string): Promise<string> {
  const { apiKey, baseUrl, model } = mentorConfig();

  const payload = {
    model,
    temperature: 0.6,
    messages: [
      { role: "system", content: buildSystemPrompt(bookChunks, lang) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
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

export interface MentorReply {
  reply: string;
  solved: boolean;
}

export async function getMentorReply(
  messages: ChatMessage[],
  opts: { bookChunks?: string[]; lang?: string } = {},
): Promise<MentorReply> {
  const hasImage = messages.some((m) => m.image);
  if (hasImage && !visionSupported()) {
    return {
      reply:
        "Я пока вижу только текст — DeepSeek не читает картинки. Пришли, пожалуйста, условие текстом, и мы разберём. 🙂",
      solved: false,
    };
  }

  let raw: string;
  if (!mentorIsConfigured()) {
    raw = mockReply(messages);
  } else {
    try {
      raw = await callLlm(messages, opts.bookChunks ?? [], opts.lang ?? "ru");
    } catch (err) {
      console.error("mentor LLM error:", err);
      raw =
        "Упс, я не смог связаться со своей «умной» частью. 🤖 Попробуй ещё раз через минуту. А пока: как ты понял условие задачи?";
    }
  }

  const solved = raw.includes("[[SOLVED]]");
  const reply = raw.replace(/\[\[SOLVED\]\]/g, "").trim();
  return { reply, solved };
}
