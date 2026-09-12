import type { Lang } from "./i18n";
import { subjectName } from "./i18n";

export interface TopicDef {
  id: string;
  key: string;
}

export interface ChatTemplate {
  subject: string;
  grade: string;
  topics: TopicDef[];
}

const MATH_TOPICS: TopicDef[] = [
  { id: "fractions", key: "topic.fractions" },
  { id: "percents", key: "topic.percents" },
  { id: "equations", key: "topic.equations" },
  { id: "geometry-angles", key: "topic.geometry-angles" },
];

/** Каталог «предмет + класс», по которому создаются чаты. MVP: математика 5–6 класс. */
export const CHAT_TEMPLATES: ChatTemplate[] = [
  { subject: "math", grade: "6", topics: MATH_TOPICS },
  { subject: "math", grade: "5", topics: MATH_TOPICS },
];

export function findTemplate(subject: string, grade: string): ChatTemplate | undefined {
  return CHAT_TEMPLATES.find((t) => t.subject === subject && t.grade === grade);
}

export function chatDisplayTitle(subject: string, grade: string, lang: Lang): string {
  return `${subjectName(lang, subject)} · ${grade} ${lang === "kk" ? "сынып" : "класс"}`;
}
