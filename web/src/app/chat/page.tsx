"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/components/LanguageProvider";
import { useLearning } from "@/components/LearningProvider";
import Modal from "@/components/game/Modal";
import LiveCallModal from "@/components/LiveCallModal";
import Mascot from "@/components/Mascot";
import Icon from "@/components/Icon";
import Markdown from "@/components/Markdown";
import EmojiText from "@/components/EmojiText";
import { CHAT_TEMPLATES, chatDisplayTitle, subjectSymbol } from "@/lib/subjects";
import { pick, topicName, type Lang } from "@/lib/i18n";
import { speakNeural, stopSpeaking } from "@/lib/voice-tts";
import type { TopicProgress } from "@/lib/types";
import type { MentorMeta, MentorMode, MentorPhase } from "@/lib/mentor";

type Chat = {
  id: string;
  subject: string;
  grade: string;
  bookName: string | null;
  progress: TopicProgress[];
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  image?: string;
  isVoice?: boolean;
  meta?: MentorMeta;
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("read failed"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("read failed"));
    reader.readAsDataURL(blob);
  });
}

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

const STARTERS: {
  id: MentorMode;
  icon: string;
  title: Record<Lang, string>;
  desc: Record<Lang, string>;
  prompt: Record<Lang, string>;
}[] = [
  {
    id: "explain",
    icon: "bulb",
    title: {
      ru: "Объясни тему с нуля",
      kk: "Тақырыпты басынан түсіндір",
      tg: "Мавзӯъро аз сифр фаҳмон",
    },
    desc: {
      ru: "Простыми словами и на примере",
      kk: "Қарапайым сөзбен және мысалмен",
      tg: "Бо забони содда ва мисол",
    },
    prompt: {
      ru: "Объясни мне эту тему простыми словами с примером и дай первую лёгкую задачку.",
      kk: "Осы тақырыпты қарапайым сөзбен, мысалмен түсіндіріп, алғашқы жеңіл есеп берші.",
      tg: "Ин мавзӯъро бо забони содда ва мисол фаҳмон ва як масъалаи аввалини осон деҳ.",
    },
  },
  {
    id: "homework",
    icon: "edit",
    title: {
      ru: "Разобрать задачу",
      kk: "Есепті бірге талдау",
      tg: "Таҳлили масъала",
    },
    desc: {
      ru: "Дойдём до ответа по шагам",
      kk: "Жауапқа қадамдап жетеміз",
      tg: "Қадам ба қадам ба ҷавоб мерасем",
    },
    prompt: {
      ru: "Помоги разобраться в задаче. Условие: ",
      kk: "Есепті түсінуге көмектес. Шарты: ",
      tg: "Дар фаҳмидани масъала кӯмак кун. Шарт: ",
    },
  },
  {
    id: "check",
    icon: "check",
    title: {
      ru: "Проверить мой ход",
      kk: "Шешімімді тексеру",
      tg: "Санҷидани ҳалли ман",
    },
    desc: {
      ru: "Найдём ошибку без подсказки ответа",
      kk: "Жауапты айтпай-ақ қатені табамыз",
      tg: "Бе гуфтани ҷавоб хаторо меёбем",
    },
    prompt: {
      ru: "Проверь мой ход решения и помоги понять, всё ли верно: ",
      kk: "Менің шешу жолымды тексеріп, дұрыстығын бірге қарайық: ",
      tg: "Тарзи ҳалли маро санҷ ва кӯмак кун фаҳмам, ки дуруст аст ё не: ",
    },
  },
];

const PHASE_LABELS: Record<MentorPhase, Record<Lang, string>> = {
  diagnose: { ru: "Разбираемся в условии", kk: "Шартты талдау", tg: "Таҳлили шарт" },
  explain: { ru: "Объяснение идеи", kk: "Идеяны түсіндіру", tg: "Фаҳмондани моҳият" },
  practice: { ru: "Практика по шагам", kk: "Қадамдап жаттығу", tg: "Машқи қадам ба қадам" },
  verify: { ru: "Проверка понимания", kk: "Түсінуді тексеру", tg: "Санҷиши фаҳмиш" },
  mastered: { ru: "Тема понята!", kk: "Тақырып меңгерілді!", tg: "Мавзӯъ фаҳмо шуд!" },
};

function speechLocale(lang: Lang): string {
  if (lang === "kk") return "kk-KZ";
  if (lang === "tg") return "tg-TJ";
  return "ru-RU";
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

async function readSseStream(
  res: Response,
  handlers: {
    onDelta: (text: string) => void;
    onDone: (payload: Record<string, unknown>) => void;
    onError: (msg: string) => void;
  },
) {
  if (!res.body) throw new Error("No stream body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });

    const frames = buf.split("\n\n");
    buf = frames.pop() ?? "";

    for (const frame of frames) {
      let event = "message";
      const dataLines: string[] = [];
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
      }
      if (!dataLines.length) continue;
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(dataLines.join("\n"));
      } catch {
        continue;
      }
      if (event === "delta" && typeof parsed.text === "string") handlers.onDelta(parsed.text);
      else if (event === "done") handlers.onDone(parsed);
      else if (event === "error") handlers.onError(String(parsed.error ?? "stream_error"));
    }
  }
}

