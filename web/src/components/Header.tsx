"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LANGS } from "@/lib/i18n";
import { useLang } from "./LanguageProvider";

export default function Header() {
  const { lang, setLang, t } = useLang();
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            M
          </span>
          Mentor
        </Link>
        <nav className="flex items-center gap-3 text-sm font-medium text-slate-600 sm:gap-4">
          <Link href="/#how" className="hover:text-indigo-600">{t("nav.how")}</Link>
          <Link href="/#pricing" className="hidden hover:text-indigo-600 sm:inline">{t("nav.pricing")}</Link>
          <Link href="/forest" className="hover:text-indigo-600">{t("nav.forest")}</Link>
          <Link href="/dashboard" className="hover:text-indigo-600">{t("nav.parent")}</Link>

          <div className="ml-1 flex items-center overflow-hidden rounded-lg border border-slate-300">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`px-2 py-1 text-xs font-semibold ${
                  lang === l.code ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {l.short}
              </button>
            ))}
          </div>

          {user ? (
            <button
              onClick={logout}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              {t("auth.logout")}
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {t("auth.login_btn")}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
