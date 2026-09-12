import { prisma } from "./db";
import { findTemplate } from "./subjects";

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
  let xpGain = 10;
  let masteredTopics: string[] | undefined;

  if (topicId) {
    const p = await prisma.progress.findUnique({
      where: { chatId_topicId: { chatId, topicId } },
    });
    if (p && p.status !== "mastered") {
      await prisma.progress.update({ where: { id: p.id }, data: { status: "mastered" } });
      xpGain = 30; // 10 за решение + 20 за новую освоенную тему
      const forest = await getForest(childId);
      if (!forest.masteredTopics.includes(topicId)) {
        masteredTopics = [...forest.masteredTopics, topicId];
      }
    }
  }

  await prisma.forest.update({
    where: { childId },
    data: { xp: { increment: xpGain }, ...(masteredTopics ? { masteredTopics } : {}) },
  });
}
