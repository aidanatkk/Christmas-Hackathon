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
Демо-аккаунты, пароль `demo1234`: aigerim@demo.kz, dastan@demo.kz, amir@demo.kz, dana@demo.kz, nurlan@demo.kz, aliya@demo.kz.
- "Office Party 2026" (код XMAS26) — 6 человек, жеребьевки еще не было, организатор Aigerim.
- "Family Christmas" (код FAM777) — жеребьевка уже прошла, организатор Dastan.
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
- `GET /groups/{id}/reveal` (бонус) → `[{"santa": "Name", "recipient": "Name"}]`, 409 пока рано

#5 (wishlist/chat/gifts) — форматы, под которые сделан фронт:
- `GET /groups/{id}/wishlist` → `{"id","user_id","note","items":[{"id","title","link","price","priority"}]}`; priority = high | medium | low
- `PATCH /groups/{id}/wishlist` body `{"note"}`
- `POST /groups/{id}/wishlist/items`, `PATCH|DELETE /groups/{id}/wishlist/items/{item_id}` body `{"title","link","price","priority"}`
- `GET /groups/{id}/recipient-wishlist` → то же + `"name"`
- `GET /groups/{id}/chats` → `[{"id","type":"recipient"|"santa","title","subtitle"}]` (для type santa title всегда "Secret Santa")
- `GET/POST /groups/{id}/chats/{chat_id}/messages` → `{"id","content","is_mine","sender_label","created_at"}`
- `GET /groups/{id}/gift-status` → `{"giving":{"purchased","received"},"receiving":{"purchased","received"}}`
- `PATCH /groups/{id}/gift-status/purchased`, `PATCH /groups/{id}/gift-status/received`
- `GET /groups/{id}/progress` → `{"total","purchased","received"}`

Ошибки везде `{"detail": "..."}`, фронт показывает текст detail (и массив от 422 тоже).

## Страницы

Landing, Log In / Sign Up, Dashboard, My Groups, Create Group, Join Group, `/join/:code`,
Group (Overview, Participants, Exclusions, Settings), My Wishlist, Match (мой получатель + его вишлист + статус подарка),
Anonymous chat, Reveal, Settings (имя, фото, удаление аккаунта).
