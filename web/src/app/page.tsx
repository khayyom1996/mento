import Link from "next/link";

const steps = [
  {
    n: "1",
    title: "Ребёнок присылает задачу",
    text: "Фото или текст — ментор распознаёт условие и начинает разговор, а не выдаёт ответ.",
  },
  {
    n: "2",
    title: "Ментор направляет",
    text: "Наводящие вопросы и подсказки по нарастающей. Ребёнок доходит до решения сам — и понимает тему.",
  },
  {
    n: "3",
    title: "Родитель видит прогресс",
    text: "Дашборд и уведомления: занимается или нет, что освоил, где застрял. Без вечерних скандалов.",
  },
];

const why = [
  {
    title: "Не решает, а учит",
    text: "Ментор принципиально не выдаёт готовый ответ. Поэтому ребёнок не списывает, а реально понимает.",
  },
  {
    title: "Анти-ChatGPT",
    text: "Нейросеть, которая решает за ребёнка, — это списывание. Наш ментор — наоборот: он проверяет понимание.",
  },
  {
    title: "Прозрачность для родителя",
    text: "Вы видите не «просидел 2 часа», а конкретный прогресс по темам и честные сигналы, где нужна помощь.",
  },
];

const plans = [
  {
    name: "Free",
    price: "0 ₸",
    period: "навсегда",
    features: ["3 задачи в день", "1 предмет", "Базовый чат с ментором"],
    cta: "Попробовать",
    href: "/login",
    popular: false,
  },
  {
    name: "Ментор",
    price: "2 990 ₸",
    period: "в месяц",
    features: ["Без лимита задач", "Все предметы", "Карта знаний", "Прогресс для родителя"],
    cta: "Выбрать «Ментор»",
    href: "/login",
    popular: true,
  },
  {
    name: "Ментор + Семья",
    price: "4 990 ₸",
    period: "в месяц",
    features: ["Всё из «Ментор»", "2–3 ребёнка", "Продвинутые отчёты", "Приоритетная поддержка"],
    cta: "Выбрать «Семья»",
    href: "/login",
    popular: false,
  },
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
        <p className="mx-auto mb-4 w-fit rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
          Для школьников 5–9 классов · Казахстан
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          AI-ментор, который не решает за ребёнка, а{" "}
          <span className="text-indigo-600">учит думать</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Помогает осваивать школьные предметы по программе Казахстана: направляет,
          объясняет и проверяет понимание. Родитель видит прогресс — и возвращает себе вечер.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-indigo-700 sm:w-auto"
          >
            Начать бесплатно
          </Link>
          <Link
            href="/dashboard"
            className="w-full rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
          >
            Посмотреть дашборд родителя
          </Link>
        </div>
      </section>

      {/* Why */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">Почему это работает</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {why.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Как это работает</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
                {s.n}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">Тарифы</h2>
          <p className="mt-2 text-center text-slate-600">
            Один час живого репетитора (5 000–10 000 ₸) = месяц AI-ментора.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl border p-6 ${
                  p.popular
                    ? "border-indigo-600 shadow-lg ring-2 ring-indigo-600"
                    : "border-slate-200"
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
                    Популярный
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
                      {f}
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
            <p className="font-semibold text-indigo-900">
              🚀 Ранний доступ: зафиксируй тариф 1 490 ₸/мес навсегда
            </p>
            <p className="mt-1 text-sm text-indigo-700">
              Первым 50 семьям — навсегда по цене раннего доступа. Оплата через Kaspi.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Частые вопросы</h2>
        <div className="mt-8 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold">А не будет ли ребёнок просто списывать?</h3>
            <p className="mt-1 text-slate-600">
              Нет — ментор принципиально не выдаёт готовый ответ. Он задаёт наводящие вопросы
              и проверяет понимание. Это главный контракт нашего продукта.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold">Чем вы лучше ChatGPT?</h3>
            <p className="mt-1 text-slate-600">
              ChatGPT решает задачу за ребёнка — это списывание, и родители это понимают.
              Ментор привязан к школьной программе Казахстана и учит думать, а не копировать.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold">Для каких классов и предметов?</h3>
            <p className="mt-1 text-slate-600">
              Стартуем с математики для 5–6 классов на русском языке. Дальше — все основные
              предметы и казахский язык.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
