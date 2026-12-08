import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { AgentPlatformBackend, getAI, type AI } from "firebase/ai";

const AI_APP_NAME = "mento-ai-server";

const globalForAI = globalThis as unknown as {
  mentoFirebaseAI?: AI;
};

/**
 * Читает конфигурацию Firebase-приложения:
 * 1) автоматически из FIREBASE_WEBAPP_CONFIG на Firebase App Hosting;
 * 2) из NEXT_PUBLIC_FIREBASE_* в .env.local при локальном запуске.
 * Отдельный GEMINI_API_KEY не нужен — всё управляется внутри Firebase AI Logic.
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

export function getFirebaseServerAI(): AI | null {
  if (globalForAI.mentoFirebaseAI) return globalForAI.mentoFirebaseAI;
  const config = resolveFirebaseWebConfig();
  if (!config) return null;

  let app: FirebaseApp;
  const existing = getApps().find((a) => a.name === AI_APP_NAME);
  app = existing ?? initializeApp(config, AI_APP_NAME);

  const location =
    process.env.FIREBASE_AI_LOCATION || process.env.NEXT_PUBLIC_FIREBASE_AI_LOCATION || "global";
  const ai = getAI(app, { backend: new AgentPlatformBackend(location) });
  globalForAI.mentoFirebaseAI = ai;
  return ai;
}
