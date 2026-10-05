"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import KidTabs from "@/components/KidTabs";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";
import { chatDisplayTitle } from "@/lib/subjects";
import { hatEmoji, petMood } from "@/lib/game";
import { FOREST_ANIMALS, levelForXp, unlockedCount } from "@/lib/progress";

interface GameData {
  forest: {
    xp: number;
    streak: number;
    masteredTopics: string[];
    coins: number;
    petEmoji: string;
    petHat: string | null;
    ownedHats: string[];
    avatar: string | null;
    color: string;
    combo: number;
    nickname: string | null;
    onboarded: boolean;
  };
  rank: { key: string; emoji: string; min: number; nextMin: number | null };
  achievements: { id: string; emoji: string; titleKey: string; descKey: string; unlocked: boolean }[];
  quest: { goal: number; tasksToday: number; doneToday: boolean };
  shop: { id: string; emoji: string; price: number; nameKey: string }[];
}

interface ChatSummary {
  id: string;
  subject: string;
  grade: string;
  progress: { topicId: string; status: string }[];
}

const CARD_TINT: Record<string, string> = {
  indigo: "from-indigo-50",
  emerald: "from-emerald-50",
  amber: "from-amber-50",
  rose: "from-rose-50",
  sky: "from-sky-50",
};

const AVATARS = ["🦸", "🧑‍🚀", "🧙", "🐯", "🦁", "🐺", "🦖", "🐲"];
const COLORS = ["indigo", "emerald", "amber", "rose", "sky"];

