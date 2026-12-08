"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_LANG, translate, type Lang } from "@/lib/i18n";

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<LangCtx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mentor-lang");
      if (saved === "ru" || saved === "kk" || saved === "tg") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      /* Storage may be disabled by the browser. */
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("mentor-lang", l);
    } catch {
      /* Keep the in-memory selection. */
    }
    document.documentElement.lang = l;
  };

  const t = (key: string, vars?: Record<string, string | number>) =>
    translate(lang, key, vars);

  const value = useMemo(() => ({ lang, setLang, t }), [lang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
}
