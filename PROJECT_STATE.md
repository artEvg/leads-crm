# Состояние проекта Leads CRM

## Текущий шаг
2 — Зависимости установлены и проверены.

## Стек
- Клиент: React 19.3.1, React DOM 19.3.1, Vite 8.4.5, JavaScript.
- Клиентские пакеты: react-router-dom 7.18.8, react-toastify 11.2.0.
- Сервер: Node.js 20 LTS, Express 5.3.0, ES modules.
- База данных: MongoDB Atlas, Mongoose 9.13.6.
- Валидация: Zod 4.6.7.
- Авторизация: bcryptjs 3.0.3, jsonwebtoken 9.0.3, cookie-parser 1.4.7.
- Серверные утилиты: cors 2.8.6, dotenv 18.0.10, p-limit 7.3.3.
- Разработка и тестирование: nodemon 3.1.14, Vitest 5.1.2.

## Ограничения
- Без TypeScript, Next.js, Docker, Prisma и SQL-баз данных.
- Без SMTP, nodemailer, ботов, SMS-шлюзов и автоматической отправки сообщений.
- Контакты открываются вручную через подготовленные ссылки.
- Уведомления интерфейса: react-toastify.

## Файлы и папки
- client/ — Vite React-проект.
- client/package.json — зависимости клиента.
- server/ — Node.js-проект с ES modules.
- server/package.json — зависимости сервера.
- PROJECT_STATE.md — текущий файл состояния.

## Проверки
- client: npm ls --depth=0 — успешно.
- server: npm ls --depth=0 — успешно.
- server: npm ls express — Express 5.3.0.

## Известные проблемы
- Нет.

## Дальше
1. Проверить сгенерированные package.json.
2. Установить и настроить Tailwind CSS 4 через @tailwindcss/vite.
3. Создать базовый интерфейс и подключить уведомления.