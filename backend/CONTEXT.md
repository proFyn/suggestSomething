# Project Context — Social Recommendation Platform

## 1. Product Overview
A performant, distraction-free social recommendation platform (no comments). Users share recommendations ("suggestions") across curated categories, like and bookmark suggestions, and follow other users.

## 2. Tech Stack & Infrastructure
* **Backend:** Node.js, TypeScript, Express, Drizzle ORM (`pg` Pool), Zod
* **Database:** PostgreSQL 16 (`postgres:16-alpine` via Docker Compose)
* **Cache / Sessions:** Redis (to be added to Docker Compose)
* **Reverse Proxy / Static Media:** Nginx (serves `/uploads` in production)
* **Local Dev Setup:** `backend/docker-compose.dev.yml` and a single `backend/.env` (validated via `backend/src/config/env.ts` using Zod + `dotenv`, skipping file loading when `APP_STAGE=production`).

## 3. Database Architecture (Completed & Migrated)
6-table schema defined in `backend/src/db/schema.ts` with `drizzle-kit` migrations applied and initial categories seeded:

1. **`users`**: UUID PK, `google_id`, `email`, `username`, `pfp_url`, `bio`, `role` (`user` | `admin`), `is_banned`, counter caches (`followers_count`, `following_count` with `>= 0` CHECK constraints).
2. **`categories`**: `slug` as natural PK, `name`, `description`, `sort_order`, `is_active`.
3. **`suggestions`**: UUID PK, `user_id` (FK -> `users` CASCADE), `category_slug` (FK -> `categories` RESTRICT / UPDATE CASCADE), `title`, `description`, `image_url`, `external_links` (`text[]`), `tags` (`text[]`), `likes_count` (`>= 0` CHECK).
4. **`likes`**: Composite PK `(user_id, suggestion_id)`, index on `suggestion_id`.
5. **`bookmarks`**: Composite PK `(user_id, suggestion_id)`, index on `(user_id, created_at DESC)`.
6. **`follows`**: Self-referencing N:M with composite PK `(follower_id, following_id)`, `CHECK (follower_id <> following_id)`, custom index `(following_id, created_at DESC)` for reverse follower lookups.

### Query & Integrity Conventions
* **Query style:** Use Drizzle's SQL-like builder (`db.select().innerJoin().leftJoin()`). Do **not** add Drizzle `relations()` unless explicitly needed.
* **Pagination:** Cursor-based pagination backed by composite indexes:
  * Latest: `(created_at DESC, id DESC)`
  * Top: `(likes_count DESC, id DESC)`
  * Category Latest / Top, User Latest
  * GIN index on `suggestions.tags` for tag filtering.
* **Counter caches:** Always update `likes_count`, `followers_count`, and `following_count` inside atomic database transactions alongside the corresponding insert/delete.
* **DB Pool:** Export both `pool` and `db` from `backend/src/db/index.ts` for scripts and graceful `SIGTERM` shutdown.

## 4. Auth & Media Plan
* **Auth:** Google OAuth 2.0 (no password hashing / no bcrypt).
* **Tokens:** Dual JWT strategy — short-lived access token (`15m`, `JWT_ACCESS_SECRET`) + refresh token (`7d`, `JWT_REFRESH_SECRET`), with Redis backing token revocation / session state.
* **Uploads:** Local bind mount (`UPLOAD_DIR=./uploads` in dev), served via Nginx `/uploads` in production.

## 5. Current Progress & Next Steps
* **Done:**
  * PostgreSQL 16 containerized & health-checked in `backend/docker-compose.dev.yml`
  * Drizzle ORM configured, 6-table schema + indexes migrated, categories seeded
  * Zod environment validation configured in `backend/src/config/env.ts`
* **Next:**
  1. Add Redis to `backend/docker-compose.dev.yml` and create `backend/src/config/redis.ts`.
  2. Scaffold the Express app (`src/app.ts`, `src/server.ts`, error handler, graceful shutdown).
  3. Design and implement REST API endpoints:
     * Auth (Google OAuth + JWT refresh/logout)
     * Feeds & Suggestions (CRUD, cursor pagination, category/tag filters, `isLiked`/`isBookmarked` flags)
     * Interactions (atomic like, bookmark, follow/unfollow)
     * User Profiles