"use client";
import { useState } from "react";
import Link from "next/link";
import { LESSONS } from "@/lib/lessons";
import { useLang } from "@/components/LanguageProvider";
import { useLearning } from "@/components/LearningProvider";
import { pick } from "@/lib/i18n";
import LessonCard from "@/components/LessonCard";
import Icon from "@/components/Icon";

export default function LearnPage() {
  const { lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  const { local } = useLearning();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [grade, setGrade] = useState("all");
  const [onlyNew, setOnlyNew] = useState(false);

  const categories = [
    { id: "all", ru: "Все темы", kk: "Барлық тақырыптар", tg: "Ҳамаи мавзӯъҳо" },
    { id: "Математика", ru: "Математика", kk: "Математика", tg: "Математика" },
    { id: "Алгебра", ru: "Алгебра", kk: "Алгебра", tg: "Алгебра" },
    { id: "Геометрия", ru: "Геометрия", kk: "Геометрия", tg: "Геометрия" },
    { id: "Логика", ru: "Логика", kk: "Логика", tg: "Мантиқ" },
  ];

  const done = new Set(
    local.records
      .filter((r) => r.score === r.total && LESSONS.some((l) => l.id === r.lessonId))
      .map((r) => r.lessonId),
  );

  const lessons = LESSONS.filter(
    (l) =>
      (category === "all" || l.category.ru === category) &&
      (grade === "all" || l.grades.includes(Number(grade))) &&
      (!onlyNew || !done.has(l.id)) &&
      `${l.title[lang]} ${l.description[lang]} ${l.category[lang]}`
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
  );

  return (
    <div className="standard-page page-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {p({
              ru: "ОТ ЛЮБОПЫТСТВА К ПОНИМАНИЮ",
              kk: "ҚЫЗЫҒУШЫЛЫҚТАН — ТҮСІНУГЕ",
              tg: "АЗ КУНҶКОВӢ БА ФАҲМИШ",
            })}
          </div>
          <h1>
            {p({
              ru: "Что откроем сегодня?",
              kk: "Бүгін нені ашамыз?",
              tg: "Имрӯз чиро меомӯзем?",
            })}{" "}
            <span className="heading-spark">✦</span>
          </h1>
          <p>
            {p({
              ru: "Короткое объяснение, пример из жизни и практика — а любую ошибку можно сразу разобрать с AI-ментором.",
              kk: "Қысқа түсіндірме, өмірлік мысал және тәжірибе — кез келген қатені AI-тәлімгермен талдауға болады.",
              tg: "Фаҳмондадиҳии кӯтоҳ, мисоли ҳаётӣ ва машқ — ҳар хаторо метавон фавран бо AI-устод таҳлил кард.",
            })}
          </p>
        </div>
        <span className="catalog-progress">
          <Icon name="check" size={18} />
          {done.size} / {LESSONS.length}{" "}
          {p({ ru: "тем пройдено", kk: "тақырып", tg: "мавзӯъ гузашт" })}
        </span>
      </div>

      <div className="catalog-tools">
        <label className="search-field">
          <Icon name="search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={p({
              ru: "Что хочешь понять?",
              kk: "Тақырыпты іздеу…",
              tg: "Кадом мавзӯъро меҷӯӣ?",
            })}
            aria-label={p({ ru: "Поиск темы", kk: "Тақырыпты іздеу", tg: "Ҷустуҷӯи мавзӯъ" })}
          />
          {search && (
            <button
              aria-label={p({ ru: "Очистить поиск", kk: "Тазалау", tg: "Тоза кардан" })}
              onClick={() => setSearch("")}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        <label className="grade-select">
          <span>{p({ ru: "Класс", kk: "Сынып", tg: "Синф" })}</span>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            aria-label={p({ ru: "Выбери класс", kk: "Сыныпты таңда", tg: "Синфро интихоб кун" })}
          >
            <option value="all">
              {p({ ru: "Все классы", kk: "Барлығы", tg: "Ҳамаи синфҳо" })}
            </option>
            {[5, 6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>
                {g} {p({ ru: "класс", kk: "сынып", tg: "синф" })}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="catalog-filters">
        <div className="filter-tabs">
          {categories.map((c) => (
            <button
              key={c.id}
              className={category === c.id ? "active" : ""}
              aria-pressed={category === c.id}
              onClick={() => setCategory(c.id)}
            >
              {c[lang]}
            </button>
          ))}
        </div>
        <label className="new-toggle">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => setOnlyNew(e.target.checked)}
          />
          {p({ ru: "Только новые", kk: "Тек жаңа", tg: "Танҳо навҳо" })}
        </label>
      </div>

      <div className="catalog-summary" aria-live="polite">
        {p({
          ru: `Тем для исследования: ${lessons.length}`,
          kk: `Қолжетімді тақырыптар: ${lessons.length}`,
          tg: `Мавзӯъҳои дастрас: ${lessons.length}`,
        })}
      </div>

      {lessons.length ? (
        <div className="lesson-grid catalog-grid">
          {lessons.map((l) => (
            <LessonCard key={l.id} lesson={l} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="search" size={36} />
          <h2>
            {p({
              ru: "Такой темы пока нет",
              kk: "Әзірге мұндай тақырып жоқ",
              tg: "Чунин мавзӯъ ҳоло нест",
            })}
          </h2>
          <p>
            {p({
              ru: "Попробуй другой запрос или спроси напрямую у AI-ментора.",
              kk: "Іздеуді өзгертіп көр немесе тікелей AI-тәлімгерден сұра.",
              tg: "Ҷустуҷӯро иваз кун ё мустақиман аз AI-устод пурс.",
            })}
          </p>
          <button
            className="button primary"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setGrade("all");
              setOnlyNew(false);
            }}
          >
            {p({
              ru: "Показать все темы",
              kk: "Барлық тақырыптарды көрсету",
              tg: "Нишон додани ҳамаи мавзӯъҳо",
            })}
          </button>
        </div>
      )}

      <section className="catalog-help">
        <div className="action-icon tone-blue">
          <Icon name="chat" size={25} />
        </div>
        <div>
          <h2>
            {p({
              ru: "А если у тебя своя задача?",
              kk: "Өз тапсырмаң бар ма?",
              tg: "Масъалаи худатро дорӣ?",
            })}
          </h2>
          <p>
            {p({
              ru: "Напиши Mento, пришли фото задачи или загрузи PDF-учебник в свой чат.",
              kk: "Mento-ға жаз, фото жібер немесе чатыңа PDF-оқулығын жүкте.",
              tg: "Ба Mento навис, акси масъаларо фирист ё китоби PDF-ро ба чат бор кун.",
            })}
          </p>
        </div>
        <Link href="/chat" className="button primary">
          {p({ ru: "Спросить Mento", kk: "Mento-дан сұрау", tg: "Аз Mento пурсидан" })}
          <Icon name="arrow" size={18} />
        </Link>
      </section>
    </div>
  );
}
