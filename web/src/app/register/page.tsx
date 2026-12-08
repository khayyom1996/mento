"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import AuthScene from "@/components/AuthScene";
import Icon from "@/components/Icon";
import { useLang } from "@/components/LanguageProvider";
import { useLearning } from "@/components/LearningProvider";
import { pick } from "@/lib/i18n";
import {
  firebaseClientConfigured,
  getFirebaseClientAuth,
  googleAuthProvider,
} from "@/lib/firebase-client";

export default function RegisterPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const { refresh } = useLearning();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function exchangeFirebaseToken(idToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "INVALID_TOKEN");
    }
    await refresh();
    router.push("/dashboard");
  }

  async function registerWithGoogle() {
    setError("");
    const auth = getFirebaseClientAuth();
    if (!auth) {
      setError(t("auth.error_firebase"));
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      await exchangeFirebaseToken(idToken);
    } catch (err) {
      const msg = (err as Error)?.message ?? "";
      setError(msg === "FIREBASE_NOT_CONFIGURED" ? t("auth.error_firebase") : t("auth.error_invalid"));
    } finally {
      setLoading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError(t("auth.error_required"));
      return;
    }
    setLoading(true);
    try {
      const fbAuth = getFirebaseClientAuth();
      if (fbAuth) {
        const cred = await createUserWithEmailAndPassword(fbAuth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        const idToken = await cred.user.getIdToken(true);
        await exchangeFirebaseToken(idToken);
      } else {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(
            data.error === "FIREBASE_NOT_CONFIGURED"
              ? t("auth.error_firebase")
              : data.error === "EMAIL_TAKEN"
                ? t("auth.error_email_taken")
                : t("auth.error_invalid"),
          );
          return;
        }
        await refresh();
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "";
      const msg = (err as Error)?.message ?? "";
      if (code === "auth/email-already-in-use") setError(t("auth.error_email_taken"));
      else if (msg === "FIREBASE_NOT_CONFIGURED") setError(t("auth.error_firebase"));
      else setError(t("auth.error_invalid"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout page-enter">
      <AuthScene />
      <div className="auth-form-panel">
        <Link href="/" className="text-link auth-back">
          <Icon name="arrow" className="back-arrow" size={16} />
          {p({ ru: "На главную", kk: "Басты бетке", tg: "Ба саҳифаи асосӣ" })}
        </Link>
        <h1 className="text-2xl font-bold">{t("auth.register_title")}</h1>
        <p className="auth-subtitle">
          {p({
            ru: "Помогите ребёнку почувствовать: «Я могу сам».",
            kk: "Балаңыздың өз бетімен түсінуіне көмектесіңіз.",
            tg: "Ба фарзандатон кӯмак кунед, ки эҳсос кунад: «Ман худам метавонам».",
          })}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="register-name" className="mb-1 block text-sm font-medium text-slate-700">
              {t("auth.name")}
            </label>
            <input
              id="register-name"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div>
            <label htmlFor="register-email" className="mb-1 block text-sm font-medium text-slate-700">
              {t("auth.email")}
            </label>
            <input
              id="register-email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="you@mento.kz"
              className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div>
            <label htmlFor="register-password" className="mb-1 block text-sm font-medium text-slate-700">
              {t("auth.password")}
            </label>
            <input
              id="register-password"
              required
              autoComplete="new-password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading
              ? p({ ru: "Создаём аккаунт…", kk: "Жасалуда…", tg: "Эҷоди аккаунт…" })
              : t("auth.register_btn")}
          </button>
        </form>

        {firebaseClientConfigured() && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void registerWithGoogle()}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <span>G</span>
            {t("auth.google_btn")}
          </button>
        )}

        <p className="mt-4 text-center text-sm text-slate-500">
          <Link href="/login" className="text-indigo-600 hover:underline">
            {t("auth.have_account")}
          </Link>
        </p>
      </div>
    </div>
  );
}
