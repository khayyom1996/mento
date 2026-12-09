export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  /** data URL (base64) — фото задачи, опционально */
  image?: string;
  /** data URL (base64) — голосовое сообщение ученика (audio/webm, audio/mp4 и т.д.), опционально */
  audio?: string;
}

export type TopicStatus = "mastered" | "in_progress" | "stuck" | "not_started";

export interface Topic {
  id: string;
  name: string;
  subject: string;
  grade: string;
  status: TopicStatus;
  attempts: number;
  hintsUsed: number;
}

export interface Notification {
  id: string;
  kind: "inactive" | "milestone" | "stuck" | "cheating" | "digest";
  text: string;
  time: string;
}

// --- прогресс / лес / состояние приложения ---

export interface TopicProgress {
  id: string;
  chatId: string;
  topicId: string;
  topicName: string;
  status: TopicStatus;
  attempts: number;
  hints: number;
  xp: number;
  updatedAt?: string;
}

export interface ForestState {
  xp: number;
  level: number;
  streak: number;
  masteredTopics: string[];
}

export interface BookInfo {
  fileName: string | null;
  chunkCount: number;
  chars: number;
}

export interface AppState {
  profile: { name: string; grade: string };
  forest: ForestState;
  topics: TopicProgress[];
  book: BookInfo;
}

export interface StoredMessage {
  role: "user" | "assistant";
  content: string;
  ts: string;
}
