"use client";
import Link from "next/link";
import { useLang } from "./LanguageProvider";
import { useLearning } from "./LearningProvider";
import { pick } from "@/lib/i18n";
import Icon from "./Icon";
import type { Lesson } from "@/lib/lessons";

export default function LessonCard({ lesson }: { lesson: Lesson }) {
  const { lang } = useLang();
  const { local } = useLearning();
  const done = local.records.some(
    (r) => r.lessonId === lesson.id && r.score === r.total,
  );
  return (
    <Link
      href={`/practice?lesson=${lesson.id}`}
      className={`lesson-card tone-${lesson.color} ${done ? "lesson-done" : ""}`}
    >
      <div className="lesson-card-top">
        <span className="lesson-symbol">{lesson.symbol}</span>
        {done ? (
          <span className="done-badge">
            <Icon name="check" size={14} />
            {pick(lang, { ru: "Пройдено", kk: "Өтілді", tg: "Гузаштааст" })}
          </span>
        ) : (
          <span className="lesson-meta">
            {lesson.category[lang]} · {lesson.minutes}{" "}
            {pick(lang, { ru: "мин", kk: "мин", tg: "дақ" })}
          </span>
        )}
      </div>
      <h3>{lesson.title[lang]}</h3>
      <p>{lesson.description[lang]}</p>
      <div className="lesson-card-bottom">
        <span>
          {lesson.grades[0]}–{lesson.grades[lesson.grades.length - 1]}{" "}
          {pick(lang, { ru: "класс", kk: "сынып", tg: "синф" })}
        </span>
        <span className="lesson-go">
          <Icon name="arrow" size={16} />
        </span>
      </div>
    </Link>
  );
}
