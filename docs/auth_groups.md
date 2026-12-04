# Участник №3 — Auth & Groups: что сделано и как этим пользоваться

> Этот файл можно целиком вставить в ChatGPT / Claude / Cursor вместе с общим промптом команды. В нём есть всё, что нужно знать про мою часть: таблицы, функции, API, правила и что из этого должны учесть №1, №2, №4, №5, №6.

Ветка: `feature/auth-groups`. Стек и названия — строго по общему промпту (FastAPI, Supabase, `/api/v1`, ошибки `{"detail": "..."}`).

## 1. Что сделано

| Файл | Что внутри |
|---|---|
| `supabase/migrations/001_auth_groups.sql` | таблицы `profiles`, `groups`, `group_members`; триггер «новый пользователь → профиль»; функции `create_group_with_organizer`, `join_group_by_code`, `leave_group`, `delete_account` с блокировкой группы; триггер, который замораживает состав после жеребьёвки; RLS; bucket `avatars` |
| `backend/security.py` | `get_current_user`, `require_group_member`, `require_group_organizer` — для всех модулей |
| `backend/modules/auth/` | `GET / PATCH / DELETE /api/v1/me` |
| `backend/modules/groups/` | `/api/v1/groups...` (6 запросов) |
| `backend/database.py` | минимальная версия для №1 (`get_service_client`, `get_user_client`) |
| `backend/tests/test_auth.py`, `test_groups.py`, `auth_groups_fakes.py`, `conftest.py` | 66 тестов pytest |

**Проверки:**
- `pytest`: 66 из 66;
- SQL-миграция прогнана на настоящем движке PostgreSQL (PGlite) с заглушками схем Supabase `auth` и `storage`: 53 сценария из 53 — RLS, права, блокировки, каскады, повторный запуск миграции;
- линтер pyflakes чистый;
- независимое ревью кода: найдено 6 проблем, все исправлены.

**Не проверено:** миграция не запускалась на нашем настоящем проекте Supabase. Первое, что нужно сделать, — шаг 3.1.

## 2. Как это работает

1. Регистрация и вход — на frontend через `supabase-js`. Backend паролей не видит, Supabase хранит их как bcrypt-хеши.
2. Frontend шлёт в FastAPI заголовок `Authorization: Bearer <access_token>`.
3. `security.py` проверяет подпись токена: по публичным ключам Supabase (JWKS), а для старых HS256-проектов — запросом в Supabase Auth. `user_id` берётся **только** из токена, роль — **только** из базы.
4. Backend ходит в базу с `service_role` (RLS не действует), поэтому права проверяет сам через `require_group_member` / `require_group_organizer`.
5. RLS — вторая линия защиты: с anon-ключом и своим токеном человек видит только свои группы и их участников и **не может писать ничего**.

## 3. Запуск

1. Supabase → SQL Editor → вставить весь `001_auth_groups.sql` → Run. Повторный запуск безопасен.
2. Supabase → Authentication → Email: включено. Для хакатона выключить **Confirm email**, иначе жюри застрянет на подтверждении почты.
3. `backend/.env` (не коммитить):
   ```
   SUPABASE_URL=https://<project>.supabase.co
   SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   FRONTEND_URL=https://<наш-фронт>.vercel.app
   ```
4. Тесты: `cd backend && python -m pytest tests/test_auth.py tests/test_groups.py -q`

## 4. API (`/api/v1`, все запросы с токеном)

Коды: 401 — нет или плохой токен; 404 — группы нет **или ты не участник** (не раскрываем, что группа существует); 403 — участник, но не организатор; 409 — конфликт состояния; 422 — валидация; 503 — Supabase Auth недоступен.

