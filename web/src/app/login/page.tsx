"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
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

export default function LoginPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const { refresh } = useLearning();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);

  const [tab, setTab] = useState<"child" | "parent">("child");
  const [familyCode, setFamilyCode] = useState("");
  const [pin, setPin] = useState("");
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

  async function loginWithGoogle() {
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
    setLoading(true);
    try {
      if (tab === "child") {
        const res = await fetch("/api/auth/child-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ familyCode, pin }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(
            data.error === "FIREBASE_NOT_CONFIGURED"
              ? t("auth.error_firebase")
              : t("auth.error_invalid"),
          );
          return;
        }
        await refresh();
        router.push("/chat");
      } else {
        const fbAuth = getFirebaseClientAuth();
        if (fbAuth) {
          const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
          const idToken = await cred.user.getIdToken();
          await exchangeFirebaseToken(idToken);
        } else {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setError(
              data.error === "FIREBASE_NOT_CONFIGURED"
                ? t("auth.error_firebase")
                : t("auth.error_invalid"),
            );
            return;
          }
          await refresh();
          router.push("/dashboard");
        }
      }
    } catch (err) {
      const msg = (err as Error)?.message ?? "";
      setError(msg === "FIREBASE_NOT_CONFIGURED" ? t("auth.error_firebase") : t("auth.error_invalid"));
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
        <h1 className="text-2xl font-bold">{t("auth.login_title")}</h1>
        <p className="auth-subtitle">
          {p({
            ru: "Возвращайся к своим занятиям в Mento.kz.",
            kk: "Mento.kz-тегі сабақтарыңа орал.",
            tg: "Ба дарсҳои худ дар Mento.kz баргард.",
          })}
        </p>

        <div className="mt-4 flex rounded-xl bg-slate-100 p-1">
          {(["child", "parent"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setTab(k);
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                tab === k ? "bg-white shadow-sm text-indigo-700" : "text-slate-500"
              }`}
            >
              {t(k === "child" ? "auth.child" : "auth.parent")}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {tab === "child" ? (
            <>
              <div>
                <label htmlFor="family-code" className="mb-1 block text-sm font-medium text-slate-700">
                  {t("login.code_label")}
                </label>
                <input
                  id="family-code"
                  required
                  autoComplete="username"
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                  placeholder="MENTO-XXXXXX"
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label htmlFor="child-pin" className="mb-1 block text-sm font-medium text-slate-700">
                  {t("login.pin_label")}
                </label>
                <input
                  id="child-pin"
                  required
                  maxLength={4}
                  pattern="[0-9]{4}"
                  autoComplete="current-password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  type="password"
                  inputMode="numeric"
                  placeholder={t("login.pin_ph")}
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-700">
                  {t("auth.email")}
                </label>
                <input
                  id="login-email"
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
                <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-700">
                  {t("auth.password")}
                </label>
                <input
                  id="login-password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading
              ? p({ ru: "Входим…", kk: "Кіру…", tg: "Воридшавӣ…" })
              : t("auth.login_btn")}
          </button>
        </form>

        {tab === "parent" && firebaseClientConfigured() && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void loginWithGoogle()}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <span>G</span>
            {t("auth.google_btn")}
          </button>
        )}

        {tab === "child" && (
          <div className="auth-help">
            <Icon name="info" size={17} />
            <p>
              {p({
                ru: "Попроси код и PIN у родителя. Он создаёт их в своём кабинете.",
                kk: "Код пен PIN-ді ата-анаңнан сұра. Ата-ана оны өз кабинетінде жасайды.",
                tg: "Код ва PIN-ро аз волидайн пурс. Волидайн онро дар кабинети худ месозад.",
              })}
            </p>
          </div>
        )}

        <Link href="/chat" className="auth-try">
          {p({
            ru: "Попробовать AI-ментора без входа",
            kk: "AI-тәлімгерді кірусіз байқап көру",
            tg: "AI-устодро бе воридшавӣ санҷидан",
          })}
          <Icon name="arrow" size={16} />
        </Link>

        {tab === "parent" && (
          <p className="mt-4 text-center text-sm text-slate-500">
            <Link href="/register" className="text-indigo-600 hover:underline">
              {t("auth.no_account")}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
