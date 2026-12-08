import {
  deleteApp,
  getApps,
  initializeApp,
  initializeServerApp,
  type FirebaseApp,
  type FirebaseOptions,
} from "firebase/app";
import { AgentPlatformBackend, getAI, type AI } from "firebase/ai";
import { getAppCheck } from "firebase-admin/app-check";
import { firebaseAdminConfigured, getAdminApp } from "./firebase-admin";

const AI_APP_NAME = "mento-ai-server";

const globalForAI = globalThis as unknown as {
  mentoFirebaseAI?: AI;
  mentoServerApp?: FirebaseApp;
  mentoAppCheckExp?: number;
};

/**
 * Читает конфигурацию Firebase-приложения:
 * 1) автоматически из FIREBASE_WEBAPP_CONFIG на Firebase App Hosting;
 * 2) из NEXT_PUBLIC_FIREBASE_* в .env.local при локальном запуске.
 */
function resolveFirebaseWebConfig(): FirebaseOptions | null {
  let fromHosting: Partial<FirebaseOptions> = {};
  if (process.env.FIREBASE_WEBAPP_CONFIG) {
    try {
      fromHosting = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG) as Partial<FirebaseOptions>;
    } catch {
      /* ignore invalid JSON */
    }
  }

  const config: FirebaseOptions = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || fromHosting.apiKey,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || fromHosting.authDomain,
    projectId:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
      process.env.FIREBASE_PROJECT_ID ||
      fromHosting.projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || fromHosting.storageBucket,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || fromHosting.messagingSenderId,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || fromHosting.appId,
  };

  if (!config.apiKey || !config.projectId || !config.appId) return null;
  return config;
}

export function firebaseAIConfigured(): boolean {
  return resolveFirebaseWebConfig() !== null;
}

/**
 * Возвращает экземпляр Firebase AI Logic (Agent Platform Gemini API).
 * Если настроен Firebase Admin SDK (на App Hosting или через Service Account локально),
 * автоматически выпускает и кэширует серверный Firebase App Check токен через
 * `initializeServerApp(config, { appCheckToken })`, чтобы проходить App Check enforcement!
 */
export async function getFirebaseServerAI(): Promise<AI | null> {
  const config = resolveFirebaseWebConfig();
  if (!config || !config.appId) return null;

  const now = Date.now();
  if (
    globalForAI.mentoFirebaseAI &&
    (!globalForAI.mentoAppCheckExp || globalForAI.mentoAppCheckExp > now + 5 * 60 * 1000)
  ) {
    return globalForAI.mentoFirebaseAI;
  }

  const location =
    process.env.FIREBASE_AI_LOCATION || process.env.NEXT_PUBLIC_FIREBASE_AI_LOCATION || "global";

  // 1) Пробуем выпустить настоящий App Check токен через Firebase Admin SDK
  if (firebaseAdminConfigured()) {
    try {
      const ttlMillis = 60 * 60 * 1000; // 1 час
      const { token } = await getAppCheck(getAdminApp()).createToken(config.appId, { ttlMillis });

      if (globalForAI.mentoServerApp) {
        await deleteApp(globalForAI.mentoServerApp).catch(() => {});
      }

      const serverApp = initializeServerApp(config, { appCheckToken: token });
      const ai = getAI(serverApp, { backend: new AgentPlatformBackend(location) });
      globalForAI.mentoServerApp = serverApp;
      globalForAI.mentoFirebaseAI = ai;
      globalForAI.mentoAppCheckExp = now + ttlMillis;
      return ai;
    } catch (err) {
      console.warn(
        "App Check server token minting failed (falling back to plain FirebaseApp):",
        err instanceof Error ? err.message : err,
      );
    }
  }

  // 2) Fallback без App Check токена (работает, если App Check enforcement выключен)
  const existing = getApps().find((a) => a.name === AI_APP_NAME);
  const app = existing ?? initializeApp(config, AI_APP_NAME);
  const ai = getAI(app, { backend: new AgentPlatformBackend(location) });
  globalForAI.mentoFirebaseAI = ai;
  globalForAI.mentoAppCheckExp = undefined;
  return ai;
}