| Метод | Путь | Кто | Тело → ответ |
|---|---|---|---|
| GET | `/me` | любой | → `Profile` |
| PATCH | `/me` | любой | `{"name"?: 1..50, "avatar_url"?: "https://..." \| null}` → `Profile` |
| DELETE | `/me` | любой | → `{"detail":"Account deleted"}`; 409, если человек в группе, где жеребьёвка прошла, а дата вручения ещё не наступила |
| GET | `/groups` | любой | → `[Group]` мои группы |
| POST | `/groups` | любой | `GroupCreate` → 201 `Group`; создатель — организатор и участник |
| POST | `/groups/join` | любой | `{"invite_code":"ABC123"}` → `Group` + `"already_member"`; 404 — неверный код; 409 — после жеребьёвки |
| GET | `/groups/{group_id}` | участник | → `Group` |
| PATCH | `/groups/{group_id}` | организатор | поля `GroupCreate`; после `drawn` — только `name`, `description`, `exchange_date` |
| POST | `/groups/{group_id}/leave` | участник | 409 для организатора и после жеребьёвки |
| GET | `/groups/{group_id}/members` | участник | → `[{"user_id","name","avatar_url","role","joined_at"}]` |

```json
Profile = {"id","name","avatar_url","email","created_at"}
GroupCreate = {"name":"AITU Secret Santa","description":"Let's exchange gifts!","budget":10000,"currency":"KZT",
               "draw_date":"2026-12-20T18:00:00+05:00","exchange_date":"2026-12-25T18:00:00+05:00"}
Group = {"id","name","description","organizer_id","budget","currency","draw_date","exchange_date",
         "invite_code","invite_link","status":"pending|drawn|completed","created_at","my_role":"organizer|member","member_count"}
```
Правила: даты в ISO 8601 **с часовым поясом**; `exchange_date > draw_date`, вручение в будущем; `budget > 0`; `currency` — 3 заглавные буквы; `description` до 500 символов. Лишние поля (`organizer_id`, `status`, `invite_code`) дают 422 — их нельзя подставить с клиента.

## 5. Что сделать каждому

### №1 — Team Lead
- В `main.py`:
  ```python
  from modules.auth.router import router as auth_router
  from modules.groups.router import router as groups_router
  app.include_router(auth_router, prefix="/api/v1")
  app.include_router(groups_router, prefix="/api/v1")
  ```
  Импортировать именно `modules.X.router`, а не `modules.X`, иначе будет циклический импорт с `security.py`.
- `requirements.txt`: `fastapi`, `uvicorn[standard]`, `supabase`, `pyjwt[crypto]`, `httpx`, `python-dotenv`, `pytest` и **`opentelemetry-api<1.46`**. Без этой строки свежая FastAPI падает на каждом запросе (`TypeError: get_logger()`).
- CORS: разрешить `FRONTEND_URL`.
- `database.py` можно заменить, но имена `get_service_client()` и `get_user_client(token)` должны остаться.

### №2 — Frontend (сверено с макетами Giftly)
```js
await supabase.auth.signUp({ email, password, options: { data: { name } } }) // профиль создаётся сам
await supabase.auth.signInWithPassword({ email, password })
const { data: { session } } = await supabase.auth.getSession()
fetch(`${VITE_API_URL}/api/v1/groups`, { headers: { Authorization: `Bearer ${session.access_token}` } })
```
- **Create Group:** поле Description поддержано (`description`). Даты отправлять с часовым поясом: `new Date(...).toISOString()` подходит.
- **Dashboard:** «12 participants · Budget 10 000 ₸» — это `member_count`, `budget` и `currency` из `GET /groups`. Бейджи: `status = pending` → «Waiting for draw», `drawn` → «Draw completed».
- **Join:** ссылка `invite_link` = `FRONTEND_URL/join/<код>`. Страница `/join/:code` вызывает `POST /groups/join`; если пользователь не вошёл — сначала вход, потом вернуть его на эту же ссылку.
- **Аватар:** `supabase.storage.from('avatars').upload(`${user.id}/avatar.png`, file, { upsert: true })` → `getPublicUrl` → `PATCH /me {"avatar_url": url}`. В чужую папку загрузить нельзя.
- **Кнопка «Continue with Telegram»:** Supabase не поддерживает вход через Telegram из коробки. ТЗ разрешает вход по почте. **Убрать кнопку** или сделать её неактивной — нерабочая кнопка на показе выглядит плохо.
- **«All wishlists are filled 12/12»** — это данные №5 (вишлисты), не мои.
- Ошибки: показывать `detail` из ответа. 409 при вступлении — «Жеребьёвка уже прошла».