function ChatWorkspace() {
  const { t, lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  const { user, ready } = useLearning();
  const searchParams = useSearchParams();

  const isChild = ready && user?.role === "child";
  const isDemo = ready && !isChild;

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState<TopicProgress[]>([]);
  const [bookName, setBookName] = useState<string | null>(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [reloadChat, setReloadChat] = useState(0);
  const [bookBusy, setBookBusy] = useState(false);

  const [demoTemplateIdx, setDemoTemplateIdx] = useState(1);
  const demoTemplate = CHAT_TEMPLATES[demoTemplateIdx] ?? CHAT_TEMPLATES[0];
  const [demoTopicId, setDemoTopicId] = useState(demoTemplate.topics[0].id);
  const [demoMasterySteps, setDemoMasterySteps] = useState(0);
  const [demoRemaining, setDemoRemaining] = useState(8);

  const [messages, setMessages] = useState<Message[]>([]);
  const [topicId, setTopicId] = useState("");
  const [mode, setMode] = useState<MentorMode>("explain");
  const [lastMeta, setLastMeta] = useState<MentorMeta | null>(null);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showTools, setShowTools] = useState(false);
  const [recorderAvailable, setRecorderAvailable] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showLiveCall, setShowLiveCall] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [masteredToast, setMasteredToast] = useState(false);

  const composer = useRef<HTMLTextAreaElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const bookInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const drafts = useRef<Record<string, string>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelRecordRef = useRef(false);
  const sendController = useRef<AbortController | null>(null);
  const queryApplied = useRef(false);

  const active = chats.find((c) => c.id === activeId);
  const currentTopicId = isDemo ? demoTopicId : topicId;
  const currentTopicProgress = progress.find((item) => item.topicId === topicId);
  const currentMasterySteps = isDemo
    ? demoMasterySteps
    : Math.min(3, Math.floor((currentTopicProgress?.xp ?? 0) / 10));

  const canWrite = isDemo
    ? demoRemaining > 0 && !sending
    : isChild && !!active && !loadingChat && !detailError && !sending && !bookBusy;

  const errorText = p({
    ru: "Не получилось отправить. Попробуй ещё раз — твой текст сохранён.",
    kk: "Бірдеңе дұрыс болмады. Қайта байқап көр — мәтінің жоғалмайды.",
    tg: "Фиристодан имконнопазир шуд. Дубора кӯшиш кун — матни ту сабт шудааст.",
  });

  useEffect(() => {
    setRecorderAvailable(
      typeof navigator !== "undefined" &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== "undefined",
    );
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      recordStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      sendController.current?.abort();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (queryApplied.current) return;
    const qMode = searchParams.get("mode");
    const qTopic = searchParams.get("topic");
    const qPrompt = searchParams.get("prompt");

    if (qMode === "explain" || qMode === "homework" || qMode === "check") setMode(qMode);
    if (qTopic) {
      const idx = CHAT_TEMPLATES.findIndex((tpl) => tpl.topics.some((tp) => tp.id === qTopic));
      if (idx !== -1) {
        setDemoTemplateIdx(idx);
        setDemoTopicId(qTopic);
      }
    }
    if (qPrompt) setInput(qPrompt);
    queryApplied.current = true;
  }, [searchParams]);

  const loadChats = useCallback(
    async (selectId?: string) => {
      setLoadingList(true);
      try {
        const r = await fetch("/api/chats", { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error();
        const d = await r.json();
        const items: Chat[] = d.chats ?? [];
        setChats(items);
        setActiveId((prev) => {
          const wanted = selectId ?? prev ?? searchParams.get("chat");
          return items.some((c) => c.id === wanted) ? wanted : (items[0]?.id ?? null);
        });
      } catch {
        setError(
          pick(lang, {
            ru: "Не удалось загрузить предметы.",
            kk: "Пәндерді жүктеу мүмкін болмады.",
            tg: "Боркунии фанҳо имконнопазир шуд.",
          }),
        );
      } finally {
        setLoadingList(false);
      }
    },
    [lang, searchParams],
  );

  useEffect(() => {
    if (isChild) void loadChats();
  }, [isChild, loadChats]);

  useEffect(() => {
    if (!isChild || !activeId) return;
    const controller = new AbortController();
    setLoadingChat(true);
    setDetailError(false);
    setMessages([]);
    setProgress([]);
    setBookName(null);
    setLastMeta(null);
    setError("");
    if (drafts.current[activeId] !== undefined) setInput(drafts.current[activeId]);

    fetch(`/api/chats/${activeId}`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setMessages(
          (d.chat.messages ?? []).map((m: Message) => ({
            id: m.id,
            role: m.role,
            content: m.content,
          })),
        );
        const items: TopicProgress[] = d.chat.progress ?? [];
        setProgress(items);
        setBookName(d.chat.bookName ?? null);
        const wanted = searchParams.get("topic");
        setTopicId(
          items.find((item) => item.topicId === wanted)?.topicId ??
            items.find((item) => item.status === "stuck")?.topicId ??
            items.find((item) => item.status === "in_progress")?.topicId ??
            items.find((item) => item.status !== "mastered")?.topicId ??
            items[0]?.topicId ??
            "",
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDetailError(true);
          setError(
            pick(lang, {
              ru: "Не удалось загрузить переписку. Выбери предмет ещё раз.",
              kk: "Переписканы жүктеу мүмкін болмады. Пәнді қайта таңдап көр.",
              tg: "Боркунии суҳбат имконнопазир шуд. Фанро дубора интихоб кун.",
            }),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingChat(false);
      });

    return () => controller.abort();
  }, [isChild, activeId, lang, reloadChat, searchParams]);

  useEffect(() => {
    const el = messageList.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    if (composer.current) {
      composer.current.style.height = "auto";
      composer.current.style.height = `${Math.min(160, Math.max(54, composer.current.scrollHeight))}px`;
    }
  }, [input]);

  function draft(text: string) {
    setInput(text);
    if (activeId) drafts.current[activeId] = text;
  }

  function chooseStarter(id: MentorMode) {
    setMode(id);
    const starter = STARTERS.find((s) => s.id === id)!;
    const text = starter.prompt[lang];
    if (id === "explain" && canWrite) {
      void send(text, id);
    } else {
      draft(text);
      composer.current?.focus();
    }
  }

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPendingImage(dataUrl);
      setError("");
    } catch {
      setError(
        p({
          ru: "Не удалось обработать фото.",
          kk: "Фотоны өңдеу мүмкін болмады.",
          tg: "Коркарди акс имконнопазир шуд.",
        }),
      );
    }
  }

  async function send(overrideText?: string, overrideMode?: MentorMode, audioDataUrl?: string) {
    const text = (overrideText ?? input).trim();
    const img = pendingImage ?? undefined;
    if ((!text && !img && !audioDataUrl) || !canWrite) return;

    const effectiveMode = overrideMode ?? mode;
    const userMsgId = crypto.randomUUID();
    const userMsg: Message = {
      id: userMsgId,
      role: "user",
      content:
        text ||
        (audioDataUrl
          ? p({
              ru: "Голосовое сообщение…",
              kk: "Дауыстық хабарлама…",
              tg: "Паёми овозӣ…",
            })
          : p({
              ru: "Помоги разобраться с задачей на фото.",
              kk: "Суреттегі есепті бірге талдайық.",
              tg: "Биё масъалаи дар акс бударо якҷоя таҳлил кунем.",
            })),
      image: img,
      isVoice: Boolean(audioDataUrl),
    };
    const assistantId = crypto.randomUUID();
    const previous = messages;
    const nextWithUser = [...previous, userMsg];

    setMessages([...nextWithUser, { id: assistantId, role: "assistant", content: "" }]);
    draft("");
    setPendingImage(null);
    setSending(true);
    setError("");

    const controller = new AbortController();
    sendController.current = controller;

    try {
      const endpoint = isDemo ? "/api/mentor/demo" : `/api/chats/${activeId}/messages`;
      const payload = isDemo
        ? {
            messages: nextWithUser.map((m) => ({
              role: m.role,
              content: m.id === userMsgId && audioDataUrl ? "" : m.content,
              ...(m.image ? { image: m.image } : {}),
              ...(m.id === userMsgId && audioDataUrl ? { audio: audioDataUrl } : {}),
            })),
            subject: demoTemplate.subject,
            grade: demoTemplate.grade,
            topicId: demoTopicId,
            mode: effectiveMode,
            lang,
            masterySteps: demoMasterySteps,
          }
        : {
            message: audioDataUrl ? "" : userMsg.content,
            image: img,
            audio: audioDataUrl,
            topicId,
            mode: effectiveMode,
            lang,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]),
      });

      if (res.status === 429) {
        setDemoRemaining(0);
        setMessages(previous);
        draft(text);
        setError(
          p({
            ru: "Демо-лимит (8 сообщений) исчерпан. Войди как ученик, чтобы продолжить!",
            kk: "Демо-режимдегі 8 хабарлама аяқталды. Жалғастыру үшін кір!",
            tg: "Лимити демо (8 паём) ба охир расид. Барои идома додан ворид шав!",
          }),
        );
        return;
      }

      if (!res.ok) throw new Error("request_failed");

      let streamedText = "";
      let streamFailed = false;

      await readSseStream(res, {
        onDelta: (delta) => {
          streamedText += delta;
          setMessages((cur) =>
            cur.map((m) => (m.id === assistantId ? { ...m, content: streamedText } : m)),
          );
        },
        onDone: (data) => {
          const finalReply = typeof data.reply === "string" ? data.reply : streamedText;
          const meta = (data.meta as MentorMeta | undefined) ?? undefined;
          const transcript = typeof data.transcript === "string" ? data.transcript : null;
          setMessages((cur) =>
            cur.map((m) => {
              if (m.id === assistantId) return { ...m, content: finalReply, meta };
              if (m.id === userMsgId && transcript) return { ...m, content: `🎤 ${transcript}` };
              return m;
            }),
          );
          if (meta) setLastMeta(meta);
          if (autoSpeak && finalReply) {
            void speakMessage(assistantId, finalReply);
          }
          if (Array.isArray(data.progress)) setProgress(data.progress as TopicProgress[]);
          if (isDemo) {
            if (typeof data.masterySteps === "number") setDemoMasterySteps(data.masterySteps);
            if (typeof data.remainingTurns === "number") setDemoRemaining(data.remainingTurns);
          } else if (activeId) {
            void loadChats(activeId);
          }
          if (data.masteredNow) {
            setMasteredToast(true);
            setTimeout(() => setMasteredToast(false), 5000);
          }
        },
        onError: () => {
          streamFailed = true;
        },
      });

      if (streamFailed) throw new Error("stream_failed");
    } catch {
      if (!controller.signal.aborted) {
        setMessages(previous);
        draft(text);
        if (img) setPendingImage(img);
        setError(errorText);
      }
    } finally {
      if (!controller.signal.aborted) setSending(false);
    }
  }

  async function createChat(subject: string, grade: string) {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const r = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, grade }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw new Error();
      const d = await r.json();
      await loadChats(d.chat.id);
      setShowNew(false);
    } catch {
      setError(errorText);
    } finally {
      setCreating(false);
    }
  }

  async function uploadBook(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeId || !canWrite) return;
    setBookBusy(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const r = await fetch(`/api/chats/${activeId}/book`, {
        method: "POST",
        body: fd,
        signal: AbortSignal.timeout(60000),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(
          d.error ||
            p({
              ru: "Не удалось загрузить PDF.",
              kk: "PDF жүктелмеді.",
              tg: "Боркунии PDF имконнопазир шуд.",
            }),
        );
        return;
      }
      setBookName(d.fileName);
      await loadChats(activeId);
    } catch {
      setError(
        p({
          ru: "Не удалось загрузить PDF.",
          kk: "PDF жүктелмеді.",
          tg: "Боркунии PDF имконнопазир шуд.",
        }),
      );
    } finally {
      setBookBusy(false);
    }
  }

  function cleanupRecorder() {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    recordStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    recordStreamRef.current = null;
    mediaRecorderRef.current = null;
    setRecording(false);
    setRecordSeconds(0);
  }

  async function toggleVoiceRecord() {
    if (recording) {
      cancelRecordRef.current = false;
      mediaRecorderRef.current?.stop();
      return;
    }
    if (!canWrite || !recorderAvailable) return;
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      cancelRecordRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelRecordRef.current;
        const finalMime = recorder.mimeType || mimeType || "audio/webm";
        const chunks = [...recordChunksRef.current];
        cleanupRecorder();
        if (wasCancelled || chunks.length === 0) return;

        try {
          const blob = new Blob(chunks, { type: finalMime });
          if (blob.size < 400) return;
          const dataUrl = await blobToDataUrl(blob);
          await send("", undefined, dataUrl);
        } catch {
          setError(errorText);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            cancelRecordRef.current = false;
            mediaRecorderRef.current?.stop();
            return 60;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      cleanupRecorder();
      setError(
        p({
          ru: "Разреши доступ к микрофону, чтобы отправить голосовое сообщение.",
          kk: "Дауыстық хабарлама жіберу үшін микрофонға рұқсат беріңіз.",
          tg: "Барои фиристодани паёми овозӣ ба микрофон иҷозат диҳед.",
        }),
      );
    }
  }

  function cancelVoiceRecord() {
    cancelRecordRef.current = true;
    mediaRecorderRef.current?.stop();
  }

  async function speakMessage(id: string, content: string) {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    await speakNeural(content, lang, {
      voice: "Aoede",
      onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
    });
  }

  async function copy(m: Message) {
    try {
      await navigator.clipboard.writeText(m.content);
      setCopied(m.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* ignore */
    }
  }

  const completed = progress.filter((item) => item.status === "mastered").length;
  const visibleChats = chats.filter((c) =>
    chatDisplayTitle(c.subject, c.grade, lang).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="mentor-page page-enter">
      <div className="mentor-heading">
        <div>
          <span className="eyebrow">
            {p({
              ru: "FIREBASE AI · ПЕРСОНАЛЬНЫЙ МЕНТОР 5–9 КЛАССОВ",
              kk: "FIREBASE AI · 5–9 СЫНЫП ЖЕКЕ ТӘЛІМГЕРІ",
              tg: "FIREBASE AI · УСТОДИ ШАХСИИ СИНФҲОИ 5–9",
            })}
          </span>
          <h1>
            {p({
              ru: "Разберёмся в теме вместе.",
              kk: "Тақырыпты бірге түсінеміз.",
              tg: "Мавзӯъро якҷоя мефаҳмем.",
            })}
          </h1>
        </div>
        <Link href="/learn" className="text-link">
          <Icon name="book" size={16} />
          {p({ ru: "Мини-уроки", kk: "Шағын сабақтар", tg: "Дарсҳои кӯтоҳ" })}
          <Icon name="arrow" size={16} />
        </Link>
      </div>

      {isDemo && (
        <div className="game-notice" role="status">
          <Icon name="spark" size={18} />
          <p>
            {p({
              ru: `Демо-режим: попробуй AI-ментора прямо сейчас (осталось ${demoRemaining} сообщ.). Войди как ученик, чтобы сохранять историю, прогресс и загружать PDF-учебник.`,
              kk: `Демо-режим: тіркеусіз сөйлесіп көр (${demoRemaining} хабарлама қалды). Прогресс пен PDF-оқулықты сақтау үшін оқушы ретінде кір.`,
              tg: `Реҷаи демо: AI-устодро ҳозир санҷ (${demoRemaining} паём монд). Барои сабти таърих, пешравӣ ва китоби PDF ҳамчун хонанда ворид шав.`,
            })}
          </p>
          <Link href="/login">
            {p({ ru: "Войти", kk: "Кіру", tg: "Ворид" })}
            <Icon name="arrow" size={15} />
          </Link>
        </div>
      )}

      <div className="mentor-layout">
        <aside className="mentor-library">
          {isDemo ? (
            <>
              <div className="library-title">
                <h2>{p({ ru: "Предмет и класс", kk: "Пән мен сынып", tg: "Фан ва синф" })}</h2>
                <span>5–9</span>
              </div>
              <div className="subject-list">
                {CHAT_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={`${tpl.subject}-${tpl.grade}`}
                    disabled={sending}
                    className={`subject-item ${idx === demoTemplateIdx ? "active" : ""}`}
                    aria-pressed={idx === demoTemplateIdx}
                    onClick={() => {
                      setDemoTemplateIdx(idx);
                      setDemoTopicId(tpl.topics[0].id);
                      setMessages([]);
                      setLastMeta(null);
                      setDemoMasterySteps(0);
                    }}
                  >
                    <span className="subject-monogram">{tpl.symbol}</span>
                    <div>
                      <strong>{chatDisplayTitle(tpl.subject, tpl.grade, lang)}</strong>
                      <small>
                        {tpl.topics.length}{" "}
                        {p({ ru: "тем", kk: "тақырып", tg: "мавзӯъ" })}
                      </small>
                    </div>
                    <Icon name="chevron" size={14} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="library-title">
                <h2>{p({ ru: "Мои предметы", kk: "Менің пәндерім", tg: "Фанҳои ман" })}</h2>
                <span>{chats.length}</span>
              </div>
              <button
                className="new-subject-button"
                disabled={!isChild || sending || bookBusy || recording}
                onClick={() => setShowNew(true)}
              >
                <Icon name="plus" size={18} />
                {p({ ru: "Добавить предмет", kk: "Пән қосу", tg: "Илова кардани фан" })}
              </button>
              <label className="chat-search">
                <Icon name="search" size={15} />
                <input
                  aria-label={p({ ru: "Найти предмет", kk: "Пәнді іздеу", tg: "Ҷустуҷӯи фан" })}
                  placeholder={p({ ru: "Найти предмет", kk: "Пәнді іздеу", tg: "Ҷустуҷӯи фан" })}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <div className="subject-list">
                {visibleChats.map((c) => {
                  const done = c.progress.filter((item) => item.status === "mastered").length;
                  const stuck = c.progress.some((item) => item.status === "stuck");
                  return (
                    <button
                      key={c.id}
                      disabled={sending || bookBusy || recording}
                      className={`subject-item ${c.id === activeId ? "active" : ""}`}
                      aria-pressed={c.id === activeId}
                      onClick={() => {
                        if (detailError && c.id === activeId) setReloadChat((v) => v + 1);
                        else setActiveId(c.id);
                      }}
                    >
                      <span className="subject-monogram">{subjectSymbol(c.subject)}</span>
                      <div>
                        <strong>{chatDisplayTitle(c.subject, c.grade, lang)}</strong>
                        <small>
                          {p({ ru: "Понято", kk: "Меңгерілді", tg: "Фаҳмида шуд" })}: {done}/
                          {c.progress.length}
                          {stuck &&
                            ` · ${p({ ru: "трудность", kk: "қиындық", tg: "душворӣ" })}`}
                          {c.bookName && <Icon name="file" size={11} />}
                        </small>
                      </div>
                      <Icon name="chevron" size={14} />
                    </button>
                  );
                })}
                {loadingList && !chats.length ? (
                  <p className="library-empty">
                    {p({ ru: "Загружаем предметы…", kk: "Пәндер жүктелуде…", tg: "Боркунии фанҳо…" })}
                  </p>
                ) : (
                  !visibleChats.length && (
                    <p className="library-empty">
                      {search
                        ? p({ ru: "Ничего не нашлось", kk: "Ештеңе табылмады", tg: "Чизе ёфт нашуд" })
                        : p({
                            ru: "Добавь первый предмет — у каждого своя история и учебник.",
                            kk: "Бірінші пәніңді қос — әр пәннің өз тақырыптары мен оқулығы болады.",
                            tg: "Фанни аввалро илова кун — ҳар фан таърих ва китоби худро дорад.",
                          })}
                    </p>
                  )
                )}
              </div>
            </>
          )}
        </aside>

        <section
          className="mentor-conversation"
          aria-label={p({
            ru: "Переписка с наставником",
            kk: "Тәлімгермен чат",
            tg: "Суҳбат бо AI-устод",
          })}
        >
          <header className="conversation-header">
            <div className="mentor-avatar">
              <Mascot />
            </div>
            <div>
              <h2>
                Mento <span>AI</span>
              </h2>
              <p>
                <i />
                {lastMeta
                  ? PHASE_LABELS[lastMeta.phase][lang]
                  : p({
                      ru: "Объясняет, направляет и проверяет понимание",
                      kk: "Түсіндіреді, бағыттайды, түсінуді тексереді",
                      tg: "Мефаҳмонад, роҳнамоӣ мекунад ва фаҳмишро месанҷад",
                    })}
              </p>
            </div>
            {lastMeta?.stuck && (
              <span className="phase-pill stuck">
                {p({
                  ru: "Разбираем шаг подробнее",
                  kk: "Қадамдап талдаймыз",
                  tg: "Қадамро муфассал мефаҳмем",
                })}
              </span>
            )}
            <div className="header-voice-controls">
              <button
                type="button"
                className={`voice-toggle-btn ${autoSpeak ? "active" : ""}`}
                aria-pressed={autoSpeak}
                title={p({
                  ru: autoSpeak ? "Автоозвучка включена" : "Включить автоозвучку ответов",
                  kk: autoSpeak ? "Автодауыстау қосулы" : "Жауаптарды автодауыстау",
                  tg: autoSpeak ? "Хондани худкор фаъол аст" : "Фаъол кардани хондани худкор",
                })}
                onClick={() => {
                  if (autoSpeak) {
                    stopSpeaking();
                    setSpeakingId(null);
                  }
                  setAutoSpeak((v) => !v);
                }}
              >
                <Icon name={autoSpeak ? "volume" : "volumeOff"} size={16} />
              </button>
              <button
                type="button"
                className="live-call-trigger"
                onClick={() => setShowLiveCall(true)}
              >
                <Icon name="phone" size={16} />
                <span>
                  {p({
                    ru: "Живой звонок",
                    kk: "Тірі қоңырау",
                    tg: "Занги зинда",
                  })}
                </span>
              </button>
              <button
                className={`conversation-tools ${showTools ? "active" : ""}`}
                aria-label={p({
                  ru: "Открыть панель темы",
                  kk: "Сабақтың құралдары",
                  tg: "Кушодани панели мавзӯъ",
                })}
                aria-expanded={showTools}
                onClick={() => setShowTools(!showTools)}
              >
                <Icon name="book" size={19} />
              </button>
            </div>
          </header>

          {(isDemo || active) && (
            <div className="conversation-topic-bar">
              <span>
                {isDemo
                  ? chatDisplayTitle(demoTemplate.subject, demoTemplate.grade, lang)
                  : chatDisplayTitle(active!.subject, active!.grade, lang)}
              </span>
              <Icon name="chevron" size={12} />
              <select
                aria-label={p({ ru: "Тема занятия", kk: "Тақырыпты таңдау", tg: "Мавзӯи дарс" })}
                value={currentTopicId}
                disabled={sending}
                onChange={(e) => {
                  if (isDemo) {
                    setDemoTopicId(e.target.value);
                    setDemoMasterySteps(0);
                  } else {
                    setTopicId(e.target.value);
                  }
                }}
              >
                {isDemo
                  ? demoTemplate.topics.map((tp) => (
                      <option value={tp.id} key={tp.id}>
                        {topicName(lang, tp.id)}
                      </option>
                    ))
                  : progress.map((item) => (
                      <option value={item.topicId} key={item.topicId}>
                        {topicName(lang, item.topicId)}
                      </option>
                    ))}
              </select>
              <div className="mode-pills" role="group" aria-label={p({ ru: "Режим", kk: "Режим", tg: "Реҷа" })}>
                {STARTERS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={mode === s.id ? "active" : ""}
                    onClick={() => setMode(s.id)}
                  >
                    {s.title[lang]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            ref={messageList}
            className="conversation-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-busy={loadingChat || sending}
          >
            {loadingChat ? (
              <div className="conversation-loading">
                <span className="loading-dot" />
                {p({
                  ru: "Загружаем переписку…",
                  kk: "Әңгімені жалғастырамыз…",
                  tg: "Боркунии суҳбат…",
                })}
              </div>
            ) : messages.length === 0 ? (
              <div className="mentor-welcome">
                <div className="welcome-orbit">
                  <Mascot />
                  <span>
                    <Icon name="bulb" size={22} />
                  </span>
                  <span>
                    <Icon name="book" size={20} />
                  </span>
                </div>
                <span className="eyebrow">
                  {p({
                    ru: "ОШИБАТЬСЯ МОЖНО. СПРАШИВАТЬ — ТОЖЕ.",
                    kk: "ҚАТЕЛЕСУГЕ БОЛАДЫ. СҰРАУҒА ДА.",
                    tg: "ХАТО КАРДАН МУМКИН АСТ. ПУРСИДАН ҲАМ.",
                  })}
                </span>
                <h2>
                  {currentTopicId
                    ? p({
                        ru: `Как разберём тему «${topicName(lang, currentTopicId)}»?`,
                        kk: `«${topicName(lang, currentTopicId)}» тақырыбын қалай талдаймыз?`,
                        tg: `Мавзӯи «${topicName(lang, currentTopicId)}»-ро чӣ тавр меомӯзем?`,
                      })
                    : p({
                        ru: "Что хочется понять сегодня?",
                        kk: "Бүгін нені түсінгің келеді?",
                        tg: "Имрӯз чиро фаҳмидан мехоҳӣ?",
                      })}
                </h2>
                <p>
                  {p({
                    ru: "Готовый ответ не спишем — зато разложим тему на понятные шаги, пока не станет действительно ясно.",
                    kk: "Дайын жауап бермеймін — есесіне тақырыпты өзің түсініп кететіндей қарапайым қадамдарға бөлеміз.",
                    tg: "Ҷавоби тайёр намедиҳам — аммо мавзӯъро ба қадамҳои фаҳмо тақсим мекунем, то худат фаҳмӣ.",
                  })}
                </p>
                <div className="conversation-starters">
                  {STARTERS.map((s) => (
                    <button
                      key={s.id}
                      disabled={loadingChat || (!isDemo && !active)}
                      onClick={() => {
                        if (!isDemo && !active) {
                          setShowNew(true);
                          setMode(s.id);
                        } else {
                          chooseStarter(s.id);
                        }
                      }}
                      className={mode === s.id ? "selected" : ""}
                    >
                      <Icon name={s.icon} size={22} />
                      <strong>{s.title[lang]}</strong>
                      <span>{s.desc[lang]}</span>
                    </button>
                  ))}
                </div>
                {!isDemo && !active && isChild && (
                  <button className="button primary" onClick={() => setShowNew(true)}>
                    {p({
                      ru: "Выбрать первый предмет",
                      kk: "Бірінші пәнді таңдау",
                      tg: "Интихоби фанни аввал",
                    })}
                    <Icon name="arrow" size={17} />
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="conversation-date">
                  <span />
                  {currentTopicId ? topicName(lang, currentTopicId) : "Mento"}
                  <span />
                </div>
                {messages.map((m) => (
                  <article key={m.id} className={`conversation-message ${m.role}`}>
                    <span className="message-avatar">
                      {m.role === "assistant" ? (
                        <Mascot />
                      ) : (
                        <span className="student-initial">
                          {(user?.name ?? p({ ru: "У", kk: "О", tg: "Х" })).slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <div className="message-content">
                      <span className="message-author">
                        {m.role === "assistant"
                          ? "Mento"
                          : user?.name || p({ ru: "Ты", kk: "Сен", tg: "Ту" })}
                      </span>
                      <div className="message-bubble">
                        {m.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.image} alt="Фото задачи" className="message-photo" />
                        )}
                        {m.role === "assistant" ? (
                          m.content ? (
                            <Markdown>{m.content}</Markdown>
                          ) : (
                            <span className="streaming-placeholder">
                              {p({
                                ru: "Подбирает шаг…",
                                kk: "Ойлануда…",
                                tg: "Қадам интихоб мекунад…",
                              })}
                            </span>
                          )
                        ) : (
                          <p>
                            <EmojiText>{m.content}</EmojiText>
                          </p>
                        )}
                      </div>
                      {m.role === "assistant" && m.content && (
                        <div className="message-actions">
                          <button
                            aria-label={p({
                              ru: speakingId === m.id ? "Остановить озвучку" : "Прочитать вслух",
                              kk: speakingId === m.id ? "Тоқтату" : "Дауыстап оқу",
                              tg: speakingId === m.id ? "Боздоштан" : "Бо овоз хондан",
                            })}
                            onClick={() => void speakMessage(m.id, m.content)}
                          >
                            <Icon name={speakingId === m.id ? "stop" : "volume"} size={14} />
                            {speakingId === m.id
                              ? p({ ru: "Стоп", kk: "Тоқта", tg: "Ист" })
                              : p({ ru: "Послушать", kk: "Тыңдау", tg: "Гӯш кардан" })}
                          </button>
                          <button
                            aria-label={p({
                              ru: "Скопировать ответ",
                              kk: "Жауапты көшіру",
                              tg: "Нусхабардорӣ",
                            })}
                            onClick={() => void copy(m)}
                          >
                            <Icon name={copied === m.id ? "check" : "copy"} size={14} />
                            {copied === m.id
                              ? p({ ru: "Скопировано", kk: "Көшірілді", tg: "Нусха шуд" })
                              : p({ ru: "Копировать", kk: "Көшіру", tg: "Нусха" })}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>

          <div className="conversation-bottom">
            {messages.length > 0 && (
              <div className="reply-chips">
                {[
                  { key: "qr.hint", icon: "bulb" },
                  { key: "qr.simpler", icon: "spark" },
                  { key: "qr.check", icon: "check" },
                  { key: "qr.next", icon: "arrow" },
                ].map((q) => (
                  <button key={q.key} disabled={!canWrite} onClick={() => void send(t(q.key))}>
                    <Icon name={q.icon} size={13} />
                    {t(q.key)}
                  </button>
                ))}
              </div>
            )}

            {error && !showNew && (
              <p className="composer-error" role="alert">
                <Icon name="info" size={15} />
                {error}
              </p>
            )}

            {pendingImage && (
              <div className="composer-photo-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pendingImage} alt="Прикреплённое фото" />
                <span>
                  {p({
                    ru: "Фото задачи прикреплено",
                    kk: "Есеп фотосы тіркелді",
                    tg: "Акси масъала замима шуд",
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label={p({ ru: "Убрать фото", kk: "Фотоны өшіру", tg: "Нест кардани акс" })}
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
            )}

            {recording && (
              <div className="voice-recording-bar" role="status">
                <span className="rec-dot" />
                <strong>
                  {p({
                    ru: "Идёт запись голоса…",
                    kk: "Дауыс жазылуда…",
                    tg: "Сабти овоз идома дорад…",
                  })}{" "}
                  0:{String(recordSeconds).padStart(2, "0")}
                </strong>
                <div className="voice-recording-actions">
                  <button
                    type="button"
                    className="rec-cancel"
                    onClick={cancelVoiceRecord}
                    aria-label={p({ ru: "Отменить запись", kk: "Болдырмау", tg: "Бекор кардан" })}
                  >
                    <Icon name="close" size={15} />
                  </button>
                  <button
                    type="button"
                    className="rec-send"
                    onClick={() => void toggleVoiceRecord()}
                  >
                    <Icon name="send" size={14} />
                    {p({ ru: "Отправить", kk: "Жіберу", tg: "Фиристодан" })}
                  </button>
                </div>
              </div>
            )}

            <form
              className={`mentor-composer ${sending ? "is-sending" : ""}`}
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <textarea
                ref={composer}
                aria-label={p({
                  ru: "Сообщение для Mento",
                  kk: "Mento-ға хабарлама",
                  tg: "Паём барои Mento",
                })}
                placeholder={
                  isDemo && demoRemaining === 0
                    ? p({
                        ru: "Демо-лимит исчерпан — войди, чтобы продолжить",
                        kk: "Демо-лимит аяқталды — жалғастыру үшін кір",
                        tg: "Лимити демо тамом шуд — барои идома ворид шав",
                      })
                    : !isDemo && !active
                      ? p({
                          ru: "Сначала выбери предмет",
                          kk: "Алдымен пәнді таңда",
                          tg: "Аввал фанро интихоб кун",
                        })
                      : p({
                          ru: "Напиши условие задачи, свой вопрос или прикрепи фото…",
                          kk: "Тапсырманы жаз, сұрақ қой немесе фото тірке…",
                          tg: "Шарти масъаларо навис, савол деҳ ё акс фирист…",
                        })
                }
                value={input}
                maxLength={8000}
                disabled={!canWrite}
                onChange={(e) => draft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <div className="composer-actions">
                <input type="file" hidden ref={photoInput} accept="image/*" onChange={pickPhoto} />
                <button
                  type="button"
                  aria-label={p({
                    ru: "Прикрепить фото задачи",
                    kk: "Есептің фотосын қосу",
                    tg: "Илова кардани акси масъала",
                  })}
                  title={p({
                    ru: "Прикрепить фото задачи",
                    kk: "Есептің фотосын қосу",
                    tg: "Илова кардани акси масъала",
                  })}
                  disabled={!canWrite}
                  onClick={() => photoInput.current?.click()}
                >
                  <Icon name="camera" size={18} />
                </button>
                {!isDemo && (
                  <>
                    <input
                      type="file"
                      hidden
                      ref={bookInput}
                      accept="application/pdf,.pdf"
                      onChange={uploadBook}
                    />
                    <button
                      type="button"
                      aria-label={p({
                        ru: "Прикрепить PDF-учебник",
                        kk: "PDF оқулық жүктеу",
                        tg: "Бор кардани китоби PDF",
                      })}
                      title={p({
                        ru: "Прикрепить PDF-учебник",
                        kk: "PDF оқулық жүктеу",
                        tg: "Бор кардани китоби PDF",
                      })}
                      disabled={!canWrite}
                      onClick={() => bookInput.current?.click()}
                    >
                      <Icon name="upload" size={18} />
                    </button>
                  </>
                )}
                {recorderAvailable && (
                  <button
                    type="button"
                    className={recording ? "mic-active" : ""}
                    disabled={!canWrite && !recording}
                    aria-pressed={recording}
                    aria-label={p({
                      ru: recording ? "Остановить и отправить голос" : "Записать голосовое сообщение (Gemini Audio)",
                      kk: recording ? "Тоқтатып жіберу" : "Дауыстық хабарлама жазу (Gemini Audio)",
                      tg: recording ? "Боздоштан ва фиристодан" : "Сабти паёми овозӣ (Gemini Audio)",
                    })}
                    title={p({
                      ru: "Голосовое сообщение (РУС · ҚАЗ · ТОҶ)",
                      kk: "Дауыстық хабарлама (РУС · ҚАЗ · ТОҶ)",
                      tg: "Паёми овозӣ (РУС · ҚАЗ · ТОҶ)",
                    })}
                    onClick={() => void toggleVoiceRecord()}
                  >
                    <Icon name={recording ? "stop" : "mic"} size={18} />
                  </button>
                )}
                <span className="composer-attachment">
                  {bookBusy ? (
                    p({ ru: "Загружаем PDF…", kk: "Жүктелуде…", tg: "Боркунии PDF…" })
                  ) : bookName ? (
                    <>
                      <Icon name="file" size={13} />
                      {bookName}
                    </>
                  ) : (
                    ""
                  )}
                </span>
                <button
                  className="send-message"
                  type="submit"
                  disabled={!canWrite || (!input.trim() && !pendingImage)}
                  aria-label={p({ ru: "Отправить", kk: "Жіберу", tg: "Фиристодан" })}
                >
                  <Icon name={sending ? "clock" : "send"} size={18} />
                </button>
              </div>
            </form>
            <div className="composer-footnote">
              <span>
                {p({
                  ru: "Помогаю понять тему, а не просто списать ответ.",
                  kk: "Дайын жауап емес, түсінуге көмектесемін.",
                  tg: "Барои фаҳмидани мавзӯъ кӯмак мекунам, на барои рӯйнавис.",
                })}
              </span>
              <span>Enter ↵ · Shift + Enter</span>
            </div>
          </div>
        </section>

        <aside className={`mentor-guide ${showTools ? "tools-open" : ""}`}>
          <div className="guide-heading">
            <span className="eyebrow">
              {p({ ru: "ПРОГРЕСС ПО ТЕМЕ", kk: "ТҮСІНУ ПРОГРЕСІ", tg: "ПЕШРАВӢ ДАР МАВЗӮЪ" })}
            </span>
            <button
              className="guide-close"
              onClick={() => setShowTools(false)}
              aria-label={p({ ru: "Закрыть панель", kk: "Жабу", tg: "Пӯшидан" })}
            >
              <Icon name="close" size={17} />
            </button>
          </div>

          <section className="guide-progress">
            <div className="section-heading">
              <h2>
                {currentTopicId
                  ? topicName(lang, currentTopicId)
                  : p({ ru: "Тема", kk: "Тақырып", tg: "Мавзӯъ" })}
              </h2>
              <Icon name="target" size={18} />
            </div>
            <strong>
              {currentMasterySteps}
              <span> / 3</span>
            </strong>
            <p>
              {currentMasterySteps >= 3
                ? p({
                    ru: "Тема подтверждена с пониманием!",
                    kk: "Тақырып түсінікті болды!",
                    tg: "Мавзӯъ бо фаҳмиш тасдиқ шуд!",
                  })
                : p({
                    ru: "подтверждённых шагов до освоения темы",
                    kk: "тақырыпты бекітуге арналған түсінген қадам",
                    tg: "қадамҳои тасдиқшуда то аз худ кардани мавзӯъ",
                  })}
            </p>
            <div className="mastery-steps" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className={i < currentMasterySteps ? "done" : ""} />
              ))}
            </div>
            {lastMeta?.weakSpot && (
              <div className="weak-spot-box">
                <Icon name="info" size={15} />
                <div>
                  <small>
                    {p({
                      ru: "На что обратить внимание:",
                      kk: "Назар аударайық:",
                      tg: "Ба чӣ диққат диҳем:",
                    })}
                  </small>
                  <strong>{lastMeta.weakSpot}</strong>
                </div>
              </div>
            )}
          </section>

          {!isDemo && (
            <section className="guide-progress">
              <div className="section-heading">
                <h2>{p({ ru: "Темы предмета", kk: "Пән тақырыптары", tg: "Мавзӯъҳои фан" })}</h2>
                <span className="count-label">
                  {completed}/{progress.length}
                </span>
              </div>
              <div className="guide-topics">
                {progress.map((item) => (
                  <button
                    key={item.topicId}
                    disabled={!canWrite}
                    className={`${item.topicId === topicId ? "active" : ""} ${item.status === "mastered" ? "done" : ""} ${item.status === "stuck" ? "stuck" : ""}`}
                    onClick={() => setTopicId(item.topicId)}
                  >
                    <span>
                      <Icon
                        name={
                          item.status === "mastered"
                            ? "check"
                            : item.status === "stuck"
                              ? "info"
                              : item.topicId === topicId
                                ? "play"
                                : "book"
                        }
                        size={12}
                      />
                    </span>
                    {topicName(lang, item.topicId)}
                  </button>
                ))}
              </div>
              {!progress.length && (
                <p className="guide-empty">
                  {p({
                    ru: "Темы появятся здесь, когда выберешь предмет.",
                    kk: "Пәнді таңдағанда тақырыптар осында пайда болады.",
                    tg: "Вақте ки фанро интихоб кунӣ, мавзӯъҳо ин ҷо пайдо мешаванд.",
                  })}
                </p>
              )}
            </section>
          )}

          {!isDemo && (
            <section className="guide-book">
              <span className="guide-book-icon">
                <Icon name="book" size={26} />
              </span>
              <h2>{p({ ru: "По твоему учебнику", kk: "Өз оқулығыңмен", tg: "Аз рӯи китоби ту" })}</h2>
              <p>
                {bookName ??
                  p({
                    ru: "Загрузи PDF — Mento будет опираться на определения и методы твоего учебника.",
                    kk: "PDF жүкте — Mento түсіндірмеде оқулығыңа сүйенеді.",
                    tg: "Китоби PDF-ро бор кун — Mento ба таърифу усулҳои китоби ту такя мекунад.",
                  })}
              </p>
              <button
                disabled={!canWrite}
                className="button secondary full-width"
                onClick={() => bookInput.current?.click()}
              >
                <Icon name="upload" size={15} />
                {bookBusy
                  ? p({ ru: "Загружаем…", kk: "Жүктелуде…", tg: "Боркунӣ…" })
                  : bookName
                    ? p({ ru: "Заменить PDF", kk: "Ауыстыру", tg: "Иваз кардани PDF" })
                    : p({ ru: "Добавить учебник", kk: "Оқулық қосу", tg: "Илова кардани китоб" })}
              </button>
            </section>
          )}

          <div className="guide-reminder">
            <Icon name="heart" size={17} />
            <p>
              {p({
                ru: "«Я не понял» — не слабость. Это начало настоящего понимания.",
                kk: "«Түсінбедім» деу — әлсіздік емес. Бұл — нағыз үйренудің бастамасы.",
                tg: "«Нафаҳмидам» гуфтан заифӣ нест. Ин оғози фаҳмиши ҳақиқист.",
              })}
            </p>
          </div>
        </aside>
      </div>

      <Modal
        open={showNew}
        onClose={() => {
          if (!creating) setShowNew(false);
        }}
        title={t("chat.new_title")}
      >
        <div className="dialog-symbol">
          <Icon name="book" size={27} />
        </div>
        <h2>
          {p({
            ru: "Какой предмет добавим?",
            kk: "Қай пәннен бастаймыз?",
            tg: "Кадом фанро илова кунем?",
          })}
        </h2>
        <p>
          {p({
            ru: "Выбери предмет и класс (5–9 классы). У каждого будут свои темы и учебник.",
            kk: "Пән мен сыныпты таңда (5–9 сынып). Әрқайсысында жеке тақырыптар мен прогресс болады.",
            tg: "Фан ва синфро интихоб кун (синфҳои 5–9). Ҳар кадом мавзӯъ ва китоби худро дорад.",
          })}
        </p>
        <div className="subject-options">
          {CHAT_TEMPLATES.map((template) => (
            <button
              disabled={creating}
              key={`${template.subject}-${template.grade}`}
              onClick={() => void createChat(template.subject, template.grade)}
            >
              <span className="subject-monogram">{template.symbol}</span>
              <div>
                <strong>{chatDisplayTitle(template.subject, template.grade, lang)}</strong>
                <small>{template.topics.map((tp) => topicName(lang, tp.id)).join(" · ")}</small>
              </div>
              <Icon name="arrow" size={17} />
            </button>
          ))}
        </div>
        {error && (
          <p className="game-feedback error" role="alert">
            {error}
          </p>
        )}
      </Modal>

      <LiveCallModal
        open={showLiveCall}
        onClose={() => setShowLiveCall(false)}
        isDemo={isDemo}
        chatId={activeId}
        subject={isDemo ? demoTemplate.subject : active?.subject ?? "math"}
        subjectLabel={
          isDemo
            ? chatDisplayTitle(demoTemplate.subject, demoTemplate.grade, lang)
            : active
              ? chatDisplayTitle(active.subject, active.grade, lang)
              : "Mento"
        }
        topicId={currentTopicId || "fractions"}
        topicLabel={currentTopicId ? topicName(lang, currentTopicId) : "Mento"}
        grade={isDemo ? demoTemplate.grade : active?.grade ?? user?.grade ?? "6"}
        onSyncMessage={(userText, assistantText) => {
          setMessages((cur) => [
            ...cur,
            { id: crypto.randomUUID(), role: "user", content: `🎤 ${userText}`, isVoice: true },
            { id: crypto.randomUUID(), role: "assistant", content: assistantText },
          ]);
          if (!isDemo && activeId) void loadChats(activeId);
        }}
      />

      {masteredToast && (
        <div className="learning-celebration" role="status">
          <span>
            <Icon name="check" size={24} />
          </span>
          <div>
            <strong>
              {p({
                ru: "Тема освоена с пониманием!",
                kk: "Тақырып меңгерілді!",
                tg: "Мавзӯъ бо фаҳмиш аз худ шуд!",
              })}
            </strong>
            <p>{currentTopicId ? topicName(lang, currentTopicId) : ""} · 3 / 3</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="standard-page" role="status">
          Mento…
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
