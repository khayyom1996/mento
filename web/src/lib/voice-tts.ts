import type { Lang } from "./i18n";

let activeAudio: HTMLAudioElement | null = null;
let activeUrl: string | null = null;
let activeAbort: AbortController | null = null;

function speechLocale(lang: Lang): string {
  if (lang === "kk") return "kk-KZ";
  if (lang === "tg") return "tg-TJ";
  return "ru-RU";
}

function cleanFallbackText(text: string): string {
  return text.replace(/\$+/g, "").replace(/[*_`#>]/g, "").trim();
}

export function stopSpeaking() {
  activeAbort?.abort();
  activeAbort = null;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (activeUrl) {
    URL.revokeObjectURL(activeUrl);
    activeUrl = null;
  }
  if (typeof window !== "undefined") {
    window.speechSynthesis?.cancel();
  }
}

/**
 * Озвучивает текст живым нейроголосом Gemini TTS (`/api/mentor/tts`).
 * При ошибке сети мягко переключается на встроенный синтез речи браузера.
 */
export async function speakNeural(
  text: string,
  lang: Lang,
  opts: {
    voice?: string;
    onStart?: () => void;
    onEnd?: () => void;
  } = {},
): Promise<void> {
  stopSpeaking();
  const controller = new AbortController();
  activeAbort = controller;

  try {
    const res = await fetch("/api/mentor/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang, voice: opts.voice ?? "Aoede" }),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
    });

    if (!res.ok) throw new Error("tts_failed");
    const blob = await res.blob();
    if (controller.signal.aborted) return;

    const url = URL.createObjectURL(blob);
    activeUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        if (activeAudio === audio) activeAudio = null;
        if (activeUrl === url) {
          URL.revokeObjectURL(url);
          activeUrl = null;
        }
        opts.onEnd?.();
        resolve();
      };
      audio.onended = finish;
      audio.onerror = finish;
      audio.onpause = finish;
      opts.onStart?.();
      audio.play().catch(finish);
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError" || controller.signal.aborted) {
      opts.onEnd?.();
      return;
    }
    // Fallback на браузерный TTS, если серверный TTS недоступен
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const utt = new SpeechSynthesisUtterance(cleanFallbackText(text));
      utt.lang = speechLocale(lang);
      utt.onend = () => opts.onEnd?.();
      utt.onerror = () => opts.onEnd?.();
      opts.onStart?.();
      window.speechSynthesis.speak(utt);
    } else {
      opts.onEnd?.();
    }
  }
}
