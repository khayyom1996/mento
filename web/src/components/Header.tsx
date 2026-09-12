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
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOpen(false);
    router.push("/");
  }

  const navLinks = [
    { href: "/#how", label: t("nav.how") },
    { href: "/#pricing", label: t("nav.pricing") },
    { href: "/forest", label: t("nav.forest") },
    { href: "/dashboard", label: t("nav.parent") },
  ];

  const langToggle = (
    <div className="flex items-center overflow-hidden rounded-lg border border-slate-300">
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
  );

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2 font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            M
          </span>
          Mentor
        </Link>

        {/* Desktop */}
        <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 md:flex">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-indigo-600">
              {l.label}
            </Link>
          ))}
          {langToggle}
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

        {/* Mobile */}
        <div className="flex items-center gap-2 md:hidden">
          {langToggle}
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Меню"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-slate-50"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-slate-100 pt-2">
              {user ? (
                <button
                  onClick={logout}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left text-slate-700 hover:bg-slate-50"
                >
                  {t("auth.logout")}
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg bg-indigo-600 px-3 py-2 text-center font-semibold text-white"
                >
                  {t("auth.login_btn")}
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
