"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./LanguageProvider";

const tabs = [
  { href: "/chat", key: "tab.chats", icon: "💬" },
  { href: "/forest", key: "tab.forest", icon: "🌲" },
  { href: "/rewards", key: "tab.rewards", icon: "🎁" },
  { href: "/achievements", key: "tab.ach", icon: "🏆" },
];

export default function KidTabs() {
  const pathname = usePathname();
  const { t } = useLang();

  return (
    <nav className="mb-3 flex gap-1 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold transition ${
              active ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="text-base">{tab.icon}</span>
            <span className="hidden sm:inline">{t(tab.key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
