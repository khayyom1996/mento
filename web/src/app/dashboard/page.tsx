"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";
import { chatDisplayTitle } from "@/lib/subjects";

interface ChildOverview {
  id: string;
  name: string;
  grade: string;
  familyCode: string;
  forest: { xp: number; streak: number; masteredTopics: string[] } | null;
  chats: {
    id: string;
    subject: string;
    grade: string;
    progress: { topicId: string; status: string }[];
  }[];
  rewards: { id: string; title: string; emoji: string; cost: number; claimed: boolean }[];
}

const statusMeta: Record<string, string> = {
  mastered: "bg-emerald-100 text-emerald-700",
  in_progress: "bg-sky-100 text-sky-700",
  stuck: "bg-amber-100 text-amber-700",
  not_started: "bg-slate-100 text-slate-600",
};

export default function DashboardPage() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [children, setChildren] = useState<ChildOverview[] | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("6");
  const [pin, setPin] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [rewardChild, setRewardChild] = useState<string | null>(null);
  const [rewardTitle, setRewardTitle] = useState("");
  const [rewardEmoji, setRewardEmoji] = useState("🎁");
  const [rewardCost, setRewardCost] = useState("3");

  async function load() {
    const res = await fetch("/api/parent/overview");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setChildren(data.children ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/children", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, grade, pin }),
    });
    if (!res.ok) {
      setError(t("auth.error_required"));
      return;
    }
    const data = await res.json();
    setCreatedCode(data.familyCode);
    setShowAdd(false);
    setName("");
    setPin("");
    load();
  }

  async function addReward(e: React.FormEvent) {
    e.preventDefault();
    if (!rewardChild || !rewardTitle.trim()) return;
    await fetch("/api/rewards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childId: rewardChild,
        title: rewardTitle,
        emoji: rewardEmoji,
        cost: Number(rewardCost),
      }),
    });
    setRewardChild(null);
    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("dash.title")}</h1>
          <p className="mt-1 text-slate-600">{t("dash.subtitle")}</p>
        </div>
        <button onClick={logout} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
          {t("auth.logout")}
        </button>
      </div>

      {children === null ? (
        <p className="mt-10 text-slate-400">…</p>
      ) : children.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-slate-600">{t("dash.no_children")}</p>
          <button
            onClick={() => setShowAdd(true)}
            className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
          >
            {t("dash.add_child")}
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {children.map((child) => (
            <div key={child.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">
                    {child.name} · {child.grade} {t("grade.word")}
                  </p>
                  <p className="text-sm text-slate-500">
                    {t("dash.family_code")}: <span className="font-mono font-semibold">{child.familyCode}</span>
                  </p>
                </div>
                <div className="flex gap-3 text-sm">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
                    {child.forest?.xp ?? 0} XP
                  </span>
                  <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">
                    🔥 {child.forest?.streak ?? 0} {t("forest.streak_val", { n: child.forest?.streak ?? 0 }).replace(/\d+\s*/g, "")}
                  </span>
                </div>
              </div>

              <h3 className="mt-5 text-sm font-semibold text-slate-500">{t("dash.subjects")}</h3>
              {child.chats.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">{t("dash.no_chats")}</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {child.chats.map((chat) => (
                    <div key={chat.id} className="rounded-xl border border-slate-100 p-4">
                      <p className="font-medium">{chatDisplayTitle(chat.subject, chat.grade, lang)}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {chat.progress.map((p) => (
                          <span
                            key={p.topicId}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta[p.status]}`}
                          >
                            {topicName(lang, p.topicId)}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h3 className="mt-5 text-sm font-semibold text-slate-500">{t("reward.title")}</h3>
              {child.rewards.length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">{t("reward.empty")}</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {child.rewards.map((r) => (
                    <span
                      key={r.id}
                      className={`rounded-full px-3 py-1 text-sm font-medium ${
                        r.claimed ? "bg-emerald-100 text-emerald-700" : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {r.emoji} {r.title} · {t("reward.cost_short", { n: r.cost })}
                    </span>
                  ))}
                </div>
              )}
              {rewardChild === child.id ? (
                <form onSubmit={addReward} className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={rewardEmoji}
                    onChange={(e) => setRewardEmoji(e.target.value)}
                    className="w-14 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm"
                  />
                  <input
                    value={rewardTitle}
                    onChange={(e) => setRewardTitle(e.target.value)}
                    placeholder={t("reward.name")}
                    className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
                  />
                  <input
                    value={rewardCost}
                    onChange={(e) => setRewardCost(e.target.value)}
                    type="number"
                    min={1}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                  <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white">
                    {t("chat.create")}
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => {
                    setRewardChild(child.id);
                    setRewardTitle("");
                    setRewardEmoji("🎁");
                    setRewardCost("3");
                  }}
                  className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {t("reward.add")}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {children && children.length > 0 && (
        <button
          onClick={() => setShowAdd(true)}
          className="mt-6 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {t("dash.add_child")}
        </button>
      )}

      {/* Модалка добавления ребёнка */}
      {showAdd && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold">{t("dash.add_child")}</h2>
            <form onSubmit={addChild} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("dash.child_name")}</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("grade.word")}</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500"
                >
                  {[5, 6, 7, 8, 9].map((g) => (
                    <option key={g} value={String(g)}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">{t("dash.pin")}</label>
                <input
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  inputMode="numeric"
                  maxLength={4}
                  className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700"
                >
                  {t("chat.create")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="h-11 rounded-xl border border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t("chat.cancel")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Созданный код */}
      {createdCode && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <p className="text-lg font-bold">✅</p>
            <p className="mt-2 font-semibold">{t("dash.family_code")}</p>
            <p className="mt-2 text-2xl font-extrabold tracking-wide text-indigo-700">{createdCode}</p>
            <button
              onClick={() => setCreatedCode(null)}
              className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700"
            >
              {t("chat.cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
