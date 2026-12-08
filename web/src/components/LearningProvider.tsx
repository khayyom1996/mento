"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type StudentUser = {
  id: string;
  name: string;
  role: "parent" | "child";
  grade?: string;
  email?: string;
};

export type PracticeRecord = {
  lessonId: string;
  score: number;
  total: number;
  date: string;
  seconds: number;
};

type LocalProgress = { records: PracticeRecord[]; goal: number };

type Learning = {
  user: StudentUser | null;
  ready: boolean;
  local: LocalProgress;
  storageAvailable: boolean;
  refresh: () => Promise<void>;
  complete: (
    lessonId: string,
    score: number,
    total: number,
    seconds: number,
  ) => void;
  setGoal: (n: number) => void;
};

const Context = createContext<Learning | null>(null);
const empty: LocalProgress = { records: [], goal: 10 };

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function LearningProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [ready, setReady] = useState(false);
  const [local, setLocal] = useState<LocalProgress>(empty);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const storageKey = `mento-practice-v1:${user?.id ?? "guest"}`;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) throw new Error("Session unavailable");
      const data = await response.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!ready) return;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || "null");
      const records = Array.isArray(parsed?.records)
        ? parsed.records.filter(
            (r: PracticeRecord) =>
              typeof r.lessonId === "string" &&
              Number.isFinite(r.score) &&
              Number.isFinite(r.total) &&
              r.score >= 0 &&
              r.total > 0 &&
              r.score <= r.total &&
              /^\d{4}-\d{2}-\d{2}$/.test(r.date),
          )
        : [];
      setLocal({
        records,
        goal: [5, 10, 15].includes(parsed?.goal) ? parsed.goal : 10,
      });
    } catch {
      setLocal(empty);
      setStorageAvailable(false);
    }
  }, [storageKey, ready]);

  function save(next: LocalProgress) {
    setLocal(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setStorageAvailable(false);
    }
  }

  function complete(
    lessonId: string,
    score: number,
    total: number,
    seconds: number,
  ) {
    const date = localDate();
    const prior = local.records.find(
      (r) => r.lessonId === lessonId && r.date === date,
    );
    save({
      ...local,
      records: [
        ...local.records.filter(
          (r) => !(r.lessonId === lessonId && r.date === date),
        ),
        {
          lessonId,
          score: Math.max(prior?.score ?? 0, score),
          total,
          date,
          seconds: Math.min(
            86400,
            (Number(prior?.seconds) || 0) + Math.max(0, seconds),
          ),
        },
      ].slice(-365),
    });
  }

  return (
    <Context.Provider
      value={{
        user,
        ready,
        local,
        storageAvailable,
        refresh,
        complete,
        setGoal: (goal) => save({ ...local, goal }),
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useLearning() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("LearningProvider missing");
  return ctx;
}
