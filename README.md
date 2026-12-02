# User Account & Activity Monorepo

Fullstack monorepo built with **npm workspaces**, **Node.js / Express / PostgreSQL** (`apps/api`), and **Next.js App Router** (`apps/web`).

## Architecture

```
.
├── apps/
│   ├── api/                 # Express REST API (ESM, pg, node:crypto, node:test)
│   │   ├── src/
│   │   │   ├── config/      # PostgreSQL connection pool
│   │   │   ├── controllers/ # HTTP request/response handlers
│   │   │   ├── middlewares/ # AppError & centralized error handler
│   │   │   ├── repositories/# Parameterized SQL queries (no ORM)
│   │   │   ├── routes/      # /api route definitions
│   │   │   └── services/    # Business logic, scrypt hashing, audit logging
│   │   └── tests/           # Unit tests with mocked repository (node:test)
│   └── web/                 # Next.js App Router (pure JS + pure mobile-first CSS)
│       └── src/
│           ├── app/         # /, /register, /profile (with inline edit mode)
│           └── lib/         # Fetch client & local session helpers
├── db/
│   └── init.sql             # PostgreSQL schema (users & logs tables)
├── docker-compose.yml       # postgres:16-alpine (5432) + adminer (8080)
└── package.json             # Root workspaces + concurrently dev script
```

### Key Technical Decisions
- **Raw `pg` with parameterized queries**: Zero ORM overhead, full control over SQL (`dt_updated = CURRENT_TIMESTAMP`, `CHECK` constraints, `RETURNING` clauses).
- **Dependency-injected `userService`**: `createUserService(repo)` allows fast, isolated unit testing of business rules and audit logging with `node:test` and `node:assert/strict`.
- **Native `node:crypto` (`scryptSync` + `timingSafeEqual`)**: Secure salted password hashing without native-addon build issues (`bcrypt`).
- **Mobile-first pure CSS**: `430px` centered shell, `48px` touch-friendly inputs, light warm-paper palette (`#F2EFE9`, `#FAF8F5`, `#FFFFFF`, `#134E4A`, `#B45309`), and `DM Sans` via `next/font/google`.

## API Endpoints (`/api`)

| Method | Path         | Description                                              |
| ------ | ------------ | -------------------------------------------------------- |
| GET    | `/health`    | Health check                                             |
| POST   | `/register`  | Create user, hash password, log `create`                 |
| POST   | `/login`     | Verify credentials, log `login`                          |
| POST   | `/logout`    | Record `logout` event in `logs`                          |
| GET    | `/users/:id` | Fetch user profile and recent `logs`                     |
| PUT    | `/users/:id` | Update user, refresh `dt_updated`, log `update`          |

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Start PostgreSQL and Adminer
```bash
npm run db:up
```
- PostgreSQL runs on `localhost:5432` (`user`: `devuser`, `password`: `devpassword`, `db`: `user_challenge`).
- Adminer runs on [http://localhost:8080](http://localhost:8080) (Server: `postgres`, Username: `devuser`, Password: `devpassword`, Database: `user_challenge`).

### 3. Start Backend & Frontend concurrently
```bash
npm run dev
```
- API: [http://localhost:4000/api/health](http://localhost:4000/api/health)
- Web: [http://localhost:3000](http://localhost:3000)

### 4. Run Backend Unit Tests
```bash
npm test
```
