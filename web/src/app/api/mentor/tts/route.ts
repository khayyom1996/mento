import { firebaseAdminConfigured, getAdminApp } from "@/lib/firebase-admin";
import type { Lang } from "@/lib/i18n";

const TTS_MODEL = process.env.FIREBASE_TTS_MODEL || "gemini-2.5-flash-tts";
const ALLOWED_VOICES = new Set(["Aoede", "Puck", "Kore", "Charon", "Leda", "Zephyr"]);

// Небольшой in-memory кэш, чтобы повторное прослушивание того же ответа было мгновенным
const audioCache = new Map<string, Uint8Array>();
const MAX_CACHE = 24;

function cleanTextForSpeech(markdown: string): string {
  return markdown
    .replace(/\$\$([\s\S]*?)\$\$/g, " $1 ")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1/$2")
    .replace(/\\cdot|\\times/g, " × ")
    .replace(/\\div/g, " ÷ ")
    .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
    .replace(/\$+/g, "")
    .replace(/[*_`#>~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

/** Оборачивает сырой 24kHz 16-bit mono PCM в стандартный 44-байтный WAV, который играют все браузеры. */
function pcmToWav(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Uint8Array {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  return new Uint8Array(Buffer.concat([header, pcm]));
}

function buildTtsPrompt(text: string, lang: Lang): string {
  if (lang === "kk") {
    return `Төмендегі мәтінді оқушыға арналған мейірімді, жылы дауысты тәлімгер ретінде табиғи интонациямен оқып бер. Артық сөз қоспа, тек мәтінді оқы:\n\n${text}`;
  }
  if (lang === "tg") {
    return `Матни зеринро бо овози гарм, меҳрубон ва табиии устод барои хонанда бихон. Калимаи изофа накун, танҳо худи матнро бихон:\n\n${text}`;
  }
  return `Прочитай этот текст тёплым, живым, дружелюбным голосом доброго школьного наставника, с естественными паузами и мягкой интонацией. Не добавляй ничего от себя, озвучь только сам текст:\n\n${text}`;
}

export async function POST(req: Request) {
  if (!firebaseAdminConfigured()) {
    return Response.json({ error: "tts_unavailable" }, { status: 503 });
  }

  let body: { text?: string; lang?: string; voice?: string } = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const cleaned = cleanTextForSpeech(body.text ?? "");
  if (!cleaned) {
    return Response.json({ error: "text is required" }, { status: 400 });
  }

  const lang: Lang = body.lang === "kk" ? "kk" : body.lang === "tg" ? "tg" : "ru";
  const voice = body.voice && ALLOWED_VOICES.has(body.voice) ? body.voice : "Aoede";
  const cacheKey = `${lang}:${voice}:${cleaned}`;

  const cached = audioCache.get(cacheKey);
  if (cached) {
    return new Response(Buffer.from(cached), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  try {
    const adminApp = getAdminApp();
    const cred = adminApp.options.credential;
    if (!cred) throw new Error("NO_CREDENTIAL");
    const { access_token } = await cred.getAccessToken();
    const projectId =
      process.env.FIREBASE_PROJECT_ID ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
      (adminApp.options.projectId as string | undefined);
    if (!projectId) throw new Error("NO_PROJECT");

    const url = `https://aiplatform.googleapis.com/v1beta1/projects/${projectId}/locations/global/publishers/google/models/${TTS_MODEL}:generateContent`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access_token}`,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildTtsPrompt(cleaned, lang) }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Gemini TTS error:", res.status, errText.slice(0, 220));
      return Response.json({ error: "tts_failed" }, { status: 502 });
    }

    const json = (await res.json()) as {
      candidates?: {
        content?: {
          parts?: { inlineData?: { mimeType?: string; data?: string } }[];
        };
      }[];
    };

    const inline = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) {
      return Response.json({ error: "empty_audio" }, { status: 502 });
    }

    const rawBytes = Buffer.from(inline.data, "base64");
    const mime = inline.mimeType ?? "audio/L16;codec=pcm;rate=24000";
    let wavBytes: Uint8Array;
    if (mime.toLowerCase().includes("wav")) {
      wavBytes = new Uint8Array(rawBytes);
    } else {
      const rateMatch = mime.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      wavBytes = pcmToWav(rawBytes, sampleRate);
    }

    if (audioCache.size >= MAX_CACHE) {
      const oldest = audioCache.keys().next().value;
      if (oldest) audioCache.delete(oldest);
    }
    audioCache.set(cacheKey, wavBytes);

    return new Response(Buffer.from(wavBytes), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("TTS route error:", err);
    return Response.json({ error: "tts_failed" }, { status: 500 });
  }
}
