import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mentor — AI-ментор для школьников",
  description:
    "AI-ментор, который не решает задачи за ребёнка, а учит думать. По школьной программе Казахстана, с прозрачным прогрессом для родителя.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                M
              </span>
              Mentor
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium text-slate-600 sm:gap-6">
              <Link href="/#how" className="hover:text-indigo-600">Как работает</Link>
              <Link href="/#pricing" className="hover:text-indigo-600">Тарифы</Link>
              <Link href="/login" className="hover:text-indigo-600">Ученику</Link>
              <Link href="/forest" className="hover:text-indigo-600">🌲 Лес</Link>
              <Link
                href="/dashboard"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-700"
              >
                Родителям
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} Mentor · AI-ментор для школьников Казахстана
        </footer>
      </body>
    </html>
  );
}
