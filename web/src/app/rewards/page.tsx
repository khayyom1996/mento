"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import KidTabs from "@/components/KidTabs";
import { useLang } from "@/components/LanguageProvider";

interface Reward {
  id: string;
  title: string;
  emoji: string;
  cost: number;
  claimed: boolean;
}

export default function RewardsPage() {
  const { t } = useLang();
  const router = useRouter();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [mastered, setMastered] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  async function load() {
    const res = await fetch("/api/rewards");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setRewards(data.rewards ?? []);
    setMastered(data.mastered ?? 0);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function claim(id: string) {
    setClaiming(true);
    const res = await fetch(`/api/rewards/${id}/claim`, { method: "POST" });
    if (res.ok) {
      setCelebrate(true);
      setTimeout(() => setCelebrate(false), 2500);
      await load();
    }
    setClaiming(false);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <KidTabs />

      <h1 className="text-2xl font-bold">{t("reward.title")}</h1>
      <p className="mt-1 text-slate-600">{t("reward.subtitle")}</p>
      <p className="mt-3 inline-block rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
        ⭐ {t("forest.mastered")}: {mastered}
      </p>

      <div className="mt-5 space-y-3">
        {rewards.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            {t("reward.empty")}
          </div>
        )}
        {rewards.map((r) => {
          const reachable = mastered >= r.cost;
          const pct = Math.min(100, Math.round((mastered / r.cost) * 100));
          return (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-4">
                <span className="text-4xl">{r.emoji}</span>
                <div className="flex-1">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-sm text-slate-500">
                    {t("reward.progress", { n: Math.min(mastered, r.cost), cost: r.cost })}
                  </p>
                </div>
                {r.claimed ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">
                    {t("reward.claimed")}
                  </span>
                ) : (
                  <button
                    onClick={() => claim(r.id)}
                    disabled={!reachable || claiming}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                      reachable
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "cursor-not-allowed bg-slate-100 text-slate-400"
                    }`}
                  >
                    {t("reward.claim")}
                  </button>
                )}
              </div>
              <div className="mt-3 h-2 w-full rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {celebrate && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="rounded-2xl bg-white p-8 text-center shadow-xl">
            <p className="text-5xl">🎉</p>
            <p className="mt-3 text-xl font-bold">{t("celeb.title")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
