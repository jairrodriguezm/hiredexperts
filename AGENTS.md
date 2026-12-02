# AGENTS.md

Project rules, architecture, and conventions for this monorepo.

## Monorepo Structure
- Managed with **npm workspaces** (`apps/*`):
  - `apps/api`: Express REST API (Node.js ES Modules, pure JavaScript).
  - `apps/web`: Next.js App Router frontend (TypeScript, Tailwind CSS v4, no UI component libraries).
  - `db/init.sql`: PostgreSQL schema initialized automatically by Docker.
  - `docker-compose.yml`: Local PostgreSQL 16 + Adminer.

## Backend (`apps/api`) Conventions
- **Layered Architecture** — keep responsibilities strictly separated:
  - `src/config/db.js`: `pg` `Pool` setup and `query` helper.
  - `src/middlewares/errorHandler.js`: `AppError` class and centralized Express error middleware with console logging.
  - `src/repositories/userRepository.js`: Parameterized SQL queries only (`$1, $2, ...`). **Do not** add ORMs (no Prisma, TypeORM, Sequelize, etc.) and **do not** place business logic here.
  - `src/services/userService.js`: Business rules, input validation, password hashing via `node:crypto` (`scryptSync` + `randomBytes` + `timingSafeEqual`), and mandatory audit logging (`create`, `login`, `logout`, `update`) into `logs`. Accepts an optional repository for unit testing.
  - `src/controllers/userController.js`: Thin HTTP handlers delegating to `userService` and forwarding errors via `next(err)`.
  - `src/routes/userRoutes.js`: Express router mounted under `/api`.
- **Testing**:
  - Unit tests live in `apps/api/tests/*.test.js` using native `node:test` and `node:assert/strict` with a mocked repository.
  - Do not introduce heavy test frameworks (no Jest, Vitest, etc.).

## Frontend (`apps/web`) Conventions
- **TypeScript + Tailwind CSS**: Use Next.js App Router `.tsx`/`.ts` files and Tailwind CSS v4 (`@theme` tokens in `src/app/globals.css`). Do not add third-party UI libraries.
- **Mobile-first Layout**: All pages render inside a centered `max-width: 430px` shell with `48px` tall inputs.
- **Theme & Palette**:
  - Page background: `#F2EFE9`
  - Shell surface: `#FAF8F5`
  - Card background: `#FFFFFF` with `#E2DDD4` border
  - Primary color: `#134E4A`
  - Accent color: `#B45309`
  - Font: `DM Sans` via `next/font/google`
- **Views**:
  - `/` — Login
  - `/register` — Create Account (`name`, `phoneNumber`, `email`, `password`)
  - `/profile` — Profile details (`dt_created`, `dt_updated`), inline Edit mode toggle (`name`, `phoneNumber`, `email`), recent activity logs, and Logout action.
