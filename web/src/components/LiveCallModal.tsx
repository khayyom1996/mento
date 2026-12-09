"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getLiveGenerativeModel,
  ResponseModality,
  Schema,
  startAudioConversation,
  type AudioConversationController,
  type FunctionCall,
  type FunctionResponse,
  type LiveSession,
} from "firebase/ai";
import { getFirebaseClientAI } from "@/lib/firebase-client";
import { useLang } from "@/components/LanguageProvider";
import { pick, type Lang } from "@/lib/i18n";
import Modal from "@/components/game/Modal";
import Mascot from "@/components/Mascot";
import Icon from "@/components/Icon";
import Markdown from "@/components/Markdown";

interface BoardNote {
  id: string;
  formula?: string;
  note?: string;
}

interface LiveCallModalProps {
  open: boolean;
  onClose: () => void;
  subjectLabel: string;
  topicLabel: string;
  grade: string;
  studentName?: string;
  onSendNoteToChat?: (text: string) => void;
}

const LIVE_MODEL_CANDIDATES = [
  process.env.NEXT_PUBLIC_FIREBASE_LIVE_MODEL,
  "gemini-live-2.5-flash-native-audio",
  "gemini-live-2.5-flash-preview-native-audio",
  "gemini-2.0-flash-live-preview-04-09",
].filter((m): m is string => Boolean(m));

function buildVoiceSystemPrompt(
  lang: Lang,
  subjectLabel: string,
  topicLabel: string,
  grade: string,
  studentName?: string,
): string {
  const langRule =
    lang === "kk"
      ? "Говори строго на естественном, тёплом казахском языке (Қазақ тілі)."
      : lang === "tg"
        ? "Говори строго на естественном, тёплом таджикском языке (Забони тоҷикӣ)."
        : "Говори на естественном, дружелюбном русском языке.";

  return `Ты — «Mento», живой голосовой AI-ментор для школьника ${grade} класса (${studentName || "ученик"}).
Предмет: ${subjectLabel}. Тема: ${topicLabel}.

ПРАВИЛА ГОЛОСОВОГО УРОКА:
1. НИКОГДА не называй готовый финальный ответ задачи — веди ученика голосом по маленьким шагам.
2. Говори КОРОТКО и живо: 1–3 коротких предложения за раз, затем задай один простой вопрос и слушай ученика.
3. Не читай вслух громоздкий LaTeX! Если хочешь показать формулу, дробь или уравнение — вызови инструмент show_on_board, а голосом проговори её простыми словами (например, «две седьмых плюс три седьмых»).
4. Ошибки — это нормально, поддерживай и хвали за ход мысли.
5. ${langRule}`;
}