export default function ForestPage() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [game, setGame] = useState<GameData | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [showShop, setShowShop] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState("🦸");
  const [color, setColor] = useState("indigo");
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/game");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const d: GameData = await res.json();
    setGame(d);
    setNickname(d.forest.nickname ?? "");
    setAvatar(d.forest.avatar ?? "🦸");
    setColor(d.forest.color ?? "indigo");
  }

  useEffect(() => {
    load();
    fetch("/api/chats")
      .then((r) => r.json())
      .then((d) => setChats(d.chats ?? []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function action(path: string, body: Record<string, unknown>) {
    setBusy(true);
    await fetch(`/api/game/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
    setBusy(false);
  }

  if (!game) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-slate-500">{t("forest.loading")}</div>;
  }

  const f = game.forest;
  const level = levelForXp(f.xp);
  const xpInLevel = f.xp % 60;
  const pct = Math.min(100, Math.round((xpInLevel / 60) * 100));
  const unlocked = unlockedCount(f.masteredTopics.length, f.xp);
  const mood = petMood(f.streak, f.combo, false);
  const achUnlocked = game.achievements.filter((a) => a.unlocked).length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <KidTabs />

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("forest.title")}</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowProfile(true)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            {t("profile.edit")}
          </button>
          <Link href="/chat" className="text-sm font-medium text-indigo-600 hover:underline">
            {t("forest.back")}
          </Link>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">{t("forest.rank")}</p>
          <p className="text-lg font-bold">
            {game.rank.emoji} {t(game.rank.key)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">{t("forest.xp")}</p>
          <p className="text-lg font-bold">{f.xp} XP</p>
          <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{t("forest.xp_to_next", { n: 60 - xpInLevel })}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">{t("forest.streak")}</p>
          <p className="text-lg font-bold text-amber-600">🔥 {f.streak}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">{t("forest.coins")}</p>
          <p className="text-lg font-bold text-yellow-600">🪙 {f.coins}</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-indigo-900">🎯 {t("quest.title")}</p>
          <span className="text-xs font-medium text-indigo-600">{t("quest.reward")}</span>
        </div>
        <p className="mt-1 text-sm text-indigo-700">
          {game.quest.doneToday
            ? t("quest.done")
            : t("quest.text", { n: Math.min(game.quest.tasksToday, game.quest.goal), goal: game.quest.goal })}
        </p>
        <div className="mt-2 h-2 w-full rounded-full bg-indigo-100">
          <div
            className="h-2 rounded-full bg-indigo-600"
            style={{ width: `${Math.min(100, (game.quest.tasksToday / game.quest.goal) * 100)}%` }}
          />
        </div>
      </div>

      <div
        className={`mt-4 rounded-2xl border border-slate-200 bg-gradient-to-b ${
          CARD_TINT[f.color] ?? CARD_TINT.indigo
        } to-white p-6 text-center`}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("pet.title")}</p>
        <div className="mt-2 flex items-center justify-center">
          <span className="text-6xl">{f.petEmoji}</span>
          <span className="-ml-5 -mt-8 text-4xl">{hatEmoji(f.petHat)}</span>
        </div>
        <p className="mt-1 text-2xl">{mood}</p>
        <p className="mt-1 font-semibold">{f.nickname || game.rank.emoji}</p>
        <button
          onClick={() => setShowShop((s) => !s)}
          className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          🛍️ {t("forest.shop")}
        </button>
      </div>

      {showShop && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">
            {t("forest.shop")} · 🪙 {f.coins}
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {game.shop.map((item) => {
              const owned = f.ownedHats.includes(item.id);
              const equipped = f.petHat === item.id;
              return (
                <button
                  key={item.id}
                  disabled={busy}
                  onClick={() =>
                    owned ? action("equip", { hatId: equipped ? null : item.id }) : action("buy", { hatId: item.id })
                  }
                  className={`rounded-xl border p-2 text-center transition ${
                    equipped
                      ? "border-indigo-600 bg-indigo-50"
                      : owned
                        ? "border-emerald-300 bg-emerald-50"
                        : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <p className="text-2xl">{item.emoji}</p>
                  <p className="text-[10px] font-medium text-slate-600">{t(item.nameKey)}</p>
                  <p className="text-[10px] text-slate-400">
                    {equipped ? t("forest.equipped") : owned ? t("forest.equip") : `🪙 ${item.price}`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-slate-200 bg-gradient-to-b from-emerald-50 to-lime-50 p-6">
        <h2 className="font-semibold">{t("forest.glade", { n: unlocked, total: FOREST_ANIMALS.length })}</h2>
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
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
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">🗺️ {t("forest.map")}</h2>
          <div className="mt-3 space-y-4">
            {chats.map((c) => (
              <div key={c.id}>
                <p className="text-sm font-medium">{chatDisplayTitle(c.subject, c.grade, lang)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {c.progress.map((p) => (
                    <span
                      key={p.topicId}
                      className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                        p.status === "mastered"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                          : p.status === "in_progress"
                            ? "border-amber-300 bg-amber-50 text-amber-700"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {p.status === "mastered" ? "🏝️" : p.status === "in_progress" ? "⛵" : "🌫️"}{" "}
                      {topicName(lang, p.topicId)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Link
        href="/achievements"
        className="mt-4 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:bg-amber-100"
      >
        <span className="font-semibold text-amber-800">🏆 {t("ach.title")}</span>
        <span className="text-sm font-medium text-amber-700">
          {achUnlocked} / {game.achievements.length} →
        </span>
      </Link>

      {showProfile && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold">{t("profile.title")}</h2>

            <label className="mt-3 block text-sm font-medium text-slate-700">{t("profile.nickname")}</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />

            <label className="mt-3 block text-sm font-medium text-slate-700">{t("profile.avatar")}</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAvatar(a)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl ${
                    avatar === a ? "border-indigo-600 bg-indigo-50" : "border-slate-200"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>

            <label className="mt-3 block text-sm font-medium text-slate-700">🎨</label>
            <div className="mt-1 flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-slate-800" : "border-transparent"} ${
                    c === "indigo"
                      ? "bg-indigo-300"
                      : c === "emerald"
                        ? "bg-emerald-300"
                        : c === "amber"
                          ? "bg-amber-300"
                          : c === "rose"
                            ? "bg-rose-300"
                            : "bg-sky-300"
                  }`}
                />
              ))}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={async () => {
                  await action("profile", { nickname, avatar, color });
                  setShowProfile(false);
                }}
                disabled={busy}
                className="h-10 flex-1 rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700"
              >
                {t("profile.save")}
              </button>
              <button
                onClick={() => setShowProfile(false)}
                className="h-10 rounded-xl border border-slate-300 px-4 font-semibold text-slate-700"
              >
                {t("chat.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
