"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import KidTabs from "@/components/KidTabs";
import { topicName } from "@/lib/i18n";
import { FOREST_ANIMALS, levelForXp, unlockedCount } from "@/lib/progress";
import { chatDisplayTitle } from "@/lib/subjects";

interface ForestData {
  xp: number;
  streak: number;
  masteredTopics: string[];
}

interface ChatSummary {
  id: string;
  subject: string;
  grade: string;
  progress: { topicId: string; status: string }[];
}

export default function ForestPage() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [forest, setForest] = useState<ForestData | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/forest").then((r) => {
        if (r.status === 401) {
          router.push("/login");
          throw new Error("401");
        }
        return r.json();
      }),
      fetch("/api/chats").then((r) => r.json()),
    ])
      .then(([f, c]) => {
        setForest(f.forest);
        setChats(c.chats ?? []);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!forest) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-slate-500">{t("forest.loading")}</div>;
  }

  const level = levelForXp(forest.xp);
  const unlocked = unlockedCount(forest.masteredTopics.length, forest.xp);
  const xpInLevel = forest.xp % 60;
  const pct = Math.min(100, Math.round((xpInLevel / 60) * 100));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <KidTabs />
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
          <p className="text-2xl font-bold">{forest.xp} XP</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-400">{t("forest.xp_to_next", { n: 60 - xpInLevel })}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("forest.streak")}</p>
          <p className="text-2xl font-bold text-amber-600">{t("forest.streak_val", { n: forest.streak })}</p>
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

      {chats.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{t("dash.subjects")}</h2>
          <div className="mt-3 space-y-3">
            {chats.map((c) => {
              const mastered = c.progress.filter((p) => p.status === "mastered").map((p) => p.topicId);
              return (
                <div key={c.id} className="rounded-xl border border-slate-100 p-3">
                  <p className="font-medium">{chatDisplayTitle(c.subject, c.grade, lang)}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {c.progress.length === 0 ? (
                      <span className="text-xs text-slate-400">{t("dash.no_chats")}</span>
                    ) : (
                      c.progress.map((p) => (
                        <span
                          key={p.topicId}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            p.status === "mastered"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {topicName(lang, p.topicId)}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