### №4 — Draw
```python
from security import require_group_organizer, require_group_member

@router.post("/groups/{group_id}/draw")
def run_draw(access=Depends(require_group_organizer)):
    access.user_id, access.group_id, access.role, access.group  # group — строка groups
```
- **Жеребьёвка одной plpgsql-функцией (RPC).** Первая строка: `select * from groups where id = p_group_id for update;`, потом проверка `status = 'pending'`. Участников брать из `group_members` внутри этой же функции, вставить `draw_results`, поставить `status = 'drawn'`.
- Мои join / leave / delete_account берут ту же блокировку, а триггер `group_members_frozen` в базе не даст добавить или убрать участника после `drawn`. Поэтому состав во время и после жеребьёвки не меняется.
- В `draw_results` включить RLS и политику только `giver_id = auth.uid()`.
- `exclusions`: проверять, что оба человека состоят в группе. При выходе из группы мои функции сами чистят `draw_exclusions` этого человека, если таблица уже есть.
- FK на `profiles(id)` и `groups(id)` — с `on delete cascade`.

### №5 — Wishlist, Chat, Gifts, Notifications
- Для каждого пути с `{group_id}` использовать `Depends(require_group_member)`.
- При выходе из группы его `wishlists` удаляются автоматически (если таблица уже есть). FK — с `on delete cascade`.
- На `messages`, `gift_statuses`, `wishlists`, `wishlist_items`: включить RLS и **не давать политик на select** — читать только через API, где убран `sender_id`.
- В макете у позиций вишлиста есть приоритет High / Medium / Low, а в общей схеме `wishlist_items` такого поля нет. Нужно согласовать (например, `priority text check (priority in ('high','medium','low'))`).
- Уведомления обязательны по ТЗ (жеребьёвка, новое сообщение, приближение даты). Для напоминания нужен планировщик: cron на Render, GitHub Actions по расписанию или pg_cron в Supabase. Email брать из `auth.users` через service_role.

### №6 — QA и деплой
Проверить руками на развёрнутом приложении:
- чужой токен → `GET /groups/{чужая}` = 404, `PATCH` от участника = 403;
- вступить по коду после жеребьёвки = 409; выйти организатору = 409;
- `DELETE /me` во время активного обмена = 409;
- прямой запрос в Supabase REST с anon-ключом и своим токеном: `insert` в `groups` / `group_members` запрещён, чужие группы не видны;
- протухший или поддельный токен = 401.

Render free засыпает через 15 минут без запросов: за 5 минут до показа открыть `/api/v1/health`.

## 6. Риски и что уже предотвращено

| Риск | Что сделано |
|---|---|
| Кто-то вступит в группу прямо во время жеребьёвки | блокировка строки группы `FOR UPDATE` в join / leave / delete; триггер замораживает состав после `drawn` на уровне базы |
| Организатор правит бюджет или даты одновременно с жеребьёвкой | обновление выполняется только при неизменном статусе, иначе 409 |
| Удаление аккаунта ломает уже разыгранные пары | `delete_account` блокирует группы и отказывает до даты вручения |
| Пользователь пишет в профиль напрямую в обход валидации | политики update на `profiles` нет; в базе стоят CHECK на длину имени и `https://` у аватара |
| Перебор чужих аватаров и id через Storage | список файлов виден только в своей папке, anon не видит ничего |
| Поддельный заголовок токена валит сервер (500) | алгоритм берётся из ключа, а не из заголовка → 401 |
| Токен удалённого пользователя → 500 | ошибка FK превращается в 401 |
| Supabase Auth лежит → непонятный 401 | отдаём 503 |
| Анонимные пользователи Supabase | отклоняются (401) |
| `opentelemetry-api 1.46` ломает FastAPI | зафиксировать `<1.46` в `requirements.txt` (№1) |

**Известные ограничения, оставлены сознательно:**
- нет ограничения частоты запросов на `/groups/join`: кодов 32⁶ ≈ 1 млрд, для хакатона достаточно;
- при удалении аккаунта организатора удаляются и его завершённые группы (`organizer_id` по контракту `NOT NULL`);
- статус `completed` никто не ставит — дата вручения проверяется напрямую.
