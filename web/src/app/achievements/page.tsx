"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import KidTabs from "@/components/KidTabs";
import { useLang } from "@/components/LanguageProvider";

interface Ach {
  id: string;
  emoji: string;
  titleKey: string;
  descKey: string;
  unlocked: boolean;
}

export default function AchievementsPage() {
  const { t } = useLang();
  const router = useRouter();
  const [items, setItems] = useState<Ach[]>([]);

  useEffect(() => {
    fetch("/api/game")
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          throw new Error("401");
        }
        return r.json();
      })
      .then((d) => setItems(d.achievements ?? []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unlocked = items.filter((i) => i.unlocked).length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <KidTabs />
      <h1 className="text-2xl font-bold">🏆 {t("ach.title")}</h1>
      <p className="mt-1 text-slate-600">
        {unlocked} / {items.length}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((a) => (
          <div
            key={a.id}
            className={`rounded-2xl border p-4 text-center ${
              a.unlocked ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white opacity-60"
            }`}
          >
            <p className="text-4xl">{a.unlocked ? a.emoji : "🔒"}</p>
            <p className="mt-2 text-sm font-semibold">{t(a.titleKey)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{t(a.descKey)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
