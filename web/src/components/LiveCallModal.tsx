"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { pick } from "@/lib/i18n";
import { speakNeural, stopSpeaking } from "@/lib/voice-tts";
import Modal from "@/components/game/Modal";
import Mascot from "@/components/Mascot";
import Icon from "@/components/Icon";
import Markdown from "@/components/Markdown";

interface LiveCallModalProps {
  open: boolean;
  onClose: () => void;
  isDemo: boolean;
  chatId: string | null;
  subject: string;
  subjectLabel: string;
  topicId: string;
  topicLabel: string;
  grade: string;
  onSyncMessage?: (userText: string, assistantText: string) => void;
}

type CallState = "idle" | "listening" | "thinking" | "speaking" | "error";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return list.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () =>
      typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("read failed"));
    reader.onerror = () => reject(reader.error ?? new Error("read failed"));
    reader.readAsDataURL(blob);
  });
}

export default function LiveCallModal({
  open,
  onClose,
  isDemo,
  chatId,
  subject,
  subjectLabel,
  topicId,
  topicLabel,
  grade,
  onSyncMessage,
}: LiveCallModalProps) {
  const { lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);

  const [state, setState] = useState<CallState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [lastUserText, setLastUserText] = useState("");
  const [mentorText, setMentorText] = useState("");
  const [mutedSpeech, setMutedSpeech] = useState(false);

  const activeRef = useRef(false);
  const historyRef = useRef<Turn[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mutedRef = useRef(false);

  useEffect(() => {
    mutedRef.current = mutedSpeech;
    if (mutedSpeech) stopSpeaking();
  }, [mutedSpeech]);

  const stopMicTurn = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setLevel(0);
    if (recorderRef.current && recorderRef.current.state === "recording") {
      try {
        recorderRef.current.stop();
      } catch {
        /* ignore */
      }
    }
  }, []);

  const endCall = useCallback(() => {
    activeRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.onstop = null;
      try {
        recorderRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    stopSpeaking();
    setLevel(0);
    setState("idle");
  }, []);

  useEffect(() => {
    if (!open) {
      endCall();
      historyRef.current = [];
      setElapsed(0);
      setErrorMsg("");
      setLastUserText("");
      setMentorText("");
    }
  }, [open, endCall]);

  useEffect(() => () => endCall(), [endCall]);

  const speakReply = useCallback(
    (text: string, onDone: () => void) => {
      if (mutedRef.current || !text.trim()) {
        onDone();
        return;
      }
      setState("speaking");
      void speakNeural(text, lang, {
        voice: "Aoede",
        onStart: () => {
          if (activeRef.current) setState("speaking");
        },
        onEnd: () => {
          onDone();
        },
      });
    },
    [lang],
  );

  const sendVoiceTurn = useCallback(
    async (audioDataUrl: string, startListeningFn: () => void) => {
      if (!activeRef.current) return;
      setState("thinking");
      setErrorMsg("");

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const useSavedChat = !isDemo && Boolean(chatId);
        const endpoint = useSavedChat ? `/api/chats/${chatId}/messages` : "/api/mentor/demo";

        const nextHistory: Turn[] = [
          ...historyRef.current.slice(-12),
          { role: "user", content: "" },
        ];

        const payload = useSavedChat
          ? {
              message: "",
              audio: audioDataUrl,
              topicId,
              mode: "explain",
              lang,
            }
          : {
              messages: nextHistory.map((m, i) =>
                i === nextHistory.length - 1
                  ? { role: "user", content: "", audio: audioDataUrl }
                  : m,
              ),
              subject,
              grade,
              topicId,
              mode: "explain",
              lang,
            };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]),
        });

        if (res.status === 429) {
          setErrorMsg(
            p({
              ru: "Демо-лимит (8 реплик) исчерпан. Войди как ученик, чтобы говорить без ограничений!",
              kk: "Демо-лимит (8 хабарлама) аяқталды. Шектеусіз сөйлесу үшін кір!",
              tg: "Лимити демо (8 паём) ба охир расид. Барои суҳбати бемаҳдуд ворид шав!",
            }),
          );
          endCall();
          return;
        }

        if (!res.ok || !res.body) throw new Error("request_failed");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let replyText = "";
        let transcriptText = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const frames = buf.split("\n\n");
          buf = frames.pop() ?? "";
          for (const frame of frames) {
            let ev = "message";
            const dataLines: string[] = [];
            for (const line of frame.split("\n")) {
              if (line.startsWith("event:")) ev = line.slice(6).trim();
              else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
            }
            if (!dataLines.length) continue;
            try {
              const parsed = JSON.parse(dataLines.join("\n")) as {
                text?: string;
                reply?: string;
                transcript?: string | null;
              };
              if (ev === "delta" && parsed.text) {
                replyText += parsed.text;
                setMentorText(replyText);
              } else if (ev === "done") {
                if (typeof parsed.reply === "string") {
                  replyText = parsed.reply;
                  setMentorText(replyText);
                }
                if (typeof parsed.transcript === "string" && parsed.transcript.trim()) {
                  transcriptText = parsed.transcript.trim();
                  setLastUserText(transcriptText);
                }
              }
            } catch {
              /* ignore malformed frame */
            }
          }
        }

        if (!activeRef.current) return;

        const savedUser =
          transcriptText ||
          p({ ru: "Голосовой вопрос", kk: "Дауыстық сұрақ", tg: "Саволи овозӣ" });
        historyRef.current = [
          ...historyRef.current.slice(-12),
          { role: "user", content: savedUser },
          { role: "assistant", content: replyText },
        ];
        onSyncMessage?.(savedUser, replyText);

        speakReply(replyText, () => {
          if (activeRef.current) startListeningFn();
        });
      } catch (err) {
        if (!activeRef.current || (err as Error)?.name === "AbortError") return;
        setErrorMsg(
          p({
            ru: "Не удалось получить ответ. Скажи ещё раз!",
            kk: "Жауап алу мүмкін болмады. Қайта айтып көр!",
            tg: "Гирифтани ҷавоб нашуд. Дубора бигӯ!",
          }),
        );
        startListeningFn();
      }
    },
    [chatId, endCall, grade, isDemo, lang, onSyncMessage, p, speakReply, subject, topicId],
  );

  const startListening = useCallback(() => {
    const stream = streamRef.current;
    const ctx = audioCtxRef.current;
    if (!activeRef.current || !stream || !ctx) return;

    setState("listening");
    chunksRef.current = [];

    const mime = pickAudioMimeType();
    const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };

    recorder.onstop = async () => {
      if (!activeRef.current) return;
      const chunks = [...chunksRef.current];
      chunksRef.current = [];
      if (!chunks.length) {
        startListening();
        return;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || mime || "audio/webm" });
      if (blob.size < 600) {
        startListening();
        return;
      }
      try {
        const dataUrl = await blobToDataUrl(blob);
        void sendVoiceTurn(dataUrl, startListening);
      } catch {
        startListening();
      }
    };

    recorder.start();

    // Детектор голоса и паузы (VAD): ждём пока ученик заговорит, затем через 1.5 сек тишины отправляем
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    let hasSpoken = false;
    let silenceStart = 0;
    const startedAt = Date.now();

    const loop = () => {
      if (!activeRef.current || recorder.state !== "recording") {
        source.disconnect();
        return;
      }
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      setLevel(Math.min(1, rms * 6));

      const now = Date.now();
      if (rms > 0.032) {
        hasSpoken = true;
        silenceStart = 0;
      } else if (hasSpoken) {
        if (!silenceStart) silenceStart = now;
        else if (now - silenceStart > 1500) {
          source.disconnect();
          stopMicTurn();
          return;
        }
      }

      if (now - startedAt > 25000) {
        source.disconnect();
        stopMicTurn();
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [sendVoiceTurn, stopMicTurn]);

  async function startCall() {
    setErrorMsg("");
    setLastUserText("");
    setElapsed(0);
    historyRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") await ctx.resume();
      audioCtxRef.current = ctx;

      activeRef.current = true;
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);

      const greeting = p({
        ru: `Привет! Я Mento. Говори свой вопрос по теме «${topicLabel}» — разберём вместе!`,
        kk: `Сәлем! Мен Mento-мын. «${topicLabel}» тақырыбы бойынша сұрағыңды айт — бірге талдаймыз!`,
        tg: `Салом! Ман Mento ҳастам. Саволатро оид ба мавзӯи «${topicLabel}» бигӯ — якҷоя мефаҳмем!`,
      });
      setMentorText(greeting);
      speakReply(greeting, () => {
        if (activeRef.current) startListening();
      });
    } catch (err) {
      endCall();
      setState("error");
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setErrorMsg(
          p({
            ru: "Разреши доступ к микрофону в браузере, чтобы поговорить с Mento.",
            kk: "Mento-мен сөйлесу үшін браузерде микрофонға рұқсат беріңіз.",
            tg: "Барои суҳбат бо Mento дар браузер ба микрофон иҷозат диҳед.",
          }),
        );
      } else {
        setErrorMsg(
          p({
            ru: "Микрофон недоступен в этом браузере.",
            kk: "Бұл браузерде микрофон қолжетімсіз.",
            tg: "Микрофон дар ин браузер дастрас нест.",
          }),
        );
      }
    }
  }

  function interruptAndListen() {
    stopSpeaking();
    if (activeRef.current) startListening();
  }

  const timeStr = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const isRunning = state === "listening" || state === "thinking" || state === "speaking";

  return (
    <Modal
      open={open}
      onClose={() => {
        endCall();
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

        <div
          className={`live-orb ${state === "listening" ? "live" : state === "thinking" ? "connecting" : state === "speaking" ? "speaking" : ""}`}
        >
          <span
            className="live-ring r1"
            style={
              state === "listening"
                ? { transform: `scale(${0.85 + level * 0.45})`, opacity: 0.35 + level * 0.55 }
                : undefined
            }
          />
          <span className="live-ring r2" />
          <div className="live-mascot">
            <Mascot />
          </div>
        </div>

        <h2>
          {state === "listening"
            ? p({
                ru: "Mento слушает — говори!",
                kk: "Mento тыңдап тұр — сөйлей бер!",
                tg: "Mento гӯш мекунад — гап зан!",
              })
            : state === "thinking"
              ? p({
                  ru: "Mento думает…",
                  kk: "Mento ойлануда…",
                  tg: "Mento фикр мекунад…",
                })
              : state === "speaking"
                ? p({
                    ru: "Mento отвечает…",
                    kk: "Mento жауап беруде…",
                    tg: "Mento ҷавоб медиҳад…",
                  })
                : p({
                    ru: "Живой голосовой урок",
                    kk: "Тірі дауыстық сабақ",
                    tg: "Дарси овозии зинда",
                  })}
        </h2>

        <p className="live-sub">
          {isRunning
            ? p({
                ru: `Разговор · ${timeStr} · Закончи фразу и сделай паузу — Mento ответит сам`,
                kk: `Әңгіме · ${timeStr} · Сөзіңді аяқтап, сәл кідірсең — Mento өзі жауап береді`,
                tg: `Суҳбат · ${timeStr} · Суханатро тамом карда каме таваққуф кун — Mento худаш ҷавоб медиҳад`,
              })
            : p({
                ru: "Общайся голосом на русском, казахском или таджикском — Mento слушает, объясняет и показывает формулы на экране.",
                kk: "Орыс, қазақ немесе тәжік тілінде сөйлес — Mento тыңдап, түсіндіріп, формулаларды экранда көрсетеді.",
                tg: "Бо забони русӣ, қазоқӣ ё тоҷикӣ суҳбат кун — Mento гӯш мекунад, мефаҳмонад ва формулаҳоро нишон медиҳад.",
              })}
        </p>

        {(lastUserText || mentorText) && (
          <div className="live-board">
            {lastUserText && (
              <div className="live-user-echo">
                <Icon name="mic" size={13} />
                <span>{lastUserText}</span>
              </div>
            )}
            {mentorText && (
              <div className="live-board-item">
                <Markdown>{mentorText}</Markdown>
              </div>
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
          {isRunning ? (
            <div className="live-call-btn-row">
              {state === "listening" && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => stopMicTurn()}
                >
                  <Icon name="send" size={16} />
                  {p({ ru: "Ответь сейчас", kk: "Қазір жауап бер", tg: "Ҳозир ҷавоб деҳ" })}
                </button>
              )}
              {state === "speaking" && (
                <button
                  type="button"
                  className="button primary"
                  onClick={interruptAndListen}
                >
                  <Icon name="mic" size={16} />
                  {p({ ru: "Перебить и сказать", kk: "Тоқтатып айту", tg: "Буридан ва гуфтан" })}
                </button>
              )}
              <button
                type="button"
                className="button secondary"
                onClick={() => setMutedSpeech((v) => !v)}
                aria-label={p({ ru: "Звук", kk: "Дыбыс", tg: "Овоз" })}
              >
                <Icon name={mutedSpeech ? "volumeOff" : "volume"} size={17} />
              </button>
              <button
                type="button"
                className="button live-hangup"
                onClick={endCall}
              >
                <Icon name="phoneOff" size={17} />
                {p({ ru: "Завершить", kk: "Аяқтау", tg: "Анҷом" })}
              </button>
            </div>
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
