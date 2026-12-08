import { FieldValue } from "firebase-admin/firestore";
import { firebaseAdminConfigured, getAdminDb } from "./firebase-admin";
import { findTemplate } from "./subjects";
import { MASTERY_STEPS_REQUIRED, type MentorMeta } from "./mentor";
import type { TopicProgress, TopicStatus } from "./types";

export interface ChildDoc {
  id: string;
  name: string;
  grade: string;
  familyCode: string;
  parentId: string;
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  combo: number;
  masteredTopics: string[];
  createdAt: string;
}

export interface ChatDoc {
  id: string;
  title: string;
  subject: string;
  grade: string;
  childId: string;
  bookName: string | null;
  bookText: string | null;
  progress: TopicProgress[];
  createdAt: string;
}

export interface MessageDoc {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

type StoredProgressMap = Record<
  string,
  {
    topicId: string;
    topicName: string;
    status: TopicStatus;
    attempts: number;
    hints: number;
    xp: number;
    updatedAt: string;
  }
>;

function mapProgressToArray(chatId: string, progressMap: StoredProgressMap | undefined): TopicProgress[] {
  if (!progressMap || typeof progressMap !== "object") return [];
  return Object.values(progressMap).map((p) => ({
    id: `${chatId}_${p.topicId}`,
    chatId,
    topicId: p.topicId,
    topicName: p.topicName,
    status: p.status ?? "not_started",
    attempts: Number(p.attempts) || 0,
    hints: Number(p.hints) || 0,
    xp: Number(p.xp) || 0,
    updatedAt: p.updatedAt,
  }));
}

function docToChat(id: string, data: FirebaseFirestore.DocumentData): ChatDoc {
  return {
    id,
    title: String(data.title ?? ""),
    subject: String(data.subject ?? ""),
    grade: String(data.grade ?? ""),
    childId: String(data.childId ?? ""),
    bookName: data.bookName ? String(data.bookName) : null,
    bookText: data.bookText ? String(data.bookText) : null,
    progress: mapProgressToArray(id, data.progress as StoredProgressMap | undefined),
    createdAt: String(data.createdAt ?? ""),
  };
}

// --- ученики ---

export async function getChild(childId: string): Promise<ChildDoc | null> {
  if (!firebaseAdminConfigured()) return null;
  const snap = await getAdminDb().collection("children").doc(childId).get();
  if (!snap.exists) return null;
  const d = snap.data()!;
  return {
    id: snap.id,
    name: String(d.name ?? ""),
    grade: String(d.grade ?? ""),
    familyCode: String(d.familyCode ?? ""),
    parentId: String(d.parentId ?? ""),
    xp: Number(d.xp) || 0,
    streak: Number(d.streak) || 0,
    lastActiveDate: d.lastActiveDate ? String(d.lastActiveDate) : null,
    combo: Number(d.combo) || 0,
    masteredTopics: Array.isArray(d.masteredTopics) ? d.masteredTopics.map(String) : [],
    createdAt: String(d.createdAt ?? ""),
  };
}

export async function getParentChildrenWithOverview(parentId: string) {
  if (!firebaseAdminConfigured()) return [];
  const db = getAdminDb();
  const childSnap = await db.collection("children").where("parentId", "==", parentId).get();

  const children = childSnap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        name: String(d.name ?? ""),
        grade: String(d.grade ?? ""),
        familyCode: String(d.familyCode ?? ""),
        createdAt: String(d.createdAt ?? ""),
        forest: {
          xp: Number(d.xp) || 0,
          streak: Number(d.streak) || 0,
          masteredTopics: Array.isArray(d.masteredTopics) ? d.masteredTopics.map(String) : [],
        },
      };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return Promise.all(
    children.map(async (child) => {
      const chats = await getChildChats(child.id);
      return {
        ...child,
        chats: chats.map((c) => ({
          id: c.id,
          subject: c.subject,
          grade: c.grade,
          bookName: c.bookName,
          progress: c.progress,
        })),
      };
    }),
  );
}

// --- чаты ---

export async function getChildChats(childId: string): Promise<ChatDoc[]> {
  if (!firebaseAdminConfigured()) return [];
  const snap = await getAdminDb().collection("chats").where("childId", "==", childId).get();
  return snap.docs
    .map((d) => docToChat(d.id, d.data()))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createChat(childId: string, subject: string, grade: string): Promise<ChatDoc> {
  const template = findTemplate(subject, grade);
  if (!template) throw new Error("UNKNOWN_TEMPLATE");

  const now = new Date().toISOString();
  const progress: StoredProgressMap = {};
  for (const t of template.topics) {
    progress[t.id] = {
      topicId: t.id,
      topicName: t.key,
      status: "not_started",
      attempts: 0,
      hints: 0,
      xp: 0,
      updatedAt: now,
    };
  }

  const ref = await getAdminDb().collection("chats").add({
    title: `${subject}-${grade}`,
    subject,
    grade,
    childId,
    bookName: null,
    bookText: null,
    progress,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: ref.id,
    title: `${subject}-${grade}`,
    subject,
    grade,
    childId,
    bookName: null,
    bookText: null,
    progress: mapProgressToArray(ref.id, progress),
    createdAt: now,
  };
}

export async function getChat(chatId: string): Promise<ChatDoc | null> {
  if (!firebaseAdminConfigured()) return null;
  const snap = await getAdminDb().collection("chats").doc(chatId).get();
  if (!snap.exists) return null;
  return docToChat(snap.id, snap.data()!);
}

export async function getChatDetail(chatId: string) {
  const chat = await getChat(chatId);
  if (!chat) return null;

  const msgSnap = await getAdminDb()
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(100)
    .get();

  const messages: MessageDoc[] = msgSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      chatId,
      role: data.role === "assistant" ? "assistant" : "user",
      content: String(data.content ?? ""),
      createdAt: String(data.createdAt ?? ""),
    };
  });

  return { ...chat, messages };
}

