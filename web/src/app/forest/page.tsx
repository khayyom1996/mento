"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AppState } from "@/lib/types";
import { FOREST_ANIMALS, unlockedCount } from "@/lib/progress";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";

export default function ForestPage() {
  const { t, lang } = useLang();
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: AppState) => setState(d))
      .catch(() => {});
  }, []);

  if (!state) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-slate-500">{t("forest.loading")}</div>;
  }

  const { xp, level, streak, masteredTopics } = state.forest;
  const unlocked = unlockedCount(masteredTopics.length, xp);
  const xpInLevel = xp % 60;
  const pct = Math.min(100, Math.round((xpInLevel / 60) * 100));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("forest.title")}</h1>
        <Link href="/chat" className="text-sm font-medium text-indigo-600 hover:underline">
          {t("forest.back")}
        </Link>
      </div>
      <p className="mt-1 text-slate-600">{t("forest.desc")}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("forest.level")}</p>
          <p className="text-2xl font-bold text-indigo-600">{level}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("forest.xp")}</p>
          <p className="text-2xl font-bold">{xp} XP</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-400">{t("forest.xp_to_next", { n: 60 - xpInLevel })}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("forest.streak")}</p>
          <p className="text-2xl font-bold text-amber-600">{t("forest.streak_val", { n: streak })}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-gradient-to-b from-emerald-50 to-lime-50 p-6">
        <h2 className="font-semibold">{t("forest.glade", { n: unlocked, total: FOREST_ANIMALS.length })}</h2>
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {FOREST_ANIMALS.map((animal, i) => (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-xl text-3xl ${
                i < unlocked ? "bg-white shadow-sm" : "bg-white/40 opacity-40"
              }`}
            >
              {i < unlocked ? animal : "🔒"}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t("forest.mastered")}</h2>
        {masteredTopics.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{t("forest.empty")}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {masteredTopics.map((id) => (
              <span key={id} className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
                ✓ {topicName(lang, id)}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
