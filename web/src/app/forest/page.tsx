"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AppState } from "@/lib/types";
import { FOREST_ANIMALS, unlockedCount } from "@/lib/progress";

export default function ForestPage() {
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: AppState) => setState(d))
      .catch(() => {});
  }, []);

  if (!state) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-slate-500">Лес просыпается… 🌱</div>;
  }

  const { xp, level, streak, masteredTopics } = state.forest;
  const unlocked = unlockedCount(masteredTopics.length, xp);
  const xpInLevel = xp % 60;
  const pct = Math.min(100, Math.round((xpInLevel / 60) * 100));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🌲 Мой лес</h1>
        <Link href="/chat" className="text-sm font-medium text-indigo-600 hover:underline">
          ← к ментору
        </Link>
      </div>
      <p className="mt-1 text-slate-600">
        Каждая освоенная тема и накопленный опыт открывают новых обитателей леса.
      </p>

      {/* Статистика */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Уровень</p>
          <p className="text-2xl font-bold text-indigo-600">{level}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Опыт</p>
          <p className="text-2xl font-bold">{xp} XP</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-400">до след. уровня: {60 - xpInLevel} XP</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Стрик</p>
          <p className="text-2xl font-bold text-amber-600">🔥 {streak} дн.</p>
        </div>
      </div>

      {/* Поляна */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-gradient-to-b from-emerald-50 to-lime-50 p-6">
        <h2 className="font-semibold">Поляна ({unlocked}/{FOREST_ANIMALS.length})</h2>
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

      {/* Темы */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Освоенные темы</h2>
        {masteredTopics.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Пока пусто. Вернись к ментору и реши первую задачу с пониманием — и в лесу появится первый житель. 🦊
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {masteredTopics.map((t) => (
              <span key={t} className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
                ✓ {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
