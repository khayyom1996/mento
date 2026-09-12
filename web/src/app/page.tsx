"use client";

import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";

const whyKeys: [string, string][] = [
  ["why.1.title", "why.1.text"],
  ["why.2.title", "why.2.text"],
  ["why.3.title", "why.3.text"],
];

const stepKeys: [string, string][] = [
  ["step.1.title", "step.1.text"],
  ["step.2.title", "step.2.text"],
  ["step.3.title", "step.3.text"],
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
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
        <p className="mx-auto mb-4 w-fit rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
          {t("landing.badge")}
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          {t("landing.h1_1")}
          <span className="text-indigo-600">{t("landing.h1_2")}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">{t("landing.subtitle")}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-indigo-700 sm:w-auto"
          >
            {t("landing.cta_free")}
          </Link>
          <Link
            href="/dashboard"
            className="w-full rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
          >
            {t("landing.cta_demo")}
          </Link>
        </div>
      </section>

      {/* Why */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">{t("landing.why_title")}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {whyKeys.map(([titleKey, textKey]) => (
              <div key={titleKey} className="rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-semibold">{t(titleKey)}</h3>
                <p className="mt-2 text-slate-600">{t(textKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">{t("landing.how_title")}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {stepKeys.map(([titleKey, textKey], i) => (
            <div key={titleKey} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
                {i + 1}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{t(titleKey)}</h3>
              <p className="mt-2 text-slate-600">{t(textKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">{t("pricing.title")}</h2>
          <p className="mt-2 text-center text-slate-600">{t("pricing.subtitle")}</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl border p-6 ${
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

          {/* Pre-sell */}
          <div className="mt-10 rounded-2xl bg-indigo-50 p-6 text-center">
            <p className="font-semibold text-indigo-900">{t("presell.title")}</p>
            <p className="mt-1 text-sm text-indigo-700">{t("presell.text")}</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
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
