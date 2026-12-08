export type Lang = "ru" | "kk" | "tg";

export const DEFAULT_LANG: Lang = "ru";

export const LANGS: { code: Lang; short: string; label: string }[] = [
  { code: "ru", short: "РУС", label: "Русский" },
  { code: "kk", short: "ҚАЗ", label: "Қазақша" },
  { code: "tg", short: "ТОҶ", label: "Тоҷикӣ" },
];

export function pick<T>(lang: Lang, map: Record<Lang, T>): T {
  return map[lang] ?? map.ru;
}

const dict: Record<string, Record<Lang, string>> = {
  // --- статусы тем ---
  "status.mastered": { ru: "Освоил", kk: "Меңгерді", tg: "Аз худ кард" },
  "status.in_progress": { ru: "В процессе", kk: "Орындалуда", tg: "Дар ҷараён" },
  "status.stuck": { ru: "Застрял", kk: "Тұрып қалды", tg: "Дармондааст" },
  "status.not_started": { ru: "Не начал", kk: "Бастамады", tg: "Оғоз накардааст" },

  // --- предметы и темы (5–9 классы) ---
  "subject.math": { ru: "Математика", kk: "Математика", tg: "Математика" },
  "subject.algebra": { ru: "Алгебра", kk: "Алгебра", tg: "Алгебра" },
  "subject.geometry": { ru: "Геометрия", kk: "Геометрия", tg: "Геометрия" },
  "subject.physics": { ru: "Физика", kk: "Физика", tg: "Физика" },

  "topic.fractions": { ru: "Дроби", kk: "Бөлшектер", tg: "Касрҳо" },
  "topic.decimals": { ru: "Десятичные дроби", kk: "Ондық бөлшектер", tg: "Касрҳои даҳӣ" },
  "topic.percents": { ru: "Проценты", kk: "Пайыздар", tg: "Фоизҳо" },
  "topic.equations": { ru: "Уравнения", kk: "Теңдеулер", tg: "Муодилаҳо" },
  "topic.geometry-angles": { ru: "Геометрия: углы", kk: "Геометрия: бұрыштар", tg: "Геометрия: кунҷҳо" },
  "topic.linear-equations": { ru: "Линейные уравнения", kk: "Сызықтық теңдеулер", tg: "Муодилаҳои хаттӣ" },
  "topic.powers-polynomials": { ru: "Степени и многочлены", kk: "Дәрежелер және көпмүшелер", tg: "Дараҷаҳо ва бисёрузваҳо" },
  "topic.quadratic-equations": { ru: "Квадратные уравнения", kk: "Квадрат теңдеулер", tg: "Муодилаҳои квадратӣ" },
  "topic.inequalities": { ru: "Неравенства", kk: "Теңсіздіктер", tg: "Нобаробариҳо" },
  "topic.functions": { ru: "Функции и графики", kk: "Функциялар және графиктер", tg: "Функсияҳо ва графикҳо" },
  "topic.triangles": { ru: "Треугольники", kk: "Үшбұрыштар", tg: "Секунҷаҳо" },
  "topic.parallel-lines": { ru: "Параллельные прямые", kk: "Параллель түзулер", tg: "Хатҳои рост-параллел" },
  "topic.quadrilaterals": { ru: "Четырёхугольники", kk: "Төртбұрыштар", tg: "Чоркунҷаҳо" },
  "topic.pythagoras": { ru: "Теорема Пифагора", kk: "Пифагор теоремасы", tg: "Теоремаи Пифагор" },
  "topic.circle-area": { ru: "Окружность и площадь", kk: "Шеңбер және аудан", tg: "Давра ва масоҳат" },
  "topic.kinematics": { ru: "Движение и скорость", kk: "Қозғалыс және жылдамдық", tg: "Ҳаракат ва суръат" },
  "topic.forces-newton": { ru: "Силы и законы Ньютона", kk: "Күштер және Ньютон заңдары", tg: "Қувваҳо ва қонунҳои Нютон" },
  "topic.work-energy": { ru: "Работа и энергия", kk: "Жұмыс және энергия", tg: "Кор ва энергия" },
  "topic.electricity": { ru: "Электричество и закон Ома", kk: "Электр және Ом заңы", tg: "Барқ ва қонуни Ом" },

  // --- авторизация ---
  "auth.child": { ru: "Ученик", kk: "Оқушы", tg: "Хонанда" },
  "auth.parent": { ru: "Родитель", kk: "Ата-ана", tg: "Волидайн" },
  "auth.email": { ru: "Email", kk: "Email", tg: "Email" },
  "auth.password": { ru: "Пароль", kk: "Құпиясөз", tg: "Рамз" },
  "auth.name": { ru: "Имя", kk: "Аты", tg: "Ном" },
  "auth.login_btn": { ru: "Войти", kk: "Кіру", tg: "Ворид шудан" },
  "auth.register_btn": { ru: "Зарегистрироваться", kk: "Тіркелу", tg: "Бақайдгирӣ" },
  "auth.google_btn": { ru: "Продолжить через Google", kk: "Google арқылы кіру", tg: "Бо Google ворид шудан" },
  "auth.no_account": { ru: "Нет аккаунта? Зарегистрироваться", kk: "Аккаунт жоқ па? Тіркелу", tg: "Аккаунт надоред? Бақайдгирӣ" },
  "auth.have_account": { ru: "Уже есть аккаунт? Войти", kk: "Аккаунт бар ма? Кіру", tg: "Аллакай аккаунт доред? Ворид шудан" },
  "auth.register_title": { ru: "Регистрация родителя", kk: "Ата-ананы тіркеу", tg: "Бақайдгирии волидайн" },
  "auth.login_title": { ru: "Вход", kk: "Кіру", tg: "Воридшавӣ" },
  "auth.logout": { ru: "Выйти", kk: "Шығу", tg: "Баромадан" },
  "auth.error_required": { ru: "Заполни все поля", kk: "Барлық өрістерді толтыр", tg: "Ҳамаи майдонҳоро пур кунед" },
  "auth.error_invalid": { ru: "Неверные данные", kk: "Қате деректер", tg: "Маълумоти нодуруст" },
  "auth.error_email_taken": { ru: "Этот email уже занят", kk: "Бұл email бос емес", tg: "Ин email аллакай истифода шудааст" },
  "auth.error_firebase": {
    ru: "Firebase ещё не настроен в .env.local — добавь ключи проекта (см. docs/firebase-deploy.md).",
    kk: "Firebase әлі .env.local файлында бапталмаған — жоба кілттерін қосыңыз (docs/firebase-deploy.md).",
    tg: "Firebase ҳанӯз дар .env.local танзим нашудааст — калидҳои лоиҳаро илова кунед (docs/firebase-deploy.md).",
  },

  "login.code_label": { ru: "Код семьи", kk: "Отбасы коды", tg: "Коди оилавӣ" },
  "login.pin_label": { ru: "PIN-код (4 цифры)", kk: "PIN-код (4 сан)", tg: "PIN-код (4 рақам)" },
  "login.pin_ph": { ru: "1234", kk: "1234", tg: "1234" },

  // --- чат и быстрые ответы ---
  "chat.new_title": { ru: "Новый предмет", kk: "Жаңа пән", tg: "Фанни нав" },
  "chat.create": { ru: "Создать", kk: "Жасау", tg: "Сохтан" },
  "chat.cancel": { ru: "Закрыть", kk: "Жабу", tg: "Пӯшидан" },

  "qr.hint": { ru: "Дай подсказку", kk: "Кеңес бер", tg: "Маслиҳат деҳ" },
  "qr.simpler": { ru: "Объясни проще", kk: "Қарапайым түсіндір", tg: "Соддатар фаҳмон" },
  "qr.check": { ru: "Проверь мой ход", kk: "Шешімімді тексер", tg: "Ҳалламро санҷ" },
  "qr.next": { ru: "Дай задачку", kk: "Есеп бер", tg: "Масъала деҳ" },

  // --- кабинет родителя ---
  "dash.add_child": { ru: "Добавить ребёнка", kk: "Бала қосу", tg: "Илова кардани фарзанд" },
  "dash.no_children": { ru: "Пока нет добавленных детей", kk: "Әзірге қосылған балалар жоқ", tg: "Ҳанӯз фарзанде илова нашудааст" },
  "dash.child_name": { ru: "Имя ребёнка", kk: "Баланың аты", tg: "Номи фарзанд" },
  "dash.family_code": { ru: "Код семьи", kk: "Отбасы коды", tg: "Коди оилавӣ" },
  "dash.pin": { ru: "PIN для входа (4 цифры)", kk: "Кіруге арналған PIN (4 сан)", tg: "PIN барои вуруд (4 рақам)" },
  "grade.word": { ru: "класс", kk: "сынып", tg: "синф" },
};

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const entry = dict[key];
  let text = entry ? entry[lang] ?? entry.ru : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function topicName(lang: Lang, topicId: string): string {
  const key = `topic.${topicId}`;
  return dict[key] ? dict[key][lang] ?? dict[key].ru : topicId;
}

export function subjectName(lang: Lang, subject: string): string {
  const key = `subject.${subject}`;
  return dict[key] ? dict[key][lang] ?? dict[key].ru : subject;
}
