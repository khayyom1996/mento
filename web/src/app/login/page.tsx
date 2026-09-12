"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/components/LanguageProvider";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLang();
  const [tab, setTab] = useState<"child" | "parent">("child");
  const [familyCode, setFamilyCode] = useState("");
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
          setError(t("auth.error_invalid"));
          return;
        }
        router.push("/chat");
      } else {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
          setError(t("auth.error_invalid"));
          return;
        }
        router.push("/dashboard");
      }
    } catch {
      setError(t("auth.error_invalid"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-bold">{t("auth.login_title")}</h1>

        {/* Табы */}
        <div className="mt-4 flex rounded-xl bg-slate-100 p-1">
          {(["child", "parent"] as const).map((k) => (
            <button
              key={k}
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
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("login.code_label")}</label>
                <input
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                  placeholder="MENTOR-XXXXXX"
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("login.pin_label")}</label>
                <input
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
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("auth.email")}</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  placeholder="you@example.kz"
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("auth.password")}</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {t("auth.login_btn")}
          </button>
        </form>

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
