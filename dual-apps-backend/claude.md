# Dual Portal Backend

## Security rules (always follow)
- NEVER read, open, search, print or copy `.env` or `.env.*` files, by any tool or shell command.
- NEVER hardcode database URLs, Kafka broker URLs, passwords, or JWT secrets. Reference `process.env.*` only.
- NEVER log real JWT tokens, passwords, or `.env` values to the console.
- If a task seems to need a secret, stop and ask me.

## Architecture rules
- Two isolated MySQL connection pools (`mysql2/promise`): `adminDb` (`ADMIN_DB_URL`) and `clientDb` (`CLIENT_DB_URL`). Never mix queries across pools.
- Two separate JWT secrets: `ADMIN_JWT_SECRET` for `/api/admin/*` and `CLIENT_JWT_SECRET` for `/api/client/*` + Socket.IO.
- Staff fields in `adminDb`: `id`, `name`, `city`, `mobile`, `email`, `password_hash`, `role`.
- Request bodies are validated before any query (`src/utils/validators.js`). Clients still get `400` with a message.
- Admin roles: `SUPER_ADMIN` and `ADMIN`. Only `SUPER_ADMIN` can access `/api/admin/staff`.
- User fields in `clientDb`: `id`, `name`, `city`, `email`, `password_hash`, `mobile`, `amount` (`DECIMAL(12,2)`), `locked` (`BOOLEAN`).
- Adding funds must be atomic in MySQL: `UPDATE users SET amount = amount + ? WHERE id = ?`, followed by `SELECT id, name, city, email, mobile, amount, locked FROM users WHERE id = ?`.
- Credit history in `clientDb.credits`: `id`, `user_id`, `amount`, `balance_after`, `created_at`.
- Every protected `/api/client/*` request must verify `locked == false` (`0`) in `clientDb` and return `403` if locked.

## Kafka & Real-time rules (KafkaJS + Socket.IO)
- Use `kafkajs` (`KAFKA_BROKER`, `KAFKA_CLIENT_ID`) with one topic: `user-events`.
- Admin routes produce JSON events `{ type: 'BALANCE_UPDATED' | 'ACCOUNT_LOCKED', userId, amount }` to `user-events` after MySQL commits.
- Kafka consumer (`groupId: 'client-socket-group'`) consumes `user-events` and emits to Socket.IO room `user:<userId>`:
  - `BALANCE_UPDATED` -> emit `balance_updated` with `{ amount }`
  - `ACCOUNT_LOCKED` -> emit `account_locked`
- Authenticate Socket.IO handshake using `CLIENT_JWT_SECRET` and join socket to room `user:<userId>`.

## Stack
- Node.js, Express 5, `mysql2` (`mysql2/promise`), `kafkajs`, `socket.io`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- Scripts: `npm run dev`, `npm start`

## Folder structure
```text
src/
├── db/
│   ├── adminDb.js        mysql2/promise Pool for ADMIN_DB_URL
│   └── clientDb.js       mysql2/promise Pool for CLIENT_DB_URL
├── kafka/
│   ├── producer.js       KafkaJS producer helper (publishUserEvent)
│   └── consumer.js       KafkaJS consumer -> forwards events to Socket.IO rooms
├── middleware/
│   ├── verifyAdmin.js    verifies ADMIN_JWT_SECRET + role check helper
│   └── verifyClient.js   verifies CLIENT_JWT_SECRET + checks locked == false
├── routes/
│   ├── adminRoutes.js    /login, /users (CRUD, /add-amount, /lock), /staff
│   └── clientRoutes.js   /login, /me
├── socket.js             Socket.IO setup + user:<id> room auth
└── server.js             Express + HTTP + Socket.IO + Kafka startup
```

## API contract
- `POST /api/admin/login` -> `{ token, role }`
- `GET /api/admin/users`, `POST /api/admin/users`, `PUT /api/admin/users/:id`, `DELETE /api/admin/users/:id`
- `PATCH /api/admin/users/:id/add-amount` -> sums `{ amount }` in MySQL & produces `BALANCE_UPDATED` to Kafka
- `PATCH /api/admin/users/:id/lock` -> updates `{ locked }` in MySQL & produces `ACCOUNT_LOCKED` to Kafka if `true`
- `GET /api/admin/me` -> `{ staff }` for the signed-in admin (no `password_hash`)
- `GET /api/admin/staff`, `POST /api/admin/staff` -> `SUPER_ADMIN` only. `POST` always creates role `ADMIN`.
- `PUT /api/admin/staff/:id` -> an admin may edit their own profile; `SUPER_ADMIN` may also edit `ADMIN` accounts. Role never changes here.
- `POST /api/admin/users` and `POST /api/admin/staff` return `tempPassword` only when the server generated the password. Shown once.
- `POST /api/client/login` -> `{ token }` (`401` wrong credentials, `403` if `locked == true`)
- `GET /api/client/me` -> `{ user }` without `password_hash` (`403` if `locked == true`)
- `GET /api/client/credits` -> `{ credits: [{ id, amount, balance_after, created_at }] }`, newest first, max 100 (`403` if `locked == true`)
- Each add-amount writes a `credits` row in the same transaction as the balance change.
- Errors: `{ "message": "..." }`. `400` validation, `401` unauthenticated, `403` forbidden or locked, `404` not found, `409` duplicate email, `500` generic (details are logged, not returned).

## Socket.IO contract
- Handshake: `auth: { token }` with a client token (`CLIENT_JWT_SECRET`). Rejected with `Unauthorized` or `Account is locked`.
- `balance_updated` -> `{ amount }` (new balance)
- `account_locked` -> no payload. Server also disconnects that user's sockets.
