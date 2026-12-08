"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import Icon from "@/components/Icon";
import Modal from "@/components/game/Modal";
import { useLang } from "@/components/LanguageProvider";
import { useLearning } from "@/components/LearningProvider";
import { pick, topicName } from "@/lib/i18n";
import { chatDisplayTitle, subjectSymbol } from "@/lib/subjects";
import { getFirebaseClientAuth } from "@/lib/firebase-client";

interface ProgressItem {
  topicId: string;
  status: "mastered" | "in_progress" | "stuck" | "not_started";
  attempts: number;
  hints: number;
  xp: number;
}

interface ChildOverview {
  id: string;
  name: string;
  grade: string;
  familyCode: string;
  forest: { xp: number; streak: number; masteredTopics: string[] } | null;
  chats: {
    id: string;
    subject: string;
    grade: string;
    bookName: string | null;
    progress: ProgressItem[];
  }[];
}

export default function DashboardPage() {
  const { t, lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  const router = useRouter();
  const { refresh: refreshAuth } = useLearning();

  const [children, setChildren] = useState<ChildOverview[] | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("6");
  const [pin, setPin] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = await fetch("/api/parent/overview");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setChildren(data.children ?? []);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !/^\d{4}$/.test(pin)) {
      setError(
        p({
          ru: "Укажите имя ребёнка и PIN-код из 4 цифр.",
          kk: "Баланың атын және 4 саннан тұратын PIN-кодты енгізіңіз.",
          tg: "Номи фарзанд ва PIN-коди 4-рақамаро ворид кунед.",
        }),
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/children", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), grade, pin }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(
          d.error === "FIREBASE_NOT_CONFIGURED"
            ? t("auth.error_firebase")
            : t("auth.error_required"),
        );
        return;
      }
      const data = await res.json();
      setCreatedCode(data.familyCode);
      setShowAdd(false);
      setName("");
      setPin("");
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    const fbAuth = getFirebaseClientAuth();
    if (fbAuth) await signOut(fbAuth).catch(() => {});
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAuth();
    router.push("/");
  }

  return (
    <div className="standard-page parent-dashboard page-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {p({
              ru: "КАБИНЕТ РОДИТЕЛЯ · MENTO.KZ",
              kk: "АТА-АНА КАБИНЕТІ · MENTO.KZ",
              tg: "КАБИНЕТИ ВОЛИДАЙН · MENTO.KZ",
            })}
          </div>
          <h1>
            {p({
              ru: "Прозрачный прогресс понимания",
              kk: "Балаңыздың түсіну прогресі",
              tg: "Пешравии шаффофи фаҳмиш",
            })}
          </h1>
          <p>
            {p({
              ru: "Видно, какие темы ребёнок освоил сам, а где застрял и понадобились подсказки.",
              kk: "Қай тақырып меңгерілгенін, ал қай жерде қолдау керегін көріңіз — кешкі жанжалсыз.",
              tg: "Маълум аст, ки фарзанд кадом мавзӯъҳоро худаш фаҳмид ва дар куҷо кӯмак лозим шуд.",
            })}
          </p>
        </div>
        <div className="parent-head-actions">
          <button className="button primary" onClick={() => setShowAdd(true)}>
            <Icon name="plus" size={17} />
            {t("dash.add_child")}
          </button>
          <button className="button secondary" onClick={logout}>
            <Icon name="logout" size={16} />
            {t("auth.logout")}
          </button>
        </div>
      </div>

      {children === null ? (
        <div className="game-notice loading" role="status">
          <span className="loading-dot" />
          {p({ ru: "Загружаем данные…", kk: "Деректер жүктелуде…", tg: "Боркунии маълумот…" })}
        </div>
      ) : children.length === 0 ? (
        <div className="empty-state">
          <Icon name="user" size={34} />
          <h2>{t("dash.no_children")}</h2>
          <p>
            {p({
              ru: "Создайте профиль ребёнка — система выдаст код входа (MENTO-XXXXXX) и PIN.",
              kk: "Балаңызға профиль жасаңыз — біз кіруге арналған жеке код пен PIN береміз.",
              tg: "Профили фарзандро созед — система коди вуруд (MENTO-XXXXXX) ва PIN медиҳад.",
            })}
          </p>
          <button className="button primary" onClick={() => setShowAdd(true)}>
            <Icon name="plus" size={17} />
            {t("dash.add_child")}
          </button>
        </div>
      ) : (
        <div className="parent-children-list">
          {children.map((child) => {
            const allTopics = child.chats.flatMap((c) =>
              c.progress.map((item) => ({ ...item, subject: c.subject, grade: c.grade })),
            );
            const masteredCount = allTopics.filter((item) => item.status === "mastered").length;
            const stuckTopics = allTopics.filter((item) => item.status === "stuck");
            const totalHints = allTopics.reduce((acc, item) => acc + (item.hints || 0), 0);
            const totalAttempts = allTopics.reduce((acc, item) => acc + (item.attempts || 0), 0);

            return (
              <section key={child.id} className="parent-child-card">
                <div className="parent-child-head">
                  <div>
                    <span className="eyebrow">
                      {child.grade} {t("grade.word")} · {t("dash.family_code")}:{" "}
                      <strong>{child.familyCode}</strong>
                    </span>
                    <h2>{child.name}</h2>
                  </div>
                  <div className="parent-child-metrics">
                    <span className="stat-chip">
                      <Icon name="check" size={15} />
                      {masteredCount}{" "}
                      {p({ ru: "освоено", kk: "меңгерілді", tg: "аз худ шуд" })}
                    </span>
                    <span className="stat-chip">
                      <Icon name="flame" size={15} />
                      {child.forest?.streak ?? 0}{" "}
                      {p({ ru: "дн. подряд", kk: "күн", tg: "рӯз паиҳам" })}
                    </span>
                    <span className="stat-chip">
                      <Icon name="bulb" size={15} />
                      {totalHints} {p({ ru: "подсказок", kk: "кеңес", tg: "маслиҳат" })} ·{" "}
                      {totalAttempts} {p({ ru: "шагов", kk: "қадам", tg: "қадам" })}
                    </span>
                  </div>
                </div>

                {stuckTopics.length > 0 && (
                  <div className="parent-alert-box" role="status">
                    <Icon name="info" size={18} />
                    <div>
                      <strong>
                        {p({
                          ru: "Темы, где ребёнок застрял:",
                          kk: "Қай жерде көмек керек:",
                          tg: "Мавзӯъҳое, ки фарзанд дармондааст:",
                        })}
                      </strong>
                      <p>
                        {stuckTopics
                          .map(
                            (st) =>
                              `${topicName(lang, st.topicId)} (${st.hints} ${p({
                                ru: "подск.",
                                kk: "кеңес",
                                tg: "масл.",
                              })})`,
                          )
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                )}

                {child.chats.length === 0 ? (
                  <p className="parent-empty-chats">
                    {p({
                      ru: "Ребёнок ещё не открывал предметы в AI-менторе. Передайте ему код входа и PIN.",
                      kk: "Бала әлі AI-тәлімгерде пән бастаған жоқ. Код пен PIN арқылы кіруге көмектесіңіз.",
                      tg: "Фарзанд ҳанӯз фаннеро дар AI-устод накушодааст. Код ва PIN-ро ба ӯ диҳед.",
                    })}
                  </p>
                ) : (
                  <div className="parent-subjects-grid">
                    {child.chats.map((chat) => {
                      const done = chat.progress.filter((item) => item.status === "mastered").length;
                      return (
                        <article key={chat.id} className="parent-subject-card">
                          <div className="parent-subject-head">
                            <span className="subject-monogram">{subjectSymbol(chat.subject)}</span>
                            <div>
                              <h3>{chatDisplayTitle(chat.subject, chat.grade, lang)}</h3>
                              <small>
                                {done} / {chat.progress.length}{" "}
                                {p({
                                  ru: "тем освоено",
                                  kk: "тақырып меңгерілді",
                                  tg: "мавзӯъ аз худ шуд",
                                })}
                                {chat.bookName ? ` · PDF: ${chat.bookName}` : ""}
                              </small>
                            </div>
                          </div>

                          <div className="parent-topic-rows">
                            {chat.progress.map((item) => {
                              const steps = Math.min(3, Math.floor((item.xp || 0) / 10));
                              return (
                                <div
                                  key={item.topicId}
                                  className={`parent-topic-row status-${item.status}`}
                                >
                                  <div className="parent-topic-main">
                                    <strong>{topicName(lang, item.topicId)}</strong>
                                    <span className={`topic-badge badge-${item.status}`}>
                                      {t(`status.${item.status}`)}
                                    </span>
                                  </div>
                                  <div className="parent-topic-meta">
                                    <span>
                                      {p({ ru: "Понимание", kk: "Түсіну", tg: "Фаҳмиш" })}: {steps}/3
                                    </span>
                                    <span>
                                      {p({ ru: "Шагов", kk: "Қадамдар", tg: "Қадамҳо" })}:{" "}
                                      {item.attempts}
                                    </span>
                                    <span>
                                      {p({ ru: "Подсказок", kk: "Кеңестер", tg: "Маслиҳатҳо" })}:{" "}
                                      {item.hints}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="gentle-note" style={{ marginTop: 24 }}>
        <Icon name="chat" size={17} />
        <p>
          {lang === "kk" ? (
            <>
              AI-тәлімгердің қалай түсіндіретінін өзіңіз көргіңіз келе ме?{" "}
              <Link href="/chat" className="inline-link">
                Демо-чатты ашыңыз
              </Link>
              .
            </>
          ) : lang === "tg" ? (
            <>
              Мехоҳед худатон санҷед, ки AI-устод чӣ тавр мефаҳмонад?{" "}
              <Link href="/chat" className="inline-link">
                Демо-чатро кушоед
              </Link>
              .
            </>
          ) : (
            <>
              Хотите сами проверить, как AI-ментор объясняет без готовых ответов?{" "}
              <Link href="/chat" className="inline-link">
                Откройте демо-чат
              </Link>
              .
            </>
          )}
        </p>
      </div>

      <Modal
        open={showAdd}
        onClose={() => {
          if (!submitting) setShowAdd(false);
        }}
        title={t("dash.add_child")}
      >
        <div className="dialog-symbol">
          <Icon name="user" size={26} />
        </div>
        <h2>{t("dash.add_child")}</h2>
        <p>
          {p({
            ru: "Ребёнок будет заходить по выданному коду семьи и этому PIN.",
            kk: "Бала осы код пен PIN арқылы өз кабинетіне кіреді.",
            tg: "Фарзанд бо коди оилавӣ ва ин PIN ворид мешавад.",
          })}
        </p>
        <form onSubmit={addChild}>
          <label htmlFor="child-name">{t("dash.child_name")}</label>
          <input
            id="child-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={p({ ru: "Например, Арман", kk: "Мысалы, Арман", tg: "Масалан, Сомон" })}
          />
          <label htmlFor="child-grade" style={{ marginTop: 14 }}>
            {t("grade.word")}
          </label>
          <select
            id="child-grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="modal-select"
          >
            {[5, 6, 7, 8, 9].map((g) => (
              <option key={g} value={String(g)}>
                {g} {t("grade.word")}
              </option>
            ))}
          </select>
          <label htmlFor="child-pin" style={{ marginTop: 14 }}>
            {t("dash.pin")}
          </label>
          <input
            id="child-pin"
            required
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            maxLength={4}
            placeholder="1234"
          />
          {error && (
            <p className="game-feedback error" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="button primary full-width"
            style={{ marginTop: 18 }}
          >
            {submitting ? "…" : t("chat.create")}
            <Icon name="check" size={17} />
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(createdCode)}
        onClose={() => setCreatedCode(null)}
        title={t("dash.family_code")}
      >
        <div className="dialog-symbol">
          <Icon name="check" size={26} />
        </div>
        <h2>
          {p({
            ru: "Профиль ребёнка создан!",
            kk: "Профиль дайын!",
            tg: "Профили фарзанд сохта шуд!",
          })}
        </h2>
        <p>
          {p({
            ru: "Передайте этот код и PIN ребёнку — он введёт их на экране «Войти → Ученик».",
            kk: "Осы код пен PIN-ді балаңызға беріңіз — ол «Оқушы» қойындысынан кіреді.",
            tg: "Ин код ва PIN-ро ба фарзанд диҳед — ӯ дар саҳифаи «Ворид → Хонанда» ворид мекунад.",
          })}
        </p>
        <div className="created-code-box">{createdCode}</div>
        <button className="button primary full-width" onClick={() => setCreatedCode(null)}>
          {p({ ru: "Понятно", kk: "Түсінікті", tg: "Фаҳмо" })}
        </button>
      </Modal>
    </div>
  );
}