/** Последние N сообщений из Firestore (серверный источник правды для контекста LLM). */
export async function getRecentMessages(chatId: string, take = 20): Promise<MessageDoc[]> {
  const snap = await getAdminDb()
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .orderBy("createdAt", "desc")
    .limit(take)
    .get();

  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        chatId,
        role: (data.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
        content: String(data.content ?? ""),
        createdAt: String(data.createdAt ?? ""),
      };
    })
    .reverse();
}

export async function getTopicProgress(chatId: string, topicId?: string): Promise<TopicProgress | null> {
  if (!topicId) return null;
  const chat = await getChat(chatId);
  return chat?.progress.find((p) => p.topicId === topicId) ?? null;
}

// --- сообщения ---

export async function addMessage(chatId: string, role: "user" | "assistant", content: string) {
  const now = new Date().toISOString();
  const ref = await getAdminDb()
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .add({ role, content, createdAt: now });
  return { id: ref.id, chatId, role, content, createdAt: now };
}

// --- книга ---

export async function setBook(chatId: string, fileName: string, text: string) {
  // Лимит документа Firestore — 1 MiB, поэтому аккуратно ограничиваем текстовый слой до 450k символов
  const safeText = text.slice(0, 450_000);
  await getAdminDb().collection("chats").doc(chatId).update({
    bookName: fileName,
    bookText: safeText,
    updatedAt: new Date().toISOString(),
  });
}

// --- прогресс обучения ---

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayStr(): string {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

export async function applyMentorOutcome(
  childId: string,
  chatId: string,
  topicId: string | undefined,
  meta: MentorMeta,
) {
  const db = getAdminDb();
  const child = await getChild(childId);
  if (!child) return { masteredNow: false, masterySteps: 0, xpGain: 0 };

  let streak = child.streak;
  if (child.lastActiveDate !== todayStr()) {
    streak = child.lastActiveDate === yesterdayStr() ? streak + 1 : 1;
  }

  let xpGain = 1;
  let nextCombo = child.combo;
  let masteredNow = false;
  let masterySteps = 0;
  let newMasteredTopic: string | null = null;

  if (meta.understood) {
    xpGain += 10;
    nextCombo = child.combo + 1;
  } else if (meta.stuck) {
    nextCombo = 0;
  }

  if (topicId) {
    const chatRef = db.collection("chats").doc(chatId);
    const chatSnap = await chatRef.get();
    const progressMap = (chatSnap.data()?.progress ?? {}) as StoredProgressMap;
    const prev = progressMap[topicId] ?? {
      topicId,
      topicName: `topic.${topicId}`,
      status: "in_progress" as TopicStatus,
      attempts: 0,
      hints: 0,
      xp: 0,
      updatedAt: new Date().toISOString(),
    };

    const nextXp = meta.understood ? Math.min(MASTERY_STEPS_REQUIRED * 10, prev.xp + 10) : prev.xp;
    const nextHints = meta.hint ? prev.hints + 1 : prev.hints;
    const nextAttempts = prev.attempts + 1;
    masterySteps = Math.floor(nextXp / 10);

    let nextStatus: TopicStatus = prev.status;
    if (prev.status !== "mastered") {
      if (masterySteps >= MASTERY_STEPS_REQUIRED || meta.phase === "mastered") {
        nextStatus = "mastered";
        masteredNow = true;
        xpGain += 20;
        if (!child.masteredTopics.includes(topicId)) {
          newMasteredTopic = topicId;
        }
      } else if (meta.stuck || (nextHints >= 3 && masterySteps === 0)) {
        nextStatus = "stuck";
      } else {
        nextStatus = "in_progress";
      }
    }

    await chatRef.update({
      [`progress.${topicId}`]: {
        topicId,
        topicName: prev.topicName,
        status: nextStatus,
        attempts: nextAttempts,
        hints: nextHints,
        xp: nextStatus === "mastered" ? MASTERY_STEPS_REQUIRED * 10 : nextXp,
        updatedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    });
  }

  const childUpdate: Record<string, unknown> = {
    xp: FieldValue.increment(xpGain),
    streak,
    lastActiveDate: todayStr(),
    combo: nextCombo,
  };
  if (newMasteredTopic) {
    childUpdate.masteredTopics = FieldValue.arrayUnion(newMasteredTopic);
  }
  await db.collection("children").doc(childId).update(childUpdate);

  return { masteredNow, masterySteps, xpGain };
}
