"use client";

import { demoNotifications, demoTopics } from "@/lib/topics";
import { useLang } from "@/components/LanguageProvider";
import { topicName } from "@/lib/i18n";
import type { TopicStatus } from "@/lib/types";

const statusMeta: Record<TopicStatus, { cls: string }> = {
  mastered: { cls: "bg-emerald-100 text-emerald-700" },
  in_progress: { cls: "bg-sky-100 text-sky-700" },
  stuck: { cls: "bg-amber-100 text-amber-700" },
  not_started: { cls: "bg-slate-100 text-slate-600" },
};

const kindIcon: Record<string, string> = {
  milestone: "🎉",
  stuck: "⚠️",
  inactive: "💤",
  cheating: "🛡️",
  digest: "📋",
};

export default function DashboardPage() {
  const { t, lang } = useLang();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">{t("dash.title")}</h1>
      <p className="mt-1 text-slate-600">{t("dash.subtitle")}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <p className="text-sm text-slate-500">{t("dash.child")}</p>
          <p className="text-xl font-bold">Арман · {t("grade.6")}</p>
          <p className="mt-2 text-sm text-slate-600">{t("dash.today", { n: 4, m: 25 })}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("dash.streak")}</p>
          <p className="text-xl font-bold text-amber-600">{t("dash.streak_val", { n: 6 })}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{t("dash.mastered_count")}</p>
          <p className="text-xl font-bold text-emerald-600">2</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t("dash.topics")}</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {demoTopics.map((topic) => {
            const meta = statusMeta[topic.status];
            return (
              <li key={topic.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{topicName(lang, topic.id)}</p>
                  <p className="text-xs text-slate-500">
                    {t("dash.attempts", { n: topic.attempts, m: topic.hintsUsed })}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${meta.cls}`}>
                  {t(`status.${topic.status}`)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{t("dash.notifications")}</h2>
          <ul className="mt-3 space-y-3">
            {demoNotifications.map((n) => (
              <li key={n.id} className="flex items-start gap-3 text-sm">
                <span>{kindIcon[n.kind] ?? "•"}</span>
                <p className="text-slate-700">{t(`notif.${n.kind}`)}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{t("dash.notif_settings")}</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {[1, 2, 3, 4, 5].map((i) => (
              <li key={i} className="flex items-center justify-between">
                <span className="text-slate-700">{t(`notif_set.${i}`)}</span>
                <span className="flex h-6 w-11 items-center rounded-full bg-indigo-600 px-1">
                  <span className="ml-auto h-4 w-4 rounded-full bg-white" />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">{t("dash.demo_note")}</p>
        </div>
      </div>
    </div>
  );
}
