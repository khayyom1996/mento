# Деплой Mento (mento.kz) на Firebase App Hosting

Проект уже привязан к **`mento-90f96`** (`.firebaserc` + `firebase.json` + `web/apphosting.yaml`).
Все публичные ключи Firebase Web App и настройки **Firebase AI Logic (Agent Platform Gemini API, `gemini-3-flash-preview`)** уже прописаны в `web/apphosting.yaml`.

## Шаг 1. Подготовка в Firebase Console (`mento-90f96`)
1. **Authentication → Sign-in method:** включи **Email/Password** и **Google**.
2. **Authentication → Settings → Authorized domains:** добавь **`mento.kz`** (и `www.mento.kz`).
3. **Firestore Database:** убедись, что база создана в режиме Production.
4. **Build → AI Logic:** уже активно (**Agent Platform Gemini API**, модель `gemini-3-flash-preview`).

## Шаг 2. Задеплоить правила Firestore и создать секрет `SESSION_SECRET`
Выполни в корне репозитория (`mentor/`):
```bash
firebase login
firebase deploy --only firestore:rules,firestore:indexes
firebase apphosting:secrets:set SESSION_SECRET
```
*(Для `SESSION_SECRET` вставь любую случайную строку от 32 символов, например из `openssl rand -hex 32`.)*

## Шаг 3. Залить сайт на Firebase App Hosting
**Вариант А — через GitHub (автодеплой на каждый push):**
1. Запушь репозиторий на GitHub.
2. В **Firebase Console → App Hosting → Create backend**:
   - выбери репозиторий, ветку `main` и корневую папку **`web`**;
   - дай имя бэкенду `mento-kz` и нажми **Create**.
3. Firebase сам соберёт Next.js 16 по `web/apphosting.yaml`, автоматически выдаст доступ к Firestore/Auth (без Service Account JSON) и откроет сайт.

**Вариант Б — прямой деплой с компьютера (без GitHub):**
```bash
firebase apphosting:backends:create --project mento-90f96 --location us-central1
firebase deploy --only apphosting
```

## Шаг 4. Подключить домен `mento.kz`
1. В **Firebase Console → App Hosting → mento-kz → Settings → Domains → Add custom domain** введи **`mento.kz`** (и при желании `www.mento.kz`).
2. Добавь выданные A- и TXT-записи в DNS-панели регистратора домена `mento.kz`.
3. Через 10–30 минут Firebase автоматически выпустит SSL-сертификат, и сайт заработает на **`https://mento.kz`**.
