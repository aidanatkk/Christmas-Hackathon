# Участник №4 — Draw Algorithm: интеграция

Ветка `feature/draw`. Python + FastAPI, общие `database.py` и `security.py` участника №3. Префикс `/api/v1`. Отдельное приложение не создаётся.

## Файлы
- `backend/modules/draw/algorithm.py` — randomized bipartite matching, SystemRandom, двусторонние исключения, минимум 3 участника. Не гарантирует равномерность всех допустимых распределений.
- `router.py`, `models.py`, `service.py`, `repository.py` — API, валидация, бизнес-логика, RPC.
- `supabase/migrations/003_draw.sql` — таблицы, ограничения, RLS, серверные RPC.
- `backend/tests/test_algorithm.py`, `test_draw_service.py` — 58 локальных тестов, все прошли. Включая сравнение с полным перебором для 30 наборов исключений.

## Интеграция №1
После 001_auth_groups.sql выполнить 003_draw.sql в Supabase SQL Editor на тестовом проекте. Не заменять существующие общие файлы. Если таблицы draw уже созданы с другой схемой, сначала согласовать миграцию.
В backend/main.py:
```python
from modules.draw.router import router as draw_router
app.include_router(draw_router, prefix="/api/v1")
```
Зависимости те же, что у №3 (FastAPI, Supabase SDK, Pydantic, pytest, PyJWT, httpx, python-dotenv; postgrest входит в SDK). Используется get_service_client() и GroupAccess с user_id, group_id. Ключ service_role только на сервере.

Тесты из backend:
```bash
python -m pytest tests/test_algorithm.py tests/test_draw_service.py -q
```

## API для №2
Все запросы с Authorization: Bearer ACCESS_TOKEN. Пути ниже относительны /api/v1.

| Метод | Путь | Доступ | Ответ |
|---|---|---|---|
| POST | /groups/{group_id}/draw | организатор | 200 {"success":true,"status":"drawn","participant_count":6} |
| GET | /groups/{group_id}/my-recipient | участник | 200 {"receiver_id":"uuid","name":"Anna","avatar_url":null} или JSON null |
| GET | /groups/{group_id}/draw-status | участник | 200 {"status":"pending","participant_count":6} |
| GET | /groups/{group_id}/exclusions | организатор | 200 [{"id":"uuid","user_id":"uuid","excluded_user_id":"uuid"}] |
| POST | /groups/{group_id}/exclusions | организатор | 201 объект исключения |
| DELETE | /groups/{group_id}/exclusions/{exclusion_id} | организатор | 204 без тела |

POST draw без тела. POST exclusions принимает {"user_id":"uuid","excluded_user_id":"uuid"}. UUID реальные, не буквальная строка uuid. Порядок ID исключения нормализуется; исключение действует в обе стороны. Ошибки detail: 401 неверный токен, 404 нет группы/членства или исключения, 403 не организатор, 400 неверное исключение, 409 конфликт/невозможное распределение/повторный запуск, 422 валидация, 503 ошибка RPC. При изменении состава во время расчёта повторить запрос вручную. До жеребьёвки my-recipient возвращает null. Кнопку запуска показывать организатору при pending. Никаких пар в ответе запуска.

## База для №3 и №5
`draw_results`: id, group_id, giver_id, receiver_id, created_at. Уникальны (group_id,giver_id) и (group_id,receiver_id). FK на groups/profiles с ON DELETE CASCADE.
`draw_exclusions`: id, group_id, user_id, excluded_user_id, created_at. Канонический порядок UUID, уникальная пара в группе.

№3: join/leave/delete_account из 001 остаются без изменений. Используем ту же блокировку groups FOR UPDATE. При выходе №3 удаляет исключения. Python рассчитывает пары по снимку состава и исключений; draw_commit повторно блокирует группу, проверяет организатора, pending, точное совпадение снимка, полноту и допустимость пар, затем вставляет все пары и меняет статус одной транзакцией. Это сознательное отличие от предложения №3 вычислять алгоритм внутри PL/pgSQL: алгоритм остаётся на Python, атомарность сохранена, устаревший снимок отклоняется. Изменение исключений также блокирует строку группы. Не менять состав/исключения напрямую через service_role в обход согласованных RPC.

№5: использовать draw_results только на сервере после проверки членства и отношения к конкретной паре. Для исходящего подарка фильтровать group_id + giver_id=current_user; для входящего group_id + receiver_id=current_user. Не отдавать входящий giver_id, исходные записи messages или идентифицирующие метаданные. Для чата лучше безопасный polling. Уведомление о жеребьёвке отправлять после успешного commit, без раскрытия пары; механизм уведомлений согласовать с №1/№5. Статусы подарков и уведомления не создаются этим модулем.

## Безопасность и проверки №6
- RPC доступны только service_role; RLS draw_results разрешает SELECT только giver_id=auth.uid(); клиентские изменения запрещены; draw_exclusions полностью закрыта от прямого клиентского доступа.
- Проверить на 4–6 реальных аккаунтах: чужая группа 404; запуск участником 403; каждый видит только свою пару; организатор не видит чужих пар; прямой REST SELECT с чужим giver_id пуст; INSERT/UPDATE/DELETE и вызов RPC обычным токеном запрещены.
- Два одновременных запуска: один 200, второй 409; вступление/выход/изменение исключений одновременно с запуском: либо изменение до снимка, либо 409, либо после завершения отказ. Проверить отсутствие частично записанных результатов при ошибке.
- Проверить невозможные исключения, повторный запуск, удаление исключения из чужой группы, дубликат в обратном порядке, отсутствие получателя до жеребьёвки.

## Ограничения
Локально выполнены 58 тестов алгоритма и сервиса с fake repository. SQL и реальный REST/JWT/RLS, совместный запуск с №3, конкурентные запросы и деплой пока не проверены: нет Supabase credentials, SDK в текущем окружении отсутствует. Не считать модуль production-ready до интеграционных проверок. Автоматический запуск по дате и уведомления не реализованы здесь; ручной запуск соответствует основному сценарию MVP. Раскрытие пар не реализовано. Не публиковать реальные пары в логах.
