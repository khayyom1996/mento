# Mento — AI-ментор для школьников (Казахстан)

> Mento.kz

Веб-сервис: AI-ментор, который **не решает задачи за ребёнка, а направляет и учит думать** — по школьной программе Казахстана, с прозрачным дашбордом и уведомлениями для родителя.

## Статус
MVP: реальная авторизация (родитель + ученик), PostgreSQL, Redis-сессии, Docker-инфраструктура, чат-мессенджер с отдельным чатом на каждый предмет (своя PDF-книга или авто-темы) и прогрессом по каждому предмету для ученика и родителя.

## Стек
- **Next.js 16** (App Router) · TypeScript · Tailwind
- **PostgreSQL + Prisma 7** (данные)
- **Redis** (сессии)
- **DeepSeek** (LLM, OpenAI-совместимый API)
- **Docker Compose** (Postgres + Redis)
- i18n: русский / қазақша

## Запуск

```bash
# 1. Поднять Postgres + Redis
docker compose up -d

# 2. Установить зависимости (автоматически сгенерит Prisma-клиент)
cd web
npm install

# 3. Настроить окружение
cp .env.example .env.local   # впиши MENTOR_API_KEY (DeepSeek)

# 4. Применить схему БД (первый раз)
npx prisma migrate dev

# 5. Запустить
npm run dev                  # http://localhost:3000
```

## Структура
```
mentor/
├── docker-compose.yml   # Postgres + Redis
├── docs/                # идея, стратегия, план
└── web/                 # Next.js-приложение
    ├── prisma/          # схема БД и миграции
    └── src/
        ├── app/         # страницы и API-роуты
        ├── components/  # Header, Footer, LanguageProvider, Markdown
        ├── generated/   # Prisma-клиент (генерится, не коммитится)
        └── lib/         # db, redis, auth, repo, mentor, i18n, subjects, ...
```

## Модель данных
`User` (родитель) → `Child` (ученик, вход по коду `MENTO-XXXXXX` + PIN) → `Chat` (предмет+класс) → `Message`, `Progress`, `Forest`, `Reward`.

## Принцип продукта
Ментор **никогда не выдаёт готовый ответ** — задаёт наводящие вопросы, даёт подсказки по нарастающей и проверяет понимание. Родитель видит прогресс по каждому предмету, ученик — свой «лес», который растёт по мере освоения тем.
