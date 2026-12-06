# Giftly — integrated snapshot

Объединённый исходный код из giftly-languages-wishlists и модуля участника №4. Это не Git-клон и не готовый production-релиз.

## Запуск на Windows (PowerShell)
1. Python 3.12 и Node.js LTS. Откройте папку Giftly в VS Code.
2. Для новой пустой базы Supabase выполните SQL из supabase/migrations в порядке 001, 002, 003. **Если старая 003_draw_for_wishlists.sql уже применена, не запускайте новую 003 поверх неё:** схемы различаются, нужна отдельная миграция с сохранением данных. Не удаляйте существующие таблицы.
3. Backend (из корня):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```
Заполните .env реальными значениями Supabase (service role только на сервере). Затем:
```powershell
python -m pytest -q
python -m uvicorn main:app --reload
```
4. В отдельном терминале из корня:
```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```
Заполните публичные Supabase URL и anon key, оставьте VITE_USE_MOCK=false. Затем `npm run dev`. API: http://localhost:8000/docs; frontend: http://localhost:5173.

## Что изменено
- Оставлена одна реализация draw: backend/modules/draw; подключена в main.py. Старый groups/draw.py и его SQL заменены. Новая миграция называется 003_draw.sql, поскольку 002 уже занята вишлистами.
- Вишлист получателя использует новый DrawRepository. До жеребьёвки возвращается 404. Маршрут reveal больше не показывает чужие пары, вместо этого ведёт к собственному получателю.
- Добавлены .gitignore, backend/.env.example, health endpoint, зависимости pytest и ограничение opentelemetry-api по рекомендации №3.
- 58 тестов draw прошли локально; Python compileall прошёл. Общий pytest не собрался из-за отсутствия postgrest в окружении проверки. Frontend build и живой Supabase не проверены.
- Backend чата, статусов, уведомлений и автоматического запуска жеребьёвки по дате ещё отсутствует. Некоторые экраны будут показывать ошибки API до реализации. Mock-режим не является доказательством работы backend.
- Старые документы в docs могут описывать предыдущие версии контрактов; текущий код и этот README имеют приоритет.

## Git
ZIP не содержит .git. Клонируйте настоящий командный репозиторий, создайте согласованную интеграционную ветку и переносите изменения после сравнения с актуальным GitHub. Не заменяйте чужую работу без согласования. Не коммитьте .env. Не используйте force push.
