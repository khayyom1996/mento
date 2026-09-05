export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  /** data URL (base64) — фото задачи, опционально */
  image?: string;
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
