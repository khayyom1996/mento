"use client";
import { useLang } from "./LanguageProvider";
import { pick } from "@/lib/i18n";
import Mascot from "./Mascot";
import Icon from "./Icon";

export default function AuthScene() {
  const { lang } = useLang();
  const p = <T,>(m: { ru: T; kk: T; tg: T }) => pick(lang, m);
  return (
    <aside className="auth-scene">
      <div className="eyebrow">
        {p({
          ru: "РАСТИ ВМЕСТЕ С MENTO.KZ",
          kk: "MENTO.KZ-ПЕН БІРГЕ ӨС",
          tg: "БО MENTO.KZ РУШД КУН",
        })}
      </div>
      <h2>
        {lang === "kk" ? (
          <>
            Бәрін бірден
            <br />
            білу міндетті емес.
          </>
        ) : lang === "tg" ? (
          <>
            Ҳамаро якбора
            <br />
            донистан шарт нест.
          </>
        ) : (
          <>
            Не обязательно
            <br />
            знать всё сразу.
          </>
        )}
      </h2>
      <p>
        {p({
          ru: "Достаточно сделать первый шаг. С остальным разберёмся вместе.",
          kk: "Бірінші қадамнан баста. Біз қалғанын бірге түсінеміз.",
          tg: "Танҳо қадами аввалро гузор. Боқимондаашро якҷоя мефаҳмем.",
        })}
      </p>
      <Mascot scene />
      <div className="auth-benefits">
        <span>
          <Icon name="check" size={16} />
          {p({
            ru: "Объяснения простыми словами",
            kk: "Қарапайым түсіндірмелер",
            tg: "Фаҳмондадиҳӣ бо забони содда",
          })}
        </span>
        <span>
          <Icon name="check" size={16} />
          {p({
            ru: "Учёба без страха ошибиться",
            kk: "Қатеден қорықпай оқы",
            tg: "Омӯзиш бе тарси хато кардан",
          })}
        </span>
        <span>
          <Icon name="check" size={16} />
          {p({
            ru: "Русский · Қазақша · Тоҷикӣ",
            kk: "Қазақша · Русский · Тоҷикӣ",
            tg: "Тоҷикӣ · Русский · Қазақша",
          })}
        </span>
      </div>
    </aside>
  );
}
