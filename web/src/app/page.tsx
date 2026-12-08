"use client";

import Link from "next/link";
import { useRef } from "react";
import { useLang } from "@/components/LanguageProvider";
import { localDate, useLearning } from "@/components/LearningProvider";
import { pick } from "@/lib/i18n";
import Icon from "@/components/Icon";
import Mascot from "@/components/Mascot";
import LessonCard from "@/components/LessonCard";
import { LESSONS } from "@/lib/lessons";

export default function Home() {
  const { lang } = useLang();
  const { user, local, storageAvailable, setGoal } = useLearning();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  const goalDialog = useRef<HTMLDialogElement>(null);

  const today = localDate();
  const todayRecords = local.records.filter((r) => r.date === today);
  const seconds = todayRecords.reduce((n, r) => n + (Number(r.seconds) || 0), 0);
  const minutes = Math.floor(seconds / 60);
  const percent = Math.min(100, Math.floor((seconds / (local.goal * 60)) * 100));

  const completed = new Set(
    local.records
      .filter((r) => r.score === r.total && LESSONS.some((l) => l.id === r.lessonId))
      .map((r) => r.lessonId),
  );
  const next = LESSONS.find((l) => !completed.has(l.id)) ?? LESSONS[0];
  const challengeStart = 2 + (Math.floor(Date.parse(`${today}T12:00:00Z`) / 86400000) % 7);

  const weekLabels = p({
    ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    kk: ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"],
    tg: ["Дш", "Сш", "Чш", "Пш", "Ҷм", "Шб", "Як"],
  });

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    const monday = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - monday + i);
    return { date: localDate(d), label: weekLabels[i] };
  });

  const steps = [
    {
      icon: "chat",
      title: p({
        ru: "Разбери тему с AI-ментором",
        kk: "AI-тәлімгермен тақырыпты талда",
        tg: "Мавзӯъро бо AI-устод фаҳм",
      }),
      sub: p({
        ru: "Пошагово и без списывания",
        kk: "Қарапайым сөзбен, дайын жауапсыз",
        tg: "Қадам ба қадам ва бе рӯйнавис",
      }),
      href: "/chat?mode=explain",
      done: false,
      tag: "AI",
    },
    {
      icon: "book",
      title: p({
        ru: "Закрепи в мини-уроке",
        kk: "Шағын сабақта бекіт",
        tg: "Дар дарси кӯтоҳ мустаҳкам кун",
      }),
      sub: `${p({ ru: "Следующая тема", kk: "Келесі тақырып", tg: "Мавзӯи навбатӣ" })}: ${next.title[lang]}`,
      href: `/practice?lesson=${next.id}`,
      done: todayRecords.some(
        (r) => r.lessonId !== "logic" && !r.lessonId.startsWith("daily-"),
      ),
      tag: p({ ru: "5 мин", kk: "5 мин", tg: "5 дақ" }),
    },
    {
      icon: "bolt",
      title: p({
        ru: "Логическая разминка дня",
        kk: "Күннің логикалық сынағы",
        tg: "Машқи мантиқии рӯз",
      }),
      sub: p({
        ru: "3 вопроса · новые числа каждый день",
        kk: "3 сұрақ · күн сайын жаңа сандар",
        tg: "3 савол · ҳар рӯз ададҳои нав",
      }),
      href: "/practice?lesson=daily",
      done: todayRecords.some(
        (r) => r.lessonId.startsWith("daily-") || r.lessonId === "logic",
      ),
      tag: p({ ru: "3 мин", kk: "3 мин", tg: "3 дақ" }),
    },
  ];

  return (
    <div className="home-page page-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {p({
              ru: "ПЕРСОНАЛЬНЫЙ AI-МЕНТОР · 5–9 КЛАССЫ",
              kk: "ЖЕКЕ AI-ТӘЛІМГЕР · 5–9 СЫНЫП",
              tg: "AI-УСТОДИ ШАХСӢ · СИНФҲОИ 5–9",
            })}
            <span className="tiny-sun">
              <Icon name="sun" />
            </span>
          </div>
          <h1>
            {user
              ? p({
                  ru: `Привет, ${user.name}!`,
                  kk: `Сәлем, ${user.name}!`,
                  tg: `Салом, ${user.name}!`,
                })
              : p({
                  ru: "Привет, исследователь!",
                  kk: "Сәлем, зерттеуші!",
                  tg: "Салом, донишҷӯ!",
                })}{" "}
            <span className="wave">
              <Icon name="hand" size={32} />
            </span>
          </h1>
          <p>
            {p({
              ru: "Не решаю за тебя — помогаю разобраться так, чтобы ты понял(а) тему сам.",
              kk: "Есепті сен үшін шешпеймін — бірақ өзің түсініп кететіндей көмектесемін.",
              tg: "Ба ҷои ту ҳал намекунам — кӯмак мекунам, ки мавзӯъро худат фаҳмӣ.",
            })}
          </p>
        </div>
        <Link href="/chat" className="level-pill">
          <span className="level-star">✦</span>
          <div>
            <strong>{p({ ru: "AI-ментор", kk: "AI-тәлімгер", tg: "AI-устод" })}</strong>
            <span>{p({ ru: "Начать диалог", kk: "Қазір бастау", tg: "Оғози суҳбат" })}</span>
          </div>
        </Link>
      </div>

      <div className="home-grid">
        <div className="home-primary">
          <section className="welcome-card">
            <div className="welcome-content">
              <span className="hero-kicker">
                <span />
                {p({
                  ru: "ГЛАВНОЕ — ПОНЯТЬ ТЕМУ",
                  kk: "АЛДЫМЕН — ТҮСІНУ",
                  tg: "АСОС — ФАҲМИДАНИ МАВЗӮЪ",
                })}
              </span>
              <h2>
                {lang === "kk" ? (
                  <>
                    Қиын тақырып
                    <br />
                    түсінікті болады<span>.</span>
                  </>
                ) : lang === "tg" ? (
                  <>
                    Мавзӯи душвор
                    <br />
                    фаҳмо мешавад<span>.</span>
                  </>
                ) : (
                  <>
                    Сложная тема станет
                    <br />
                    понятной<span>.</span>
                  </>
                )}
              </h2>
              <p>
                {p({
                  ru: "Выбери тему, напиши задачу или сфотографируй условие — Mento поведёт по шагам и проверит, что ты действительно разобрался.",
                  kk: "Тақырыпты таңда, есепті жаз немесе фотосын жібер — Mento қадамдап жетелеп, түсінгеніңді тексереді.",
                  tg: "Мавзӯъро интихоб кун, масъаларо навис ё акс фирист — Mento қадам ба қадам роҳнамоӣ мекунад.",
                })}
              </p>
              <Link href="/chat?mode=explain" className="button lime">
                {p({
                  ru: "Поговорить с AI-ментором",
                  kk: "AI-тәлімгермен бастау",
                  tg: "Бо AI-устод оғоз кардан",
                })}
                <Icon name="arrow" size={18} />
              </Link>
              <div className="hero-footnote">
                <Icon name="check" size={14} />
                {p({
                  ru: "Можно попробовать без входа · РУС · ҚАЗ · ТОҶ",
                  kk: "Тіркеусіз байқап көруге болады · РУС · ҚАЗ · ТОҶ",
                  tg: "Бе бақайдгирӣ санҷидан мумкин аст · РУС · ҚАЗ · ТОҶ",
                })}
              </div>
            </div>
            <div className="welcome-art">
              <div className="mascot-speech">
                {p({
                  ru: "Разберёмся вместе!",
                  kk: "Бірге түсінеміз!",
                  tg: "Якҷоя мефаҳмем!",
                })}
                <span>✦</span>
              </div>
              <Mascot scene />
            </div>
          </section>

          <div className="quick-actions">
            <Link href="/chat?mode=homework" className="quick-action">
              <span className="action-icon tone-blue">
                <Icon name="chat" size={24} />
              </span>
              <div>
                <h3>
                  {p({
                    ru: "Разобрать домашку",
                    kk: "Үй тапсырмасына көмек",
                    tg: "Ҳалли вазифаи хонагӣ",
                  })}
                </h3>
                <p>
                  {p({
                    ru: "Напиши задачу или пришли фото — разберём шаг за шагом.",
                    kk: "Есепті жаз немесе фото жібер — қадамдап шешеміз.",
                    tg: "Масъаларо навис ё акс фирист — қадам ба қадам мефаҳмем.",
                  })}
                </p>
              </div>
              <Icon name="arrow" size={18} />
            </Link>
            <Link href="/chat?mode=check" className="quick-action">
              <span className="action-icon tone-lilac">
                <Icon name="check" size={24} />
              </span>
              <div>
                <h3>
                  {p({
                    ru: "Проверить мой ход",
                    kk: "Шешімімді тексер",
                    tg: "Санҷидани ҳалли ман",
                  })}
                </h3>
                <p>
                  {p({
                    ru: "Уже попробовал решить? Найдём, где мысль верна, а где сбилась.",
                    kk: "Өзің шешіп көрдің бе? Қай жерде қате барын табайық.",
                    tg: "Аллакай ҳал кардӣ? Мебинем, ки куҷо дуруст ва куҷо хатост.",
                  })}
                </p>
              </div>
              <Icon name="arrow" size={18} />
            </Link>
          </div>

          <section className="daily-plan">
            <div className="section-heading">
              <h2>
                {p({
                  ru: "План занятия на сегодня",
                  kk: "Бүгінгі оқу жоспары",
                  tg: "Нақшаи дарси имрӯза",
                })}
                <span className="count-label">
                  {steps.filter((s) => s.done).length}/3
                </span>
              </h2>
              <span className="muted small">
                {p({ ru: "На сегодня", kk: "Бүгінге", tg: "Барои имрӯз" })}
              </span>
            </div>
            <div className="plan-list">
              {steps.map((s, i) => (
                <Link
                  href={s.href}
                  key={s.href}
                  className={`plan-item ${s.done ? "done" : ""}`}
                >
                  <span className="plan-number">
                    {s.done ? <Icon name="check" size={16} /> : `0${i + 1}`}
                  </span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.sub}</p>
                  </div>
                  <span className={`plan-tag ${i === 0 ? "green-tag" : ""}`}>
                    {s.done ? p({ ru: "Готово", kk: "Дайын", tg: "Тайёр" }) : s.tag}
                  </span>
                  <Icon name="chevron" size={16} />
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="section-heading">
              <div>
                <h2>
                  {p({
                    ru: "Быстрые мини-уроки",
                    kk: "Жылдам шағын сабақтар",
                    tg: "Дарсҳои кӯтоҳи зуд",
                  })}
                </h2>
                <p>
                  {p({
                    ru: "Короткая теория, 3 вопроса и разбор любой ошибки прямо с Mento.",
                    kk: "Қысқа теория, 3 сұрақ және қатені бірден Mento-мен талдау.",
                    tg: "Назарияи кӯтоҳ, 3 савол ва таҳлили ҳар хато бо Mento.",
                  })}
                </p>
              </div>
              <Link href="/learn" className="text-link">
                {p({ ru: "Все темы", kk: "Барлық тақырыптар", tg: "Ҳамаи мавзӯъҳо" })}
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="lesson-grid home-lessons">
              {LESSONS.slice(0, 3).map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          </section>
        </div>

        <aside className="home-secondary">
          <section className="goal-card panel">
            <div className="section-heading">
              <h2>{p({ ru: "Цель на день", kk: "Күннің мақсаты", tg: "Ҳадафи рӯз" })}</h2>
              <button
                className="quiet-button"
                onClick={() => goalDialog.current?.showModal()}
                aria-label={p({
                  ru: "Изменить цель на день",
                  kk: "Мақсатты өзгерту",
                  tg: "Тағйири ҳадафи рӯз",
                })}
              >
                <Icon name="target" size={19} />
              </button>
            </div>
            <div className="goal-ring">
              <svg viewBox="0 0 140 140" aria-hidden="true">
                <circle cx="70" cy="70" r="59" fill="none" stroke="#EFF1F5" strokeWidth="9" />
                <circle
                  cx="70"
                  cy="70"
                  r="59"
                  fill="none"
                  stroke="#5274EF"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${percent * 3.707} 370.7`}
                  transform="rotate(-90 70 70)"
                />
              </svg>
              <div>
                <span className="ring-bolt">ϟ</span>
                <strong>
                  {Math.min(minutes, local.goal)}
                  <span> / {local.goal}</span>
                </strong>
                <small>{p({ ru: "минут учёбы", kk: "минут оқу", tg: "дақиқа дарс" })}</small>
              </div>
            </div>
            <p className="goal-message">
              {percent === 100
                ? p({
                    ru: "Сегодняшняя цель достигнута!",
                    kk: "Бүгінгі мақсатыңа жеттің!",
                    tg: "Ҳадафи имрӯза иҷро шуд!",
                  })
                : p({
                    ru: "Понемногу каждый день — лучший темп",
                    kk: "Асықпай, күн сайын біртіндеп",
                    tg: "Ҳар рӯз кам-кам — беҳтарин суръат",
                  })}
            </p>
            <div className="week-row">
              {week.map((d) => {
                const done = local.records.some((r) => r.date === d.date);
                return (
                  <div
                    key={d.date}
                    className={`${d.date === today ? "today" : ""} ${done ? "day-done" : ""}`}
                  >
                    <span>{d.label}</span>
                    <i>
                      {done ? (
                        <Icon name="check" size={14} />
                      ) : d.date === today ? (
                        <span />
                      ) : (
                        ""
                      )}
                    </i>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="challenge-card">
            <div className="challenge-top">
              <span className="challenge-label">
                <Icon name="bolt" size={14} />
                {p({ ru: "ВЫЗОВ ДНЯ", kk: "КҮННІҢ СЫНАҒЫ", tg: "САНҶИШИ РӮЗ" })}
              </span>
              <span>✧</span>
            </div>
            <h2>
              {p({ ru: "Включи логику", kk: "Логикаңды қос", tg: "Мантиқро фаъол кун" })}{" "}
              <Icon name="arrow" />
            </h2>
            <p>
              {p({
                ru: "3 вопроса. 3 минуты. Одна маленькая победа.",
                kk: "3 сұрақ. 3 минут. Бір кішкентай жеңіс.",
                tg: "3 савол. 3 дақиқа. Як пирӯзии хурд.",
              })}
            </p>
            <div className="number-puzzle">
              <span>{challengeStart}</span>
              <span>{challengeStart * 2}</span>
              <span>{challengeStart * 4}</span>
              <span>?</span>
            </div>
            <Link href="/practice?lesson=daily" className="button dark">
              {p({ ru: "Принимаю вызов", kk: "Сынақты қабылдау", tg: "Қабул мекунам" })}
              <Icon name="arrow" size={17} />
            </Link>
          </section>

          <div className="gentle-note">
            <Icon name="user" size={17} />
            <p>
              {lang === "kk" ? (
                <>
                  Ата-анасыз ба?{" "}
                  <Link href="/dashboard" className="inline-link">
                    Ата-ана кабинетінде
                  </Link>{" "}
                  баланың прогресі мен қиын тақырыптарын көре аласыз.
                </>
              ) : lang === "tg" ? (
                <>
                  Волидайн ҳастед? Дар{" "}
                  <Link href="/dashboard" className="inline-link">
                    кабинети волидайн
                  </Link>{" "}
                  пешравии фарзанд ва мавзӯъҳои душворро мебинед.
                </>
              ) : (
                <>
                  Вы родитель? В{" "}
                  <Link href="/dashboard" className="inline-link">
                    кабинете родителя
                  </Link>{" "}
                  видно, какие темы ребёнок освоил, а где застрял и нужна помощь.
                </>
              )}
              {!storageAvailable && " (Local storage off)"}
            </p>
          </div>
        </aside>
      </div>

      <dialog ref={goalDialog} className="mento-dialog">
        <button
          className="dialog-close"
          aria-label={p({ ru: "Закрыть", kk: "Жабу", tg: "Пӯшидан" })}
          onClick={() => goalDialog.current?.close()}
        >
          <Icon name="close" />
        </button>
        <div className="dialog-symbol">
          <Icon name="target" size={28} />
        </div>
        <h2>
          {p({
            ru: "Твой комфортный темп",
            kk: "Саған ыңғайлы қарқын",
            tg: "Суръати бароҳати ту",
          })}
        </h2>
        <p>
          {p({
            ru: "Главное — регулярность, а не гонка. Цель всегда можно изменить.",
            kk: "Мақсат — асықпай, жүйелі оқу. Кез келген уақытта өзгерте аласың.",
            tg: "Муҳим мунтазамӣ аст, на шитоб. Ҳадафро ҳамеша тағйир додан мумкин аст.",
          })}
        </p>
        <div className="goal-options">
          {[5, 10, 15].map((n) => (
            <button
              key={n}
              className={local.goal === n ? "selected" : ""}
              aria-pressed={local.goal === n}
              onClick={() => setGoal(n)}
            >
              <strong>
                {n} {p({ ru: "мин", kk: "мин", tg: "дақ" })}
              </strong>
              <span>
                {n === 5
                  ? p({ ru: "Лёгкий старт", kk: "Жеңіл бастау", tg: "Оғози сабук" })
                  : n === 10
                    ? p({ ru: "Шаг за шагом", kk: "Біртіндеп", tg: "Қадам ба қадам" })
                    : p({ ru: "Погрузиться", kk: "Тереңірек", tg: "Амиқтар" })}
              </span>
            </button>
          ))}
        </div>
        <button
          className="button primary full-width"
          onClick={() => goalDialog.current?.close()}
        >
          {p({ ru: "Отличный план!", kk: "Керемет!", tg: "Нақшаи олӣ!" })}
          <Icon name="check" size={18} />
        </button>
      </dialog>
    </div>
  );
}
