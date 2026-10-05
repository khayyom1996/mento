import { prisma } from "./db";
import { findTemplate } from "./subjects";
import { QUEST_GOAL, SHOP } from "./game";

// --- чаты ---

export async function getChildChats(childId: string) {
  return prisma.chat.findMany({
    where: { childId },
    orderBy: { createdAt: "asc" },
    include: {
      progress: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

export async function createChat(childId: string, subject: string, grade: string) {
  const template = findTemplate(subject, grade);
  if (!template) throw new Error("UNKNOWN_TEMPLATE");

  return prisma.chat.create({
    data: {
      title: `${subject}-${grade}`,
      subject,
      grade,
      childId,
      progress: {
        create: template.topics.map((t) => ({ topicId: t.id, topicName: t.key })),
      },
    },
    include: { progress: true },
  });
}

export async function getChat(chatId: string) {
  return prisma.chat.findUnique({ where: { id: chatId } });
}

export async function getChatDetail(chatId: string) {
  return prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      progress: { orderBy: { updatedAt: "desc" } },
    },
  });
}

// --- сообщения ---

export async function addMessage(chatId: string, role: string, content: string) {
  return prisma.message.create({ data: { chatId, role, content } });
}

// --- книга ---

export async function setBook(chatId: string, fileName: string, text: string) {
  return prisma.chat.update({ where: { id: chatId }, data: { bookName: fileName, bookText: text } });
}

// --- лес / прогресс ---

export async function getForest(childId: string) {
  let forest = await prisma.forest.findUnique({ where: { childId } });
  if (!forest) forest = await prisma.forest.create({ data: { childId } });
  return forest;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayStr(): string {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

export async function recordUserMessage(childId: string, chatId: string, topicId?: string) {
  const forest = await getForest(childId);

  let streak = forest.streak;
  if (forest.lastActiveDate !== todayStr()) {
    streak = forest.lastActiveDate === yesterdayStr() ? streak + 1 : 1;
  }
  await prisma.forest.update({
    where: { childId },
    data: { xp: { increment: 1 }, streak, lastActiveDate: todayStr() },
  });

  if (topicId) {
    const p = await prisma.progress.findUnique({
      where: { chatId_topicId: { chatId, topicId } },
    });
    if (p) {
      await prisma.progress.update({
        where: { id: p.id },
        data: {
          attempts: { increment: 1 },
          ...(p.status === "not_started" ? { status: "in_progress" } : {}),
        },
      });
    } else {
      await prisma.progress.create({
        data: { chatId, topicId, topicName: topicId, attempts: 1, status: "in_progress" },
      });
    }
  }
}

export async function recordSolved(childId: string, chatId: string, topicId?: string) {
  const forest = await getForest(childId);
  const combo = forest.combo + 1;

  let xpGain = 10;
  let coinsGain = 5;
  let masteredTopics: string[] | undefined;

  // бонус за комбо (3 / 5 / 10 подряд без ошибок)
  if (combo === 3 || combo === 5 || combo === 10) {
    xpGain += 10;
    coinsGain += 5;
  }

  if (topicId) {
    const p = await prisma.progress.findUnique({
      where: { chatId_topicId: { chatId, topicId } },
    });
    if (p && p.status !== "mastered") {
      await prisma.progress.update({ where: { id: p.id }, data: { status: "mastered" } });
      xpGain += 20; // бонус за новую освоенную тему
      coinsGain += 10;
      if (!forest.masteredTopics.includes(topicId)) {
        masteredTopics = [...forest.masteredTopics, topicId];
      }
    }
  }

  await prisma.forest.update({
    where: { childId },
    data: {
      xp: { increment: xpGain },
      coins: { increment: coinsGain },
      combo,
      ...(masteredTopics ? { masteredTopics } : {}),
    },
  });

  return { combo, xpGain, coinsGain };
}

export async function resetCombo(childId: string) {
  await prisma.forest.update({ where: { childId }, data: { combo: 0 } });
}

export async function tasksToday(childId: string): Promise<number> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const chats = await prisma.chat.findMany({ where: { childId }, select: { id: true } });
  const ids = chats.map((c) => c.id);
  if (!ids.length) return 0;
  return prisma.message.count({
    where: { chatId: { in: ids }, role: "user", createdAt: { gte: start } },
  });
}

export async function completeQuestIfNeeded(childId: string): Promise<boolean> {
  const forest = await getForest(childId);
  const today = todayStr();
  if (forest.questDone === today) return false;
  const n = await tasksToday(childId);
  if (n < QUEST_GOAL) return false;
  await prisma.forest.update({
    where: { childId },
    data: { questDone: today, xp: { increment: 10 }, coins: { increment: 10 } },
  });
  return true;
}

export async function buyHat(childId: string, hatId: string): Promise<{ ok: boolean; error?: string }> {
  const item = SHOP.find((s) => s.id === hatId);
  if (!item) return { ok: false, error: "not_found" };
  const forest = await getForest(childId);
  if (forest.ownedHats.includes(hatId)) return { ok: false, error: "owned" };
  if (forest.coins < item.price) return { ok: false, error: "no_coins" };
  await prisma.forest.update({
    where: { childId },
    data: {
      coins: { decrement: item.price },
      ownedHats: [...forest.ownedHats, hatId],
      petHat: hatId,
    },
  });
  return { ok: true };
}

export async function equipHat(childId: string, hatId: string | null): Promise<{ ok: boolean; error?: string }> {
  if (!hatId) {
    await prisma.forest.update({ where: { childId }, data: { petHat: null } });
    return { ok: true };
  }
  const forest = await getForest(childId);
  if (!forest.ownedHats.includes(hatId)) return { ok: false, error: "not_owned" };
  await prisma.forest.update({ where: { childId }, data: { petHat: hatId } });
  return { ok: true };
}

export async function updateProfile(
  childId: string,
  data: { avatar?: string; color?: string; nickname?: string },
): Promise<void> {
  const patch: Record<string, string> = {};
  if (data.avatar !== undefined) patch.avatar = data.avatar;
  if (data.color !== undefined) patch.color = data.color;
  if (data.nickname !== undefined) patch.nickname = data.nickname;
  if (Object.keys(patch).length) {
    await prisma.forest.update({ where: { childId }, data: patch });
  }
}

export async function onboardChild(childId: string, petEmoji: string, avatar: string): Promise<void> {
  await prisma.forest.update({
    where: { childId },
    data: { petEmoji, avatar, onboarded: true },
  });
}
