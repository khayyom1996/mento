import { promises as fs } from "fs";
import path from "path";
import type { AppState, StoredMessage, TopicProgress } from "./types";
import { STARTER_TOPICS } from "./topics";
import { levelForXp } from "./progress";

const DATA_DIR = path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");

interface PersistedState {
  profile: { name: string; grade: string };
  forest: { xp: number; streak: number; lastActiveDate: string; masteredTopics: string[] };
  topics: Record<string, TopicProgress>;
  conversation: StoredMessage[];
  book: { fileName: string | null; chunks: string[]; chars: number };
}

function defaultTopics(): Record<string, TopicProgress> {
  return Object.fromEntries(
    STARTER_TOPICS.map((t) => [
      t.id,
      { id: t.id, name: t.name, status: "not_started" as const, attempts: 0, hints: 0 },
    ]),
  );
}

function defaultState(): PersistedState {
  return {
    profile: { name: "Арман", grade: "6 класс" },
    forest: { xp: 0, streak: 0, lastActiveDate: "", masteredTopics: [] },
    topics: defaultTopics(),
    conversation: [],
    book: { fileName: null, chunks: [], chars: 0 },
  };
}

let state: PersistedState | null = null;
let writeChain: Promise<void> = Promise.resolve();

async function load(): Promise<PersistedState> {
  if (state) return state;
  try {
    const raw = await fs.readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    state = {
      profile: { ...defaultState().profile, ...(parsed.profile ?? {}) },
      forest: { ...defaultState().forest, ...(parsed.forest ?? {}) },
      topics: { ...defaultTopics(), ...(parsed.topics ?? {}) },
      conversation: parsed.conversation ?? [],
      book: { ...defaultState().book, ...(parsed.book ?? {}) },
    };
  } catch {
    state = defaultState();
  }
  return state;
}

function persist(): Promise<void> {
  writeChain = writeChain.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  });
  return writeChain;
}

function touchStreak(s: PersistedState): void {
  const today = new Date().toISOString().slice(0, 10);
  if (s.forest.lastActiveDate === today) return;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  s.forest.streak = s.forest.lastActiveDate === yesterday ? s.forest.streak + 1 : 1;
  s.forest.lastActiveDate = today;
}

// --- публичное API ---

export async function getConversation(): Promise<StoredMessage[]> {
  const s = await load();
  return s.conversation;
}

export async function appendMessages(msgs: StoredMessage[]): Promise<void> {
  const s = await load();
  s.conversation.push(...msgs);
  await persist();
}

export async function recordUserMessage(topicId?: string): Promise<void> {
  const s = await load();
  s.forest.xp += 1;
  touchStreak(s);
  if (topicId && s.topics[topicId]) {
    const t = s.topics[topicId];
    if (t.status === "not_started") t.status = "in_progress";
    t.attempts += 1;
  }
  await persist();
}

export async function recordSolved(topicId?: string): Promise<void> {
  const s = await load();
  s.forest.xp += 10;
  if (topicId && s.topics[topicId]) {
    const t = s.topics[topicId];
    if (t.status !== "mastered") {
      t.status = "mastered";
      if (!s.forest.masteredTopics.includes(topicId)) {
        s.forest.masteredTopics.push(topicId);
      }
      s.forest.xp += 20; // бонус за новую освоенную тему
    }
  }
  await persist();
}

export async function setBook(fileName: string, chunks: string[], chars: number): Promise<void> {
  const s = await load();
  s.book = { fileName, chunks, chars };
  await persist();
}

export async function getBook(): Promise<PersistedState["book"]> {
  const s = await load();
  return s.book;
}

export async function getAppState(): Promise<AppState> {
  const s = await load();
  return {
    profile: s.profile,
    forest: {
      xp: s.forest.xp,
      level: levelForXp(s.forest.xp),
      streak: s.forest.streak,
      masteredTopics: s.forest.masteredTopics,
    },
    topics: Object.values(s.topics),
    book: { fileName: s.book.fileName, chunkCount: s.book.chunks.length, chars: s.book.chars },
  };
}

export async function resetState(): Promise<void> {
  state = defaultState();
  await persist();
}
