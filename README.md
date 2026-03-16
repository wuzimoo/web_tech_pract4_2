# Лабораторна робота №4 (Частина 2)

**Тема:** Підключення бази даних (MongoDB + Mongoose) для Express API.

## Що реалізовано

### Base
- Підключення Express.js до MongoDB через Mongoose.
- `GET /events` — отримання подій з БД.
- `GET /participants/:eventId` — отримання учасників конкретної події.

### Middle
- Offset-based пагінація для `events` і `participants` через `skip/limit`.
- Сортування на рівні БД через `.sort()`.
- Валідація параметрів `page`, `limit`, `sort`, `order`.

### Advanced
- Cursor-based пагінація для `events` (`GET /events/cursor`).
- Додатково: cursor-based пагінація для `participants` (`GET /participants/:eventId/cursor`).
- Індекси:
  - `Event`: `date`, `title`
  - `Participant`: `eventId`, `email`

## Структура проєкту

```text
express_db_lab4_part2/
  package.json
  README.md
  .env.example
  nodemon.json
  src/
    server.js
    app.js
    db/
      connect.js
    models/
      Event.js
      Participant.js
    middleware/
      requestLogger.js
      validateQuery.js
      errorHandler.js
    routes/
      events.routes.js
      participants.routes.js
  scripts/
    seed.js
```

## Вимоги

- Node.js >= 18
- MongoDB (локально або через Docker)

## Запуск MongoDB через Docker (рекомендовано)

```bash
docker run -d \
  --name web-tech-mongo \
  -p 27017:27017 \
  -v web_tech_lab4_part2_data:/data/db \
  mongo:7
```

Перевірка:

```bash
docker ps
```

Зупинка/видалення контейнера:

```bash
docker stop web-tech-mongo
docker rm web-tech-mongo
```

## Як запустити проєкт

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

Для production-режиму:

```bash
npm start
```

