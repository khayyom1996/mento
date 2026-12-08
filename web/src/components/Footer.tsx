"use client";
import Link from "next/link";
import Icon from "./Icon";
import { useLang } from "./LanguageProvider";
import { pick } from "@/lib/i18n";

export default function Footer() {
  const { lang } = useLang();
  return (
    <footer className="app-footer">
      <span>© {new Date().getFullYear()} Mento.kz</span>
      <span>
        {pick(lang, {
          ru: "Не только для оценки. Для понимания.",
          kk: "Баға үшін ғана емес. Түсіну үшін.",
          tg: "На танҳо барои баҳо. Барои фаҳмидан.",
        })}
      </span>
      <Link href="/about">
        {pick(lang, { ru: "О проекте", kk: "Жоба туралы", tg: "Дар бораи лоиҳа" })}{" "}
        <Icon name="arrow" size={12} className="inline-art" />
      </Link>
    </footer>
  );
}
