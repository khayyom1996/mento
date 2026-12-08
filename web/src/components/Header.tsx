"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { useLang } from "./LanguageProvider";
import { useLearning } from "./LearningProvider";
import { LANGS, pick } from "@/lib/i18n";
import { getFirebaseClientAuth } from "@/lib/firebase-client";
import Icon from "./Icon";
import Mascot from "./Mascot";

export default function Header() {
  const { lang, setLang } = useLang();
  const { user, refresh } = useLearning();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const nav =
    user?.role === "parent"
      ? [
          {
            href: "/dashboard",
            icon: "user",
            label: p({ ru: "Кабинет родителя", kk: "Ата-ана кабинеті", tg: "Кабинети волидайн" }),
          },
          {
            href: "/chat",
            icon: "chat",
            label: p({ ru: "AI-ментор (демо)", kk: "AI-тәлімгер (демо)", tg: "AI-устод (демо)" }),
            badge: "AI",
          },
          {
            href: "/learn",
            icon: "book",
            label: p({ ru: "Темы и разминка", kk: "Тақырыптар", tg: "Мавзӯъҳо ва машқ" }),
          },
        ]
      : [
          {
            href: "/",
            icon: "home",
            label: p({ ru: "Мой день", kk: "Менің күнім", tg: "Рӯзи ман" }),
          },
          {
            href: "/chat",
            icon: "chat",
            label: p({ ru: "AI-ментор", kk: "AI-тәлімгер", tg: "AI-устод" }),
            badge: "AI",
          },
          {
            href: "/learn",
            icon: "book",
            label: p({ ru: "Изучить темы", kk: "Тақырыптар", tg: "Омӯзиши мавзӯъҳо" }),
          },
        ];

  const active = nav.find((n) => n.href === pathname);

  async function logout() {
    setLogoutError(false);
    try {
      const fbAuth = getFirebaseClientAuth();
      if (fbAuth) await signOut(fbAuth).catch(() => {});
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error();
      await refresh();
      setOpen(false);
      router.push("/");
    } catch {
      setLogoutError(true);
    }
  }

  return (
    <>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label={p({ ru: "Закрыть меню", kk: "Мәзірді жабу", tg: "Пӯшидани меню" })}
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`app-sidebar ${open ? "sidebar-open" : ""}`}>
        <Link
          href={user?.role === "parent" ? "/dashboard" : "/"}
          className="brand"
          onClick={() => setOpen(false)}
          aria-label="Mento.kz"
        >
          <span className="brand-mark">
            m<span>✦</span>
          </span>
          <span>
            mento<span className="brand-dot">.</span>kz
          </span>
        </Link>
        <div className="sidebar-caption">
          {p({
            ru: "AI-МЕНТОР, УЧАЩИЙ ДУМАТЬ",
            kk: "ТҮСІНУГЕ КӨМЕКТЕСЕТІН AI",
            tg: "AI-УСТОД БАРОИ ФАҲМИДАН",
          })}
        </div>
        <nav
          className="side-nav"
          aria-label={p({ ru: "Основная навигация", kk: "Негізгі навигация", tg: "Навигатсияи асосӣ" })}
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={`side-link ${pathname === n.href || (n.href === "/learn" && pathname === "/practice") ? "active" : ""}`}
              aria-current={pathname === n.href ? "page" : undefined}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.badge && <small>{n.badge}</small>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <Mascot />
            <strong>
              {p({
                ru: "Разберём любую тему",
                kk: "Бәрін бірге талдаймыз",
                tg: "Ҳар мавзӯъро мефаҳмем",
              })}
            </strong>
            <p>
              {p({
                ru: "Без списывания — шаг за шагом к пониманию.",
                kk: "Дайын жауап емес — түсінікті қадамдар.",
                tg: "Бе рӯйнавис — қадам ба қадам ба сӯи фаҳмиш.",
              })}
            </p>
            <Link href="/chat" onClick={() => setOpen(false)}>
              {p({ ru: "Открыть ментора", kk: "Тәлімгерге жазу", tg: "Кушодани AI-устод" })}
              <Icon name="arrow" size={16} />
            </Link>
          </div>
          {user?.role !== "parent" && (
            <Link
              href="/dashboard"
              className={`side-link parent-link ${pathname === "/dashboard" ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <Icon name="user" />
              <span>{p({ ru: "Родителям", kk: "Ата-аналарға", tg: "Ба волидайн" })}</span>
              <Icon name="chevron" size={15} />
            </Link>
          )}
          <Link
            href="/about"
            className="sidebar-about"
            onClick={() => setOpen(false)}
          >
            {p({ ru: "О проекте", kk: "Mento туралы", tg: "Дар бораи лоиҳа" })}
            <span>mento.kz</span>
          </Link>
        </div>
      </aside>
      <header className="app-topbar">
        <div className="topbar-title">
          <button
            className="mobile-menu icon-button"
            aria-label={p({ ru: "Меню", kk: "Мәзір", tg: "Меню" })}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon name="menu" />
          </button>
          <span>
            {active?.label ??
              (pathname === "/practice"
                ? p({ ru: "Мини-урок", kk: "Шағын сабақ", tg: "Дарси кӯтоҳ" })
                : pathname === "/dashboard"
                  ? p({ ru: "Кабинет родителя", kk: "Ата-ана кабинеті", tg: "Кабинети волидайн" })
                  : pathname === "/about"
                    ? p({ ru: "О проекте", kk: "Жоба туралы", tg: "Дар бораи лоиҳа" })
                    : "Mento.kz")}
          </span>
          <span className="topbar-divider" />
          <span className="topbar-subtitle">
            {p({
              ru: "Не решает за тебя — помогает понять тему",
              kk: "Есепті шешіп бермейді — түсінуді үйретеді",
              tg: "Ба ҷои ту ҳал намекунад — фаҳмиданро меомӯзонад",
            })}
          </span>
        </div>
        <div className="topbar-actions">
          <div
            className="language-switch"
            aria-label={p({ ru: "Язык", kk: "Тіл", tg: "Забон" })}
          >
            {LANGS.map((l) => (
              <button
                key={l.code}
                aria-pressed={lang === l.code}
                onClick={() => setLang(l.code)}
                className={lang === l.code ? "selected" : ""}
                title={l.label}
              >
                {l.short}
              </button>
            ))}
          </div>
          {user ? (
            <>
              <Link
                href={user.role === "parent" ? "/dashboard" : "/chat"}
                className="user-avatar"
                aria-label={user.name}
                title={user.name}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </Link>
              <button
                onClick={logout}
                className="icon-button logout-button"
                aria-label={p({ ru: "Выйти", kk: "Шығу", tg: "Баромадан" })}
              >
                <Icon name="logout" size={17} />
              </button>
            </>
          ) : (
            <Link href="/login" className="header-login">
              {p({ ru: "Войти", kk: "Кіру", tg: "Ворид" })}
              <Icon name="arrow" size={16} />
            </Link>
          )}
        </div>
      </header>
      {logoutError && (
        <p className="global-notice" role="alert">
          {p({
            ru: "Не удалось выйти. Попробуй ещё раз.",
            kk: "Шығу мүмкін болмады. Қайталап көр.",
            tg: "Баромадан имконнопазир шуд. Дубора кӯшиш кун.",
          })}
        </p>
      )}
    </>
  );
}