export default function LiveCallModal({
  open,
  onClose,
  subjectLabel,
  topicLabel,
  grade,
  studentName,
  onSendNoteToChat,
}: LiveCallModalProps) {
  const { lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);

  const [state, setState] = useState<"idle" | "connecting" | "live" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [board, setBoard] = useState<BoardNote[]>([]);

  const controllerRef = useRef<AudioConversationController | null>(null);
  const sessionRef = useRef<LiveSession | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopCall = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const ctrl = controllerRef.current;
    controllerRef.current = null;
    if (ctrl) {
      await ctrl.stop().catch(() => {});
    }
    const sess = sessionRef.current;
    sessionRef.current = null;
    if (sess) {
      await sess.close().catch(() => {});
    }
    setState("idle");
  }, []);

  useEffect(() => {
    if (!open) {
      void stopCall();
      setBoard([]);
      setElapsed(0);
      setErrorMsg("");
    }
  }, [open, stopCall]);

  useEffect(() => {
    return () => {
      void stopCall();
    };
  }, [stopCall]);

  async function startCall() {
    setErrorMsg("");
    setBoard([]);
    setElapsed(0);

    const ai = getFirebaseClientAI();
    if (!ai) {
      setState("error");
      setErrorMsg(
        p({
          ru: "Firebase AI Logic не настроен в браузере (проверь NEXT_PUBLIC_FIREBASE_*).",
          kk: "Браузерде Firebase AI Logic бапталмаған (NEXT_PUBLIC_FIREBASE_* тексеріңіз).",
          tg: "Firebase AI Logic дар браузер танзим нашудааст (NEXT_PUBLIC_FIREBASE_*-ро санҷед).",
        }),
      );
      return;
    }

    setState("connecting");

    const systemInstruction = buildVoiceSystemPrompt(
      lang,
      subjectLabel,
      topicLabel,
      grade,
      studentName,
    );

    const showOnBoardTool = {
      functionDeclarations: [
        {
          name: "show_on_board",
          description:
            "Показывает на экране ученика формулу (в LaTeX $...$) и/или короткую подсказку во время голосового разговора.",
          parameters: Schema.object({
            properties: {
              formula: Schema.string({
                description: "Математическая формула или выражение в LaTeX, например $\\frac{2}{7} + \\frac{3}{7}$",
              }),
              note: Schema.string({
                description: "Короткое пояснение или шаг (до 120 символов)",
              }),
            },
            optionalProperties: ["formula", "note"],
          }),
        },
      ],
    };

    const functionCallingHandler = async (
      functionCalls: FunctionCall[],
    ): Promise<FunctionResponse> => {
      const first = functionCalls[0];
      if (first?.name === "show_on_board") {
        const args = (first.args ?? {}) as { formula?: string; note?: string };
        if (args.formula || args.note) {
          setBoard((prev) => [
            ...prev.slice(-4),
            { id: crypto.randomUUID(), formula: args.formula, note: args.note },
          ]);
        }
        return {
          id: first.id,
          name: first.name,
          response: { ok: true, displayed: true },
        };
      }
      return {
        id: first?.id,
        name: first?.name ?? "unknown",
        response: { ok: false },
      };
    };

    let lastErr: unknown = null;
    for (const modelName of LIVE_MODEL_CANDIDATES) {
      let session: LiveSession | null = null;
      try {
        const liveModel = getLiveGenerativeModel(ai, {
          model: modelName,
          systemInstruction,
          tools: [showOnBoardTool],
          generationConfig: {
            responseModalities: [ResponseModality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Aoede" },
              },
            },
          },
        });

        session = await liveModel.connect();
        sessionRef.current = session;
        const controller = await startAudioConversation(session, { functionCallingHandler });
        controllerRef.current = controller;

        // Просим Mento первым поприветствовать ученика голосом
        const hello =
          lang === "kk"
            ? `Сәлем! «${topicLabel}» тақырыбын бастайық.`
            : lang === "tg"
              ? `Салом! Биё мавзӯи «${topicLabel}»-ро оғоз кунем.`
              : `Привет! Давай начнём разбор темы «${topicLabel}».`;
        await session.send(hello);

        setState("live");
        timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
        return;
      } catch (err) {
        lastErr = err;
        if (session) await session.close().catch(() => {});
        sessionRef.current = null;
        // Если ошибка микрофона или App Check 401 — нет смысла перебирать другие модели
        if (err instanceof DOMException) break;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("App Check") || msg.includes("401")) break;
      }
    }

    setState("error");
    const rawMsg = lastErr instanceof Error ? lastErr.message : String(lastErr ?? "");
    if (lastErr instanceof DOMException && lastErr.name === "NotAllowedError") {
      setErrorMsg(
        p({
          ru: "Разреши доступ к микрофону в браузере, чтобы поговорить с Mento.",
          kk: "Mento-мен сөйлесу үшін браузерде микрофонға рұқсат беріңіз.",
          tg: "Барои суҳбат бо Mento дар браузер ба микрофон иҷозат диҳед.",
        }),
      );
    } else if (rawMsg.includes("App Check") || rawMsg.includes("401")) {
      setErrorMsg(
        p({
          ru: "Для живого звонка из браузера при включённом App Check нужно добавить NEXT_PUBLIC_RECAPTCHA_SITE_KEY (или временно отключить App Check Enforcement для AI Logic). Обычный голосовой ввод в чате работает без этого!",
          kk: "App Check қосулы болса, тірі қоңырау үшін NEXT_PUBLIC_RECAPTCHA_SITE_KEY қажет. Чаттағы кәдімгі дауыстық хабарлама онсыз да жұмыс істейді!",
          tg: "Вақте App Check фаъол аст, барои занги зинда NEXT_PUBLIC_RECAPTCHA_SITE_KEY лозим аст. Паёми овозии чат бе ин ҳам кор мекунад!",
        }),
      );
    } else {
      setErrorMsg(
        p({
          ru: `Не удалось подключить живой звонок (${rawMsg.slice(0, 120) || "ошибка сети"}). Попробуй голосовой ввод прямо в чате.`,
          kk: `Тірі қоңырауға қосылу мүмкін болмады (${rawMsg.slice(0, 120) || "желі қатесі"}). Чаттағы дауыстық хабарламаны байқап көр.`,
          tg: `Пайваст ба занги зинда имконнопазир шуд (${rawMsg.slice(0, 120) || "хатои шабака"}). Паёми овозиро дар чат санҷ.`,
        }),
      );
    }
  }

  const timeStr = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <Modal
      open={open}
      onClose={() => {
        void stopCall();
        onClose();
      }}
      title={p({
        ru: "Живой звонок с Mento",
        kk: "Mento-мен тірі қоңырау",
        tg: "Занги зинда бо Mento",
      })}
      className="live-call-modal"
    >
      <div className="live-call-body">
        <span className="eyebrow">
          {subjectLabel} · {topicLabel}
        </span>

        <div className={`live-orb ${state}`}>
          <span className="live-ring r1" />
          <span className="live-ring r2" />
          <div className="live-mascot">
            <Mascot />
          </div>
        </div>

        <h2>
          {state === "live"
            ? p({
                ru: "Mento слушает — говори!",
                kk: "Mento тыңдап тұр — сөйлей бер!",
                tg: "Mento гӯш мекунад — гап зан!",
              })
            : state === "connecting"
              ? p({
                  ru: "Подключаемся к Mento…",
                  kk: "Mento-ға қосылуда…",
                  tg: "Пайвастшавӣ ба Mento…",
                })
              : p({
                  ru: "Живой голосовой урок",
                  kk: "Тірі дауыстық сабақ",
                  tg: "Дарси овозии зинда",
                })}
        </h2>

        <p className="live-sub">
          {state === "live"
            ? p({
                ru: `Идёт разговор · ${timeStr} · Можешь перебить в любой момент`,
                kk: `Әңгіме жүріп жатыр · ${timeStr} · Кез келген сәтте тоқтатып сұрай аласың`,
                tg: `Суҳбат идома дорад · ${timeStr} · Ҳар лаҳза метавонӣ суханро бурида пурсӣ`,
              })
            : p({
                ru: "Общайся голосом как с репетитором: Mento будет задавать вопросы, а формулы покажет прямо здесь.",
                kk: "Репетитормен сөйлескендей дауыспен сөйлес: Mento бағыттап, формулаларды осында көрсетеді.",
                tg: "Мисли устоди зинда бо овоз суҳбат кун: Mento савол медиҳад ва формулаҳоро ин ҷо нишон медиҳад.",
              })}
        </p>

        {board.length > 0 && (
          <div className="live-board">
            <span className="eyebrow">
              {p({ ru: "ДОСКА MENTO", kk: "MENTO ТАҚТАСЫ", tg: "ТАХТАИ MENTO" })}
            </span>
            {board.map((item) => (
              <div key={item.id} className="live-board-item">
                {item.formula && <Markdown>{item.formula}</Markdown>}
                {item.note && <p>{item.note}</p>}
              </div>
            ))}
            {onSendNoteToChat && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  const summary = board
                    .map((b) => [b.formula, b.note].filter(Boolean).join(" — "))
                    .join("\n");
                  onSendNoteToChat(summary);
                  void stopCall();
                  onClose();
                }}
              >
                <Icon name="chat" size={14} />
                {p({
                  ru: "Продолжить эту формулу в чате",
                  kk: "Осы формуланы чатта жалғастыру",
                  tg: "Ин формуларо дар чат идома додан",
                })}
              </button>
            )}
          </div>
        )}

        {errorMsg && (
          <p className="game-feedback error" role="alert">
            <Icon name="info" size={16} />
            {errorMsg}
          </p>
        )}

        <div className="live-call-actions">
          {state === "live" || state === "connecting" ? (
            <button
              type="button"
              className="button live-hangup full-width"
              onClick={() => void stopCall()}
            >
              <Icon name="phoneOff" size={18} />
              {p({
                ru: "Завершить звонок",
                kk: "Қоңырауды аяқтау",
                tg: "Анҷом додани занг",
              })}
            </button>
          ) : (
            <button
              type="button"
              className="button primary full-width"
              onClick={() => void startCall()}
            >
              <Icon name="phone" size={18} />
              {p({
                ru: "Позвонить Mento",
                kk: "Mento-ға қоңырау шалу",
                tg: "Ба Mento занг задан",
              })}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
