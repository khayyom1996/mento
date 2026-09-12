/** Геймификация: лес, который растёт по мере прогресса ученика. */

export const FOREST_ANIMALS = [
  "🦊",
  "🐰",
  "🦉",
  "🦌",
  "🐿️",
  "🦔",
  "🦜",
  "🦋",
  "🌲",
  "🍄",
  "🌻",
  "🐝",
];

/** Уровень растёт каждые 60 XP. */
export function levelForXp(xp: number): number {
  return Math.floor(xp / 60) + 1;
}

/** XP, при котором открывается следующий уровень. */
export function xpForNextLevel(xp: number): number {
  return levelForXp(xp) * 60;
}

/** Сколько животных открыто: по одной за освоенную тему + бонусы за XP. */
export function unlockedCount(masteredCount: number, xp: number): number {
  return Math.min(FOREST_ANIMALS.length, masteredCount + Math.floor(xp / 120));
}
