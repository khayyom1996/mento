import type { Notification, Topic } from "./types";

export const SUBJECTS = [
  "Математика",
  "Алгебра",
  "Геометрия",
  "Физика",
  "Химия",
  "Биология",
  "История Казахстана",
  "Английский",
  "Казахский",
  "Русский",
];

export const STARTER_TOPICS: { id: string; name: string }[] = [
  { id: "fractions", name: "Дроби" },
  { id: "percents", name: "Проценты" },
  { id: "equations", name: "Уравнения" },
  { id: "geometry-angles", name: "Геометрия: углы" },
];

/** Демо-данные для дашборда родителя (пока нет реальной БД) */
export const demoTopics: Topic[] = [
  { id: "fractions", name: "Дроби", subject: "Математика", grade: "6 класс", status: "mastered", attempts: 12, hintsUsed: 4 },
  { id: "percents", name: "Проценты", subject: "Математика", grade: "6 класс", status: "in_progress", attempts: 9, hintsUsed: 3 },
  { id: "equations", name: "Уравнения", subject: "Математика", grade: "6 класс", status: "stuck", attempts: 7, hintsUsed: 6 },
  { id: "geometry-angles", name: "Геометрия: углы", subject: "Геометрия", grade: "6 класс", status: "not_started", attempts: 0, hintsUsed: 0 },
];

export const demoNotifications: Notification[] = [
  { id: "n1", kind: "milestone", text: "🎉 Арман освоил тему «Дроби»: 8 из 8 задач с пониманием", time: "сегодня, 18:40" },
  { id: "n2", kind: "stuck", text: "Арман третий раз спотыкается на теме «Уравнения» — стоит вернуться", time: "вчера, 20:12" },
  { id: "n3", kind: "inactive", text: "Арман не занимался 2 дня — может, мягко напомнить?", time: "2 дня назад" },
  { id: "n4", kind: "cheating", text: "Арман 3 раза просил готовый ответ — ментор перенаправил. Важно: он дошёл сам", time: "3 дня назад" },
];
