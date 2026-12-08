import type { Lang } from "./i18n";
import { pick, subjectName } from "./i18n";

export interface TopicDef {
  id: string;
  key: string;
}

export interface ChatTemplate {
  subject: string;
  grade: string;
  symbol: string;
  topics: TopicDef[];
}

const MATH_5_6_TOPICS: TopicDef[] = [
  { id: "fractions", key: "topic.fractions" },
  { id: "decimals", key: "topic.decimals" },
  { id: "percents", key: "topic.percents" },
  { id: "equations", key: "topic.equations" },
  { id: "geometry-angles", key: "topic.geometry-angles" },
];

const ALGEBRA_TOPICS: TopicDef[] = [
  { id: "linear-equations", key: "topic.linear-equations" },
  { id: "powers-polynomials", key: "topic.powers-polynomials" },
  { id: "quadratic-equations", key: "topic.quadratic-equations" },
  { id: "inequalities", key: "topic.inequalities" },
  { id: "functions", key: "topic.functions" },
];

const GEOMETRY_TOPICS: TopicDef[] = [
  { id: "triangles", key: "topic.triangles" },
  { id: "parallel-lines", key: "topic.parallel-lines" },
  { id: "quadrilaterals", key: "topic.quadrilaterals" },
  { id: "pythagoras", key: "topic.pythagoras" },
  { id: "circle-area", key: "topic.circle-area" },
];

const PHYSICS_TOPICS: TopicDef[] = [
  { id: "kinematics", key: "topic.kinematics" },
  { id: "forces-newton", key: "topic.forces-newton" },
  { id: "work-energy", key: "topic.work-energy" },
  { id: "electricity", key: "topic.electricity" },
];

/** Каталог «предмет + класс» для 5–9 классов. */
export const CHAT_TEMPLATES: ChatTemplate[] = [
  { subject: "math", grade: "5", symbol: "½", topics: MATH_5_6_TOPICS },
  { subject: "math", grade: "6", symbol: "%", topics: MATH_5_6_TOPICS },
  { subject: "algebra", grade: "7", symbol: "x²", topics: ALGEBRA_TOPICS },
  { subject: "algebra", grade: "8", symbol: "√x", topics: ALGEBRA_TOPICS },
  { subject: "algebra", grade: "9", symbol: "f(x)", topics: ALGEBRA_TOPICS },
  { subject: "geometry", grade: "7", symbol: "△", topics: GEOMETRY_TOPICS },
  { subject: "geometry", grade: "8", symbol: "∠", topics: GEOMETRY_TOPICS },
  { subject: "geometry", grade: "9", symbol: "◯", topics: GEOMETRY_TOPICS },
  { subject: "physics", grade: "7", symbol: "F", topics: PHYSICS_TOPICS },
  { subject: "physics", grade: "8", symbol: "Ω", topics: PHYSICS_TOPICS },
  { subject: "physics", grade: "9", symbol: "v", topics: PHYSICS_TOPICS },
];

export function findTemplate(subject: string, grade: string): ChatTemplate | undefined {
  return CHAT_TEMPLATES.find((t) => t.subject === subject && t.grade === grade);
}

export function subjectSymbol(subject: string): string {
  return CHAT_TEMPLATES.find((t) => t.subject === subject)?.symbol ?? "x²";
}

export function chatDisplayTitle(subject: string, grade: string, lang: Lang): string {
  const gradeWord = pick(lang, { ru: "класс", kk: "сынып", tg: "синф" });
  return `${subjectName(lang, subject)} · ${grade} ${gradeWord}`;
}
