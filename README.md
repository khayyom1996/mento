# Mento.kz — AI-ментор для школьников (5–9 классы)

> Русский · Қазақша · Тоҷикӣ

Веб-приложение: персональный AI-ментор, который **не решает задачи за ребёнка, а пошагово доносит тему до понимания** — с фото задач, формулами KaTeX, PDF-учебниками и прозрачным кабинетом для родителя.

## Стек
- **Next.js 16** (App Router) · React 19 · TypeScript · Tailwind CSS v4 · KaTeX
- **Firebase Auth** (родитель: Email/Password и Google; ученик: код `MENTO-XXXXXX` + PIN)
- **Cloud Firestore** (профили, предметы, сообщения, прогресс понимания `0/3..3/3`, статус `stuck` и подсказки)
- **Firebase AI Logic — Agent Platform Gemini API** (`gemini-3-flash-preview`, стриминг + нативный Vision для фото задач)
- **Firebase App Hosting** (`mento-90f96` → `https://mento.kz`)

## Локальный запуск
```bash
cd web
npm install
cp .env.example .env.local   # заполни конфиг Firebase (и Service Account для локального Firestore)
npm run dev                  # http://localhost:3000
```

## Деплой на Firebase (`mento.kz`)
Пошаговая инструкция — в [docs/firebase-deploy.md](docs/firebase-deploy.md).
