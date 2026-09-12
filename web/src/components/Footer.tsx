"use client";

import { useLang } from "./LanguageProvider";

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
      {t("footer", { year: new Date().getFullYear() })}
    </footer>
  );
}
