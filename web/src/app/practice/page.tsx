"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LESSONS, dailyLesson, type Lesson } from "@/lib/lessons";
import { useLang } from "@/components/LanguageProvider";
import { localDate, useLearning } from "@/components/LearningProvider";
import { pick } from "@/lib/i18n";
import Icon from "@/components/Icon";
import Mascot from "@/components/Mascot";

function Session({ lesson }: { lesson: Lesson }) {
  const { lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  const { complete, ready, storageAvailable } = useLearning();
  const [stage, setStage] = useState<"theory" | "question" | "result">("theory");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [hint, setHint] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const activeSeconds = useRef(0);

  useEffect(() => {
    if (stage === "result") return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") activeSeconds.current += 1;
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);

  const question = lesson.questions[index];
  const correct = selected === question.answer;
  const score = answers.filter((a, i) => a === lesson.questions[i].answer).length;

  useEffect(() => {
    heading.current?.focus();
  }, [stage, index]);

  function next() {
    if (selected === null) return;
    const results = [...answers, selected];
    setAnswers(results);
    if (index === lesson.questions.length - 1) {
      complete(
        lesson.id,
        results.filter((a, i) => a === lesson.questions[i].answer).length,
        lesson.questions.length,
        activeSeconds.current,
      );
      setStage("result");
    } else {
      setIndex(index + 1);
      setSelected(null);
      setChecked(false);
      setHint(false);
    }
  }

  function restart() {
    activeSeconds.current = 0;
    setIndex(0);
    setSelected(null);
    setChecked(false);
    setHint(false);
    setAnswers([]);
    setStage("theory");
  }

  const topicParam =
    lesson.id === "geometry"
      ? "geometry-angles"
      : lesson.id.startsWith("daily-") || lesson.id === "logic"
        ? "fractions"
        : lesson.id;

  const askErrorHref =
    selected !== null
      ? `/chat?topic=${encodeURIComponent(topicParam)}&mode=homework&prompt=${encodeURIComponent(
          p({
            ru: `Я ошибся в вопросе: «${question.prompt.ru}». Я выбрал «${question.options[selected]}». Помоги пошагово понять, почему это не так.`,
            kk: `Мен мына сұрақта қателестім: «${question.prompt.kk}». Мен «${question.options[selected]}» деп таңдадым. Неге олай емес екенін бірге талдайықшы?`,
            tg: `Ман дар ин савол хато кардам: «${question.prompt.tg}». Ман «${question.options[selected]}»-ро интихоб кардам. Қадам ба қадам кӯмак кун, ки чаро чунин нест.`,
          }),
        )}`
      : `/chat?topic=${encodeURIComponent(topicParam)}&mode=explain`;

  const deepDiveHref = `/chat?topic=${encodeURIComponent(topicParam)}&mode=explain&prompt=${encodeURIComponent(
    p({
      ru: `Хочу глубже понять тему «${lesson.title.ru}». Объясни на примере и дай задачку для закрепления.`,
      kk: `«${lesson.title.kk}» тақырыбын тереңірек түсінгім келеді. Қарапайым мысалмен түсіндірші.`,
      tg: `Мехоҳам мавзӯи «${lesson.title.tg}»-ро амиқтар фаҳмам. Бо мисоли содда фаҳмон ва як масъала деҳ.`,
    }),
  )}`;

  return (
    <div className="practice-page page-enter">
      <div className="practice-topline">
        <Link href="/learn" className="text-link">
          <Icon name="arrow" className="back-arrow" size={17} />
          {p({ ru: "К темам", kk: "Барлық тақырыптар", tg: "Ба мавзӯъҳо" })}
        </Link>
        <span>
          <Icon name="clock" size={16} />
          {lesson.minutes}{" "}
          {p({ ru: "минут для себя", kk: "минут өзің үшін", tg: "дақиқа барои худат" })}
        </span>
      </div>
      <div className="practice-progress">
        <span
          style={{
            width: `${stage === "theory" ? 8 : stage === "result" ? 100 : 20 + (index / lesson.questions.length) * 80}%`,
          }}
        />
      </div>
      <div className="practice-layout">
        <section className="practice-card">
          {stage === "theory" && (
            <>
              <div className={`practice-symbol tone-${lesson.color}`}>{lesson.symbol}</div>
              <div className="eyebrow">
                {p({
                  ru: "СНАЧАЛА — РАЗБЕРЁМСЯ",
                  kk: "АЛДЫМЕН — ТҮСІНІП АЛАЙЫҚ",
                  tg: "АВВАЛ — МЕФАҲМЕМ",
                })}
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {lesson.title[lang]}
              </h1>
              <p className="theory-text">{lesson.theory[lang]}</p>
              <div className="example-box">
                <span>
                  <Icon name="spark" size={19} />
                  {p({ ru: "Вот, например", kk: "Мысалы", tg: "Масалан" })}
                </span>
                <p>{lesson.example[lang]}</p>
              </div>
              <button className="button primary" onClick={() => setStage("question")}>
                {p({ ru: "Попробую сам", kk: "Өзім байқап көремін", tg: "Худам месанҷам" })}
                <Icon name="arrow" size={18} />
              </button>
              <p className="practice-reassurance">
                {p({
                  ru: "3 вопроса. Без оценок. Ошибаться можно.",
                  kk: "3 сұрақ. Бағасыз. Қателесуге болады.",
                  tg: "3 савол. Бе баҳо. Хато кардан мумкин аст.",
                })}
              </p>
            </>
          )}
          {stage === "question" && (
            <>
              <div className="question-meta">
                <span>
                  {p({ ru: "ВОПРОС", kk: "СҰРАҚ", tg: "САВОЛ" })} {index + 1} /{" "}
                  {lesson.questions.length}
                </span>
                <span>{lesson.category[lang]}</span>
              </div>
              <h1 ref={heading} tabIndex={-1} className="question-title">
                {question.prompt[lang]}
              </h1>
              <div
                className="answer-options"
                role="group"
                aria-label={p({ ru: "Выбери ответ", kk: "Жауапты таңда", tg: "Ҷавобро интихоб кун" })}
              >
                {question.options.map((option, i) => (
                  <button
                    key={i}
                    disabled={checked}
                    aria-pressed={selected === i}
                    className={`answer-option ${selected === i ? "chosen" : ""} ${checked && i === question.answer ? "correct" : ""} ${checked && selected === i && !correct ? "incorrect" : ""}`}
                    onClick={() => setSelected(i)}
                  >
                    <span>{String.fromCharCode(65 + i)}</span>
                    <strong>{option}</strong>
                    {checked && i === question.answer && <Icon name="check" />}
                    {checked && selected === i && !correct && <Icon name="refresh" />}
                  </button>
                ))}
              </div>
              {!checked && (
                <button
                  className="hint-button"
                  aria-expanded={hint}
                  onClick={() => setHint(!hint)}
                >
                  <Icon name="spark" size={17} />
                  {p({ ru: "Маленькая подсказка", kk: "Кішкене көмек", tg: "Маслиҳати хурд" })}
                  <Icon name="down" size={15} />
                </button>
              )}
              {hint && !checked && <p className="hint-box">{question.hint[lang]}</p>}
              {checked && (
                <div className={`answer-feedback ${correct ? "success" : "retry"}`} role="status">
                  <strong>
                    {correct
                      ? p({
                          ru: "Именно так! Здорово",
                          kk: "Дәл солай! Керемет",
                          tg: "Маҳз ҳамин тавр! Офарин",
                        })
                      : p({
                          ru: "Ничего страшного. Давай разберёмся.",
                          kk: "Ештеңе етпейді. Бірге түсінейік.",
                          tg: "Ҳеҷ гап не. Биё якҷоя фаҳмем.",
                        })}
                  </strong>
                  <p>{question.explanation[lang]}</p>
                  {!correct && (
                    <Link href={askErrorHref} className="text-link practice-mentor-link">
                      <Icon name="chat" size={16} />
                      {p({
                        ru: "Разобрать эту ошибку с Mento",
                        kk: "Осы қатені Mento-мен талдау",
                        tg: "Ин хаторо бо Mento таҳлил кардан",
                      })}
                      <Icon name="arrow" size={15} />
                    </Link>
                  )}
                </div>
              )}
              <div className="question-footer">
                <span>
                  {p({
                    ru: "Понять важнее, чем угадать",
                    kk: "Қарқыннан бұрын — түсіну",
                    tg: "Фаҳмидан аз тахмин муҳимтар аст",
                  })}
                </span>
                {checked ? (
                  <button className="button primary" disabled={!ready} onClick={next}>
                    {index === lesson.questions.length - 1
                      ? p({ ru: "К результатам", kk: "Нәтижеге", tg: "Ба натиҷаҳо" })
                      : p({ ru: "Дальше", kk: "Әрі қарай", tg: "Баъдӣ" })}
                    <Icon name="arrow" size={18} />
                  </button>
                ) : (
                  <button
                    className="button primary"
                    disabled={selected === null}
                    onClick={() => setChecked(true)}
                  >
                    {p({ ru: "Проверить", kk: "Тексеру", tg: "Санҷидан" })}
                    <Icon name="check" size={18} />
                  </button>
                )}
              </div>
            </>
          )}
          {stage === "result" && (
            <div className="result-content">
              <div className="result-art">
                <Mascot />
                <span>✦</span>
                <span>✧</span>
              </div>
              <div className="eyebrow">
                {p({
                  ru: "ЕЩЁ ОДИН ШАГ ВПЕРЁД",
                  kk: "ТАҒЫ БІР ҚАДАМ АЛҒА",
                  tg: "ЯК ҚАДАМИ ДИГАР БА ПЕШ",
                })}
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {score === lesson.questions.length
                  ? p({
                      ru: "Ты во всём разобрался!",
                      kk: "Бәрін түсіндің!",
                      tg: "Ту ҳамаро фаҳмидӣ!",
                    })
                  : p({
                      ru: "Теперь ты знаешь больше!",
                      kk: "Бүгін көбірек білесің!",
                      tg: "Акнун ту бештар медонӣ!",
                    })}
              </h1>
              <p>
                {p({
                  ru: `Верных ответов: ${score} из ${lesson.questions.length}.`,
                  kk: `Дұрыс жауаптар: ${score} / ${lesson.questions.length}.`,
                  tg: `Ҷавобҳои дуруст: ${score} аз ${lesson.questions.length}.`,
                })}
              </p>
              <div className="result-breakdown">
                {lesson.questions.map((q, i) => (
                  <div key={i}>
                    <span className={answers[i] === q.answer ? "result-correct" : "result-review"}>
                      <Icon name={answers[i] === q.answer ? "check" : "refresh"} size={16} />
                    </span>
                    <p>{q.explanation[lang]}</p>
                  </div>
                ))}
              </div>
              <div className="result-actions">
                <Link href={deepDiveHref} className="button primary">
                  <Icon name="chat" size={17} />
                  {p({
                    ru: "Закрепить с Mento",
                    kk: "Mento-мен бекіту",
                    tg: "Бо Mento мустаҳкам кардан",
                  })}
                </Link>
                <button onClick={restart} className="button secondary">
                  <Icon name="refresh" size={17} />
                  {p({ ru: "Повторить", kk: "Қайталау", tg: "Такрор кардан" })}
                </button>
              </div>
              {storageAvailable && (
                <p className="practice-reassurance">
                  {p({
                    ru: "Результат сохранён в этом браузере.",
                    kk: "Нәтиже осы браузерде сақталды.",
                    tg: "Натиҷа дар ин браузер сабт шуд.",
                  })}
                </p>
              )}
            </div>
          )}
        </section>
        <aside className="practice-companion">
          <Mascot />
          <h2>{p({ ru: "Я рядом", kk: "Мен қасыңдамын", tg: "Ман дар паҳлӯи туям" })}</h2>
          <p>
            {p({
              ru: "Ошибки — часть обучения. Если что-то осталось непонятным, разберём вместе в чате.",
              kk: "Қате — үйренудің бір бөлігі. Түсініксіз жері болса, чатта бірге талдаймыз.",
              tg: "Хато як қисми омӯзиш аст. Агар чизе нофаҳмо монд, дар чат якҷоя мефаҳмем.",
            })}
          </p>
          <Link href={deepDiveHref} className="text-link">
            {p({
              ru: "Разобрать тему с Mento",
              kk: "Mento-мен тереңірек талдау",
              tg: "Мавзӯъро бо Mento таҳлил кардан",
            })}
            <Icon name="arrow" size={16} />
          </Link>
        </aside>
      </div>
    </div>
  );
}

function PracticeContent() {
  const params = useSearchParams();
  const lesson =
    params.get("lesson") === "daily"
      ? dailyLesson(localDate())
      : (LESSONS.find((l) => l.id === params.get("lesson")) ?? LESSONS[0]);
  return <Session key={lesson.id} lesson={lesson} />;
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="standard-page" role="status">
          Mento…
        </div>
      }
    >
      <PracticeContent />
    </Suspense>
  );
}
