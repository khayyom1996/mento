import { demoNotifications, demoTopics } from "@/lib/topics";
import type { TopicStatus } from "@/lib/types";

const statusMeta: Record<TopicStatus, { label: string; cls: string }> = {
  mastered: { label: "Освоил", cls: "bg-emerald-100 text-emerald-700" },
  in_progress: { label: "В процессе", cls: "bg-sky-100 text-sky-700" },
  stuck: { label: "Застрял", cls: "bg-amber-100 text-amber-700" },
  not_started: { label: "Не начал", cls: "bg-slate-100 text-slate-600" },
};

const kindIcon: Record<string, string> = {
  milestone: "🎉",
  stuck: "⚠️",
  inactive: "💤",
  cheating: "🛡️",
  digest: "📋",
};

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">Дашборд родителя</h1>
      <p className="mt-1 text-slate-600">Прогресс вашего ребёнка — без вечерних допросов.</p>

      {/* Child summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <p className="text-sm text-slate-500">Ребёнок</p>
          <p className="text-xl font-bold">Арман · 6 класс</p>
          <p className="mt-2 text-sm text-slate-600">
            Сегодня: <span className="font-semibold">4 задачи</span> · 25 мин
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Стрик</p>
          <p className="text-xl font-bold text-amber-600">🔥 6 дней подряд</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Тем освоено</p>
          <p className="text-xl font-bold text-emerald-600">2</p>
        </div>
      </div>

      {/* Topics */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Темы</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {demoTopics.map((t) => {
            const meta = statusMeta[t.status];
            return (
              <li key={t.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-slate-500">
                    {t.subject} · {t.grade} · попыток: {t.attempts} · подсказок: {t.hintsUsed}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${meta.cls}`}>
                  {meta.label}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Notifications */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Уведомления</h2>
          <ul className="mt-3 space-y-3">
            {demoNotifications.map((n) => (
              <li key={n.id} className="flex items-start gap-3 text-sm">
                <span>{kindIcon[n.kind] ?? "•"}</span>
                <div>
                  <p className="text-slate-700">{n.text}</p>
                  <p className="text-xs text-slate-400">{n.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Настройки уведомлений</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {[
              "Не занимается 2 дня",
              "Освоил тему",
              "Застрял на теме",
              "Пытался списать",
              "Еженедельный дайджест",
            ].map((label, i) => (
              <li key={label} className="flex items-center justify-between">
                <span className="text-slate-700">{label}</span>
                <span className="flex h-6 w-11 items-center rounded-full bg-indigo-600 px-1">
                  <span className="ml-auto h-4 w-4 rounded-full bg-white" />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            Демо-данные. Подключение реального прогресса и почтовых уведомлений — следующий этап.
          </p>
        </div>
      </div>
    </div>
  );
}
