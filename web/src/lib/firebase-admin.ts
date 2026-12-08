import { cert, getApps, initializeApp, applicationDefault, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const globalForFirebase = globalThis as unknown as {
  firebaseAdminApp?: App;
  firebaseAdminDb?: Firestore;
};

function hasExplicitServiceAccount(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY,
  );
}

/** Проверяет, настроен ли Firebase Admin (Service Account в .env.local или ADC на Firebase App Hosting / Cloud Run). */
export function firebaseAdminConfigured(): boolean {
  return Boolean(
    hasExplicitServiceAccount() ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.FIREBASE_CONFIG ||
      process.env.K_SERVICE,
  );
}

export function getAdminApp(): App {
  if (globalForFirebase.firebaseAdminApp) return globalForFirebase.firebaseAdminApp;
  const existing = getApps()[0];
  if (existing) {
    globalForFirebase.firebaseAdminApp = existing;
    return existing;
  }

  let app: App;
  if (hasExplicitServiceAccount()) {
    app = initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      }),
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
  } else {
    app = initializeApp({
      credential: applicationDefault(),
      projectId:
        process.env.FIREBASE_PROJECT_ID ??
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
        process.env.GCLOUD_PROJECT,
    });
  }

  globalForFirebase.firebaseAdminApp = app;
  return app;
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  if (globalForFirebase.firebaseAdminDb) return globalForFirebase.firebaseAdminDb;
  const db = getFirestore(getAdminApp());
  db.settings({ ignoreUndefinedProperties: true });
  globalForFirebase.firebaseAdminDb = db;
  return db;
}
