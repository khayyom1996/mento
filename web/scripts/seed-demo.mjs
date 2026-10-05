// Создаёт демо-ученика со всеми ачивками и прогрессом.
// Запуск: cd web && node scripts/seed-demo.mjs
import { readFileSync } from "fs";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const match = env.match(/DATABASE_URL="?([^"\n]+)"?/);
if (!match) throw new Error("DATABASE_URL не найден в web/.env");
const connectionString = match[1].split("?")[0];

const client = new pg.Client({ connectionString });
await client.connect();

const now = new Date();
const today = now.toISOString().slice(0, 10);

// --- родитель ---
const parentEmail = "demo.parent@mentor.kz";
let parentId;
const existingParent = await client.query('SELECT id FROM "User" WHERE email=$1', [parentEmail]);
if (existingParent.rows.length) {
  parentId = existingParent.rows[0].id;
} else {
  parentId = crypto.randomUUID();
  const passwordHash = await bcrypt.hash("demo1234", 10);
  await client.query(
    'INSERT INTO "User" (id,email,name,"passwordHash","createdAt") VALUES ($1,$2,$3,$4,$5)',
    [parentId, parentEmail, "Демо-родитель", passwordHash, now],
  );
}

// --- ученик (пересоздаём) ---
const familyCode = "MENTOR-DEMO";
await client.query('DELETE FROM "Child" WHERE "familyCode"=$1', [familyCode]);

const childId = crypto.randomUUID();
const pinHash = await bcrypt.hash("1111", 10);
await client.query(
  'INSERT INTO "Child" (id,name,grade,"familyCode","pinHash","parentId","createdAt") VALUES ($1,$2,$3,$4,$5,$6,$7)',
  [childId, "Алия", "6", familyCode, pinHash, parentId, now],
);

// --- лес: всё прокачано (все 12 ачивок) ---
const mastered = [
  "fractions",
  "percents",
  "equations",
  "geometry-angles",
  "decimals",
  "ratios",
  "negatives",
  "powers",
  "area",
  "volume",
  "statistics",
  "probability",
];
const ownedHats = ["cap", "flower", "star", "tophat", "grad", "crown"];
await client.query(
  'INSERT INTO "Forest" (id,"childId",xp,streak,"lastActiveDate","masteredTopics",coins,"petEmoji","petHat","ownedHats",avatar,color,combo,"questDone",onboarded,nickname) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)',
  [
    crypto.randomUUID(),
    childId,
    720, // XP → ранг «Легенда» + ачивки 100/500
    21, // стрик → ачивки 3/7/14
    today,
    mastered, // 12 тем → ачивки 1/5/10
    480, // монеты → ачивка «Богач»
    "🦄",
    "crown", // надета корона
    ownedHats, // ачивка «Модник»
    "🦸",
    "emerald",
    7, // комбо → ачивки x3/x5
    today, // квест дня выполнен
    true, // онбординг пройден
    "Алия-звезда",
  ],
);

// --- чаты и прогресс ---
const chats = [
  {
    subject: "math",
    grade: "6",
    topics: [
      ["fractions", "mastered"],
      ["percents", "mastered"],
      ["equations", "mastered"],
      ["geometry-angles", "in_progress"],
    ],
  },
  {
    subject: "math",
    grade: "5",
    topics: [
      ["fractions", "mastered"],
      ["percents", "mastered"],
      ["equations", "mastered"],
      ["geometry-angles", "mastered"],
    ],
  },
];

let firstChatId = null;
for (const ch of chats) {
  const chatId = crypto.randomUUID();
  if (!firstChatId) firstChatId = chatId;
  await client.query(
    'INSERT INTO "Chat" (id,title,subject,grade,"childId","createdAt") VALUES ($1,$2,$3,$4,$5,$6)',
    [chatId, `${ch.subject}-${ch.grade}`, ch.subject, ch.grade, childId, now],
  );
  for (const [topicId, status] of ch.topics) {
    await client.query(
      'INSERT INTO "Progress" (id,"chatId","topicId","topicName",status,attempts,hints,xp,"updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [crypto.randomUUID(), chatId, topicId, `topic.${topicId}`, status, 5, 1, 0, now],
    );
  }
}

// --- пара сообщений для истории ---
const messages = [
  ["user", "Сколько будет 25% от 200?"],
  ["assistant", "А как ты думаешь, что значит «25%»? 🤔"],
  ["user", "Это четверть! Значит 200 ÷ 4 = 50"],
  ["assistant", "Верно! 🎉 Тема «Проценты» освоена"],
];
for (const [role, content] of messages) {
  await client.query(
    'INSERT INTO "Message" (id,"chatId",role,content,"createdAt") VALUES ($1,$2,$3,$4,$5)',
    [crypto.randomUUID(), firstChatId, role, content, now],
  );
}

console.log("✅ Демо-ученик создан");
console.log("   Родитель:  demo.parent@mentor.kz / demo1234");
console.log("   Ученик:    код MENTOR-DEMO, PIN 1111");
console.log("   XP 720 · стрик 21 · монет 480 · комбо 7 · 12 тем · 6 шапок");

await client.end();
