/** Логика геймификации: ранги, ачивки, магазин, ежедневный квест, настроение питомца. */

export interface GameInput {
  xp: number;
  streak: number;
  masteredCount: number;
  combo: number;
  coins: number;
  ownedHats: string[];
  tasksToday: number;
}

// --- ранги ---

export const RANKS = [
  { min: 0, key: "rank.1", emoji: "🌱" },
  { min: 60, key: "rank.2", emoji: "📗" },
  { min: 150, key: "rank.3", emoji: "🧠" },
  { min: 300, key: "rank.4", emoji: "🏅" },
  { min: 600, key: "rank.5", emoji: "👑" },
];

export function rankForXp(xp: number) {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].min) idx = i;
  const cur = RANKS[idx];
  const next = RANKS[idx + 1];
  return { index: idx, key: cur.key, emoji: cur.emoji, min: cur.min, nextMin: next?.min ?? null };
}

// --- ачивки ---

export interface AchievementDef {
  id: string;
  emoji: string;
  titleKey: string;
  descKey: string;
  check: (g: GameInput) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first", emoji: "🌟", titleKey: "ach.first.t", descKey: "ach.first.d", check: (g) => g.masteredCount >= 1 },
  { id: "streak3", emoji: "🔥", titleKey: "ach.streak3.t", descKey: "ach.streak3.d", check: (g) => g.streak >= 3 },
  { id: "streak7", emoji: "🚀", titleKey: "ach.streak7.t", descKey: "ach.streak7.d", check: (g) => g.streak >= 7 },
  { id: "streak14", emoji: "🏆", titleKey: "ach.streak14.t", descKey: "ach.streak14.d", check: (g) => g.streak >= 14 },
  { id: "combo3", emoji: "⚡", titleKey: "ach.combo3.t", descKey: "ach.combo3.d", check: (g) => g.combo >= 3 },
  { id: "combo5", emoji: "💥", titleKey: "ach.combo5.t", descKey: "ach.combo5.d", check: (g) => g.combo >= 5 },
  { id: "master5", emoji: "📚", titleKey: "ach.master5.t", descKey: "ach.master5.d", check: (g) => g.masteredCount >= 5 },
  { id: "master10", emoji: "🎓", titleKey: "ach.master10.t", descKey: "ach.master10.d", check: (g) => g.masteredCount >= 10 },
  { id: "xp100", emoji: "⭐", titleKey: "ach.xp100.t", descKey: "ach.xp100.d", check: (g) => g.xp >= 100 },
  { id: "xp500", emoji: "🌈", titleKey: "ach.xp500.t", descKey: "ach.xp500.d", check: (g) => g.xp >= 500 },
  { id: "rich", emoji: "💰", titleKey: "ach.rich.t", descKey: "ach.rich.d", check: (g) => g.coins >= 100 },
  { id: "shopper", emoji: "🛍️", titleKey: "ach.shopper.t", descKey: "ach.shopper.d", check: (g) => g.ownedHats.length >= 1 },
];

export function achievementsFor(g: GameInput) {
  return ACHIEVEMENTS.map((a) => ({
    id: a.id,
    emoji: a.emoji,
    titleKey: a.titleKey,
    descKey: a.descKey,
    unlocked: a.check(g),
  }));
}

// --- магазин ---

export interface ShopItem {
  id: string;
  emoji: string;
  price: number;
  nameKey: string;
}

export const SHOP: ShopItem[] = [
  { id: "cap", emoji: "🧢", price: 20, nameKey: "shop.cap" },
  { id: "flower", emoji: "🌸", price: 30, nameKey: "shop.flower" },
  { id: "star", emoji: "⭐", price: 50, nameKey: "shop.star" },
  { id: "tophat", emoji: "🎩", price: 70, nameKey: "shop.tophat" },
  { id: "grad", emoji: "🎓", price: 90, nameKey: "shop.grad" },
  { id: "crown", emoji: "👑", price: 150, nameKey: "shop.crown" },
];

export function hatEmoji(id: string | null | undefined): string {
  if (!id) return "";
  return SHOP.find((s) => s.id === id)?.emoji ?? "";
}

// --- питомцы и эмоции ---

export const PETS = ["🦊", "🐰", "🦉", "🐱", "🐼", "🐧", "🦄", "🐢"];
export const AVATARS = ["🦸", "🧑‍🚀", "🧙", "🐯", "🦁", "🐺", "🦖", "🐲"];

export function petMood(streak: number, combo: number, celebrating: boolean): string {
  if (celebrating) return "🥳";
  if (combo >= 3) return "😎";
  if (streak >= 3) return "😄";
  if (streak >= 1) return "🙂";
  return "😴";
}

// --- ежедневный квест ---

export const QUEST_GOAL = 3;

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}
