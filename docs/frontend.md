# Frontend (Giftly)

React + Vite + React Router + Supabase JS. Папка `frontend/`.

## Запуск

```
cd frontend
npm install
npm run dev
```

Открыть http://localhost:5173

## Два режима

**Demo (mock)** — включается сам, если нет `VITE_SUPABASE_URL` или `VITE_USE_MOCK=true`.
Весь бэкенд эмулируется в браузере (`src/services/mock.js`, данные в localStorage).
Демо-данные как в макете. Главный аккаунт `dilnaz@demo.kz`, пароль `demo1234` (остальные: arai, aidana, madina, aruzhan, timur... @demo.kz).
- "AITU Secret Santa 🎄" (AITU26) — 12 человек, жеребьевка прошла, у Dilnaz получатель Arai, вишлисты заполнены, есть переписка в чате.
- "Friends Christmas" (XMAS26) — 6 человек, ждет жеребьевку, организатор Dilnaz (можно показать запуск жеребьевки).
- "Family New Year 2025" (FAM725) — обмен завершен, работает Reveal.
Сброс: Settings → Reset demo.

**Real** — `.env` в `frontend/`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
VITE_API_URL=http://localhost:8000
VITE_USE_MOCK=false
```

Логин и регистрация идут через Supabase Auth (`signUp` с `options.data.name`, профиль создает триггер из `001_auth_groups.sql`).
Все остальные запросы идут в `VITE_API_URL/api/v1` с заголовком `Authorization: Bearer <access_token>`.
Аватар грузится в bucket `avatars/<user_id>/avatar.png`, потом `PATCH /me`.
service_role на фронте нет и не должно быть.

## Что нужно от бэкенда

- #1: в `main.py` подключить `CORSMiddleware` с `FRONTEND_URL` (http://localhost:5173 и домен Vercel), роутеры с префиксом `/api/v1`.
- `FRONTEND_URL` на бэке = адрес фронта, иначе invite_link будет вести не туда.
- На Vercel `vercel.json` уже отдает index.html для всех путей (нужно для `/join/:code`).

## Эндпоинты, которые вызывает фронт

Готово у #3 (auth/groups): `/me`, `/groups`, `/groups/join`, `/groups/{id}`, `/groups/{id}/leave`, `/groups/{id}/members`.

#4 (draw), формат как в промпте:
- `GET/POST /groups/{id}/exclusions` body `{"user_id","excluded_user_id"}`, `DELETE /groups/{id}/exclusions/{exclusion_id}`
- `POST /groups/{id}/draw`, `GET /groups/{id}/draw-status`, `GET /groups/{id}/my-recipient`
- `GET /groups/{id}/reveal` (бонус) → `[{"santa_id","santa","santa_avatar","recipient_id","recipient","recipient_avatar"}]`, 409 пока рано

#5 (wishlist/chat/gifts) — форматы, под которые сделан фронт:
- `GET /groups/{id}/wishlist` → `{"id","user_id","note","items":[{"id","title","description","link","price","priority"}]}`; priority = high | medium | low
- `PATCH /groups/{id}/wishlist` body `{"note"}`
- `POST /groups/{id}/wishlist/items`, `PATCH|DELETE /groups/{id}/wishlist/items/{item_id}` body `{"title","description","link","price","priority"}`
- `GET /groups/{id}/recipient-wishlist` → то же + `"name"`
- `GET /groups/{id}/chats` → `[{"id","type":"recipient"|"santa","title","subtitle","avatar_url"}]` (для type santa title всегда "Secret Santa", avatar_url null)
- `GET/POST /groups/{id}/chats/{chat_id}/messages` → `{"id","content","is_mine","sender_label","created_at"}`
- `GET /groups/{id}/gift-status` → `{"giving":{"purchased","received"},"receiving":{"purchased","received"}}`
- `PATCH /groups/{id}/gift-status/purchased`, `PATCH /groups/{id}/gift-status/received`
- `GET /groups/{id}/progress` → `{"total","purchased","received","members","wishlists_filled"}` (последние два нужны для полоски "All wishlists are filled! 12/12", работает и до жеребьевки)

Ошибки везде `{"detail": "..."}`, фронт показывает текст detail (и массив от 422 тоже).

## Страницы

Landing, Log In / Sign Up, Dashboard, My Groups, Create Group, Join Group, `/join/:code`,
Group (Overview, Participants, Exclusions, Settings), My Wishlist, Match (мой получатель + его вишлист + статус подарка),
Anonymous chat, Reveal, Settings (имя, фото, удаление аккаунта).

## Дизайн

Сделан по макету "Giftly Secret Santa Dashboard Collection": все 9 экранов (Landing, Log In/Sign Up, Dashboard, Create Group, Group, My Wishlist, Match, Chat, Reveal).
Иллюстрации (елка, подарки, снежный шар, ветки, бант, фото участников) вырезаны из макета и лежат в `frontend/public/img`.
Шрифты: Fraunces (заголовки) и Inter (текст). Кнопка "Continue with Telegram" есть, но Supabase не умеет вход через Telegram, поэтому она показывает "coming soon".

## Языки и вишлисты

В меню «Вишлисты» каждый участник выбирает группу и заполняет свой список. После жеребьёвки там же открывается список назначенного получателя. Язык интерфейса (English, Русский, Қазақша) сохраняется в текущем браузере. Имена, переписка и пожелания отображаются на языке автора.

Для общего сайта с реальными аккаунтами примените миграции из supabase/migrations по порядку в Supabase вашего проекта. Если миграция 001 уже применена, начните с 002. В backend/.env укажите SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY и FRONTEND_URL. Серверный ключ используется только сервером. Из каталога backend установите зависимости командой `python -m pip install -r requirements.txt`, затем запустите `python -m uvicorn main:app`. Настройки frontend/.env для реального API приведены выше. В деморежиме оба аккаунта для проверки должны использовать один и тот же браузер.