## Конфігурація `.env`

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/web_tech_lab4_part2
```

## API Endpoints

### 1) Отримати список подій (offset)

`GET /events?page=1&limit=10&sort=date&order=desc`

Приклад:

```bash
curl "http://localhost:3000/events?page=1&limit=10&sort=date&order=desc"
```

### 2) Події з cursor-based пагінацією

Перший запит:

```bash
curl "http://localhost:3000/events/cursor?limit=10"
```

Наступна сторінка (передати `nextCursor` з попередньої відповіді):

```bash
curl "http://localhost:3000/events/cursor?limit=10&cursor=<id>"
```

Cursor з порядком:

```bash
curl "http://localhost:3000/events/cursor?limit=10&cursor=<id>&order=desc"
```

> Важливо: cursor-пагінація реалізована по `_id`, що робить її стабільною для нескінченного скролу. На відміну від offset, при вставках/видаленнях нових записів між запитами ризик пропусків або дублів суттєво менший.

### 3) Учасники події (offset)

```bash
curl "http://localhost:3000/participants/<eventId>?page=1&limit=10&sort=createdAt&order=asc"
```

### 4) Учасники події (cursor, додатково)

```bash
curl "http://localhost:3000/participants/<eventId>/cursor?limit=10"
curl "http://localhost:3000/participants/<eventId>/cursor?limit=10&cursor=<id>"
```

## Формати відповідей

### `GET /events` (offset)

```json
{
  "page": 1,
  "limit": 10,
  "total": 52,
  "totalPages": 6,
  "sort": "date",
  "order": "asc",
  "items": []
}
```

### `GET /events/cursor`

```json
{
  "limit": 10,
  "nextCursor": "65f5d6de9db3d9f1307239fa",
  "items": []
}
```

### `GET /participants/:eventId`

```json
{
  "page": 1,
  "limit": 10,
  "total": 20,
  "totalPages": 2,
  "sort": "createdAt",
  "order": "asc",
  "items": []
}
```

## Валідація та обробка помилок

- `page >= 1`
- `limit` у межах `1..50`
- `sort` та `order` тільки дозволені значення
- `eventId` та `cursor` мають бути валідними `ObjectId`
- Якщо `events` порожні: `200` з `items: []`
- Якщо `eventId` не існує в БД: `404 { "error": "Event not found" }`
- Централізований `errorHandler`:
  - у `development` повертає повідомлення помилки
  - у `production` повертає `Internal Server Error`

## Seed-скрипт

Команда:

```bash
npm run seed
```

Що робить скрипт:
- підключається до БД;
- очищає `events` і `participants`;
- створює 40–60 подій з різними датами (діапазон ~60 днів);
- створює 5–25 учасників на кожну подію;
- виводить статистику;
- коректно закриває підключення.

## Мінімум 10 тест-кейсів

1. `GET /events` без параметрів → `200`, `page=1`, `limit=10`.
2. `GET /events?page=0` → `400` (невалідний `page`).
3. `GET /events?limit=100` → `400` (невалідний `limit`).
4. `GET /events?sort=unknown` → `400`.
5. `GET /events?order=up` → `400`.
6. `GET /events/cursor?limit=10` → `200`, повертає `nextCursor` або `null`.
7. `GET /events/cursor?cursor=bad_id` → `400`.
8. `GET /participants/<validEventId>?page=1&limit=10` → `200`.
9. `GET /participants/not_object_id` → `400`.
10. `GET /participants/<validObjectIdButMissingEvent>` → `404 Event not found`.
11. `GET /participants/<eventId>/cursor?limit=10` → `200`.
12. `GET /participants/<eventId>/cursor?cursor=bad_id` → `400`.

## Контрольні питання

### 1) Різниця SQL vs NoSQL
SQL — реляційна модель, жорстка схема, зв’язки через таблиці і `JOIN`. NoSQL (MongoDB) — документна модель, гнучка схема, зручно для швидкої еволюції структури даних.

### 2) Пагінація LIMIT/OFFSET та limit/skip
У SQL використовують `LIMIT/OFFSET`, у MongoDB — `limit/skip`. Ідея однакова: пропустити N записів і взяти M. Мінус — на великих зміщеннях продуктивність може падати.

### 3) Що таке ORM/ODM і навіщо
ORM/ODM — абстракція для роботи з БД через моделі замість сирих запитів. У MongoDB використовують ODM (Mongoose): валідація, схеми, хуки, індекси, зручні CRUD-операції.

### 4) Connection Pool і продуктивність
MongoDB driver тримає пул з’єднань. Повторне використання з’єднань зменшує накладні витрати на connect/disconnect, підвищує throughput і стабільність під навантаженням. Важливо правильно підібрати pool size під навантаження.

### 5) Як спроектувати schema Event
Виділити обов’язкові поля (`title`, `description`, `date`, `organizer`), додати валідацію (`minlength`, `required`), timestamps, та індекси на поля, що часто використовуються у фільтрі/сортуванні (`date`, `title`).

### 6) SQL injections і як ORM/ODM допомагають
Ін’єкції виникають при конкатенації рядків запиту. ORM/ODM зменшують ризик через параметризований/структурований API запитів і валідацію. Але валідацію вводу все одно потрібно робити.

### 7) Навіщо seed-скрипти і які дані
Seed потрібен для швидкого наповнення БД тестовими даними та відтворюваних перевірок. У цій роботі генеруються 40–60 подій і 5–25 учасників на кожну подію.

### 8) Транзакції (MongoDB sessions) — коротко
Транзакції в MongoDB (через `session`) дозволяють атомарно виконувати кілька операцій. Корисно, коли потрібно гарантувати консистентність між кількома колекціями.

### 9) Cursor-based vs offset-based — коли що
Offset зручний для класичних сторінок (`page 1,2,3`). Cursor краще для infinite scroll і великих наборів даних — він стабільніший і швидший при поступовому перегортанні.

### 10) Індекси і вплив на читання/запис
Індекси прискорюють читання (фільтрація/сортування), але уповільнюють запис (бо індекс теж треба оновити) і займають додаткову пам’ять/диск. Потрібен баланс і індексація лише потрібних полів.

## Graceful shutdown

Сервер обробляє `SIGINT`/`SIGTERM`:
- зупиняє HTTP сервер;
- закриває Mongoose connection;
- завершує процес коректно.

