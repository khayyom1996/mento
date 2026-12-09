import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAI, AgentPlatformBackend, type AI } from "firebase/ai";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let appCheckInitialized = false;

export function firebaseClientConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseClientApp(): FirebaseApp | null {
  if (!firebaseClientConfigured()) return null;
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  // Активируем Firebase App Check в браузере, если задан reCAPTCHA v3 ключ (нужно для Live API при включённом Enforcement)
  if (typeof window !== "undefined" && !appCheckInitialized) {
    const recaptchaKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
    if (recaptchaKey) {
      if (process.env.NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN) {
        (window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
          process.env.NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN === "true"
            ? true
            : process.env.NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN;
      }
      try {
        initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(recaptchaKey),
          isTokenAutoRefreshEnabled: true,
        });
        appCheckInitialized = true;
      } catch {
        /* ignore double init */
      }
    }
  }

  return app;
}

export function getFirebaseClientAuth(): Auth | null {
  const app = getFirebaseClientApp();
  return app ? getAuth(app) : null;
}

/** Firebase AI Logic — Agent Platform Gemini API (используется для Живого звонка / Live API в браузере). */
export function getFirebaseClientAI(): AI | null {
  const app = getFirebaseClientApp();
  if (!app) return null;
  const location = process.env.NEXT_PUBLIC_FIREBASE_AI_LOCATION || "us-central1";
  return getAI(app, { backend: new AgentPlatformBackend(location) });
}

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: "select_account" });
