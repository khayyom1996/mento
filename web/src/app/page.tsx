"use client";

import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";

const steps = [1, 2, 3, 4, 5];

const features = [
  { icon: "🎯", titleKey: "feat.topics.title", textKey: "feat.topics.text" },
  { icon: "🚫", titleKey: "feat.noguess.title", textKey: "feat.noguess.text" },
  { icon: "📈", titleKey: "feat.progress.title", textKey: "feat.progress.text" },
  { icon: "🌲", titleKey: "feat.forest.title", textKey: "feat.forest.text" },
  { icon: "📚", titleKey: "feat.book.title", textKey: "feat.book.text" },
  { icon: "🔔", titleKey: "feat.notify.title", textKey: "feat.notify.text" },
];

export default function Home() {
  const { t } = useLang();

  const plans = [
    {
      name: "Free",
      price: "0 ₸",
      period: t("plan.free.period"),
      features: ["plan.free.f1", "plan.free.f2", "plan.free.f3"],
      cta: t("plan.free.cta"),
      href: "/login",
      popular: false,
    },
    {
      name: "Ментор",
      price: "2 990 ₸",
      period: t("plan.mentor.period"),
      features: ["plan.mentor.f1", "plan.mentor.f2", "plan.mentor.f3", "plan.mentor.f4"],
      cta: t("plan.mentor.cta"),
      href: "/login",
      popular: true,
    },
    {
      name: t("plan.family.name"),
      price: "4 990 ₸",
      period: t("plan.family.period"),
      features: ["plan.family.f1", "plan.family.f2", "plan.family.f3", "plan.family.f4"],
      cta: t("plan.family.cta"),
      href: "/login",
      popular: false,
    },
  ];

  return (
    <div>
      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700">
              {t("landing.badge")}
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t("landing.h1_1")}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                {t("landing.h1_2")}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">{t("landing.subtitle")}</p>
            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row">
              <Link
                href="/login"
                className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-center font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 sm:w-auto"
              >
                {t("landing.cta_free")}
              </Link>
              <Link
                href="/dashboard"
                className="w-full rounded-xl border border-slate-300 bg-white px-6 py-3 text-center font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                {t("landing.cta_demo")}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-3 text-sm text-slate-500">
              <span className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200">5–9 сынып / классы</span>
              <span className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200">РУ · ҚАЗ</span>
              <span className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200">📚 по своему учебнику</span>
            </div>
          </div>

          {/* Мок-чат */}
          <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/60">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                M
              </span>
              <div>
                <p className="text-sm font-semibold">{t("chat.mentor")}</p>
                <p className="text-xs text-slate-500">{t("demo.label")}</p>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-white">
                  {t("demo.student_msg")}
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-slate-800">
                  {t("demo.mentor_msg")}
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-white">
                  {t("demo.student_reply")}
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-emerald-50 px-3 py-2 text-emerald-800">
                  {t("demo.mentor_praise")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Как это работает ===== */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-bold">{t("landing.how_title")}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-slate-600">{t("how.subtitle")}</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((n) => (
            <div key={n} className="relative rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 font-bold text-white">
                {n}
              </div>
              <h3 className="mt-4 font-semibold">{t(`how.${n}.title`)}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{t(`how.${n}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Что умеет ментор ===== */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">{t("feat.section_title")}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.titleKey} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                  {f.icon}
                </div>
                <h3 className="mt-4 font-semibold">{t(f.titleKey)}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{t(f.textKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Для кого ===== */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">{t("who.title")}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50 to-white p-6">
              <p className="text-4xl">🧑‍🎓</p>
              <h3 className="mt-3 text-lg font-semibold">{t("who.student.title")}</h3>
              <p className="mt-1.5 text-slate-600">{t("who.student.text")}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-emerald-50 to-white p-6">
              <p className="text-4xl">👨‍👩‍👧</p>
              <h3 className="mt-3 text-lg font-semibold">{t("who.parent.title")}</h3>
              <p className="mt-1.5 text-slate-600">{t("who.parent.text")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Прогресс ===== */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">{t("progress.section_title")}</h2>
            <p className="mt-3 text-lg text-slate-600">{t("progress.text")}</p>
            <ul className="mt-6 space-y-3">
              {["feat.progress.title", "feat.forest.title", "feat.notify.title"].map((key, i) => (
                <li key={key} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-sm text-emerald-700">
                    ✓
                  </span>
                  <div>
                    <p className="font-medium">{t(key)}</p>
                    <p className="text-sm text-slate-600">{t(`${key.replace(".title", ".text")}`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Мок-лес */}
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-emerald-50 to-lime-50 p-6 shadow-xl shadow-emerald-100/50">
            <p className="font-semibold">{t("forest.title")}</p>
            <div className="mt-4 grid grid-cols-6 gap-2">
              {["🦊", "🐰", "🦉", "🔒", "🔒", "🔒"].map((a, i) => (
                <div
                  key={i}
                  className={`flex aspect-square items-center justify-center rounded-xl text-2xl ${
                    a === "🔒" ? "bg-white/40 opacity-50" : "bg-white shadow-sm"
                  }`}
                >
                  {a}
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl bg-white p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{t("forest.xp")}</span>
                <span className="text-slate-500">120 XP</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
                <div className="h-2 w-2/3 rounded-full bg-indigo-600" />
              </div>
              <p className="mt-3 text-sm font-medium text-emerald-700">{t("progress.badge.mastered")}</p>
              <p className="mt-1 text-sm font-medium text-amber-600">{t("progress.badge.streak")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Тарифы ===== */}
      <section id="pricing" className="bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">{t("pricing.title")}</h2>
          <p className="mt-2 text-center text-slate-600">{t("pricing.subtitle")}</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl border bg-white p-6 ${
                  p.popular ? "border-indigo-600 shadow-lg ring-2 ring-indigo-600" : "border-slate-200"
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
                    {t("popular")}
                  </span>
                )}
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">{p.price}</span>
                  <span className="text-sm text-slate-500">{p.period}</span>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <span className="text-indigo-600">✓</span>
                      {t(f)}
                    </li>
                  ))}
                </ul>
                <Link
                  href={p.href}
                  className={`mt-6 block rounded-xl px-4 py-2.5 text-center font-semibold ${
                    p.popular
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-indigo-50 p-6 text-center">
            <p className="font-semibold text-indigo-900">{t("presell.title")}</p>
            <p className="mt-1 text-sm text-indigo-700">{t("presell.text")}</p>
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">{t("faq.title")}</h2>
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold">{t(`faq.${n}.q`)}</h3>
              <p className="mt-1 text-slate-600">{t(`faq.${n}.a`)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
