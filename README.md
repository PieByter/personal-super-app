# Personal Super App

Aplikasi super pribadi dengan 9 modul untuk mengelola seluruh aspek kehidupan: produktivitas, karir, dan pembelajaran.

## Arsitektur

```text
personal-super-app/
├── backend/          # Next.js + Drizzle ORM + PostgreSQL
│   ├── src/app/api/  # REST API endpoints
│   └── src/db/       # Database schema & connection
├── mobile/           # Flutter (iOS, Android, Web)
│   ├── lib/presentation/modules/  # 9 module screens
│   └── lib/data/     # API service & local DB
├── web/              # Next.js 15 web app (9 modul, demo mode, PWA)
└── database/         # PostgreSQL schema.sql
```

## 9 Modules

| # | Module | Description | Color |
| --- | -------- | ------------- | ------- |
| 1 | **Dashboard** | Personal life overview & quick access | ⚪ Slate |
| 2 | **Developer Journal** | Problem-solution database with tags | 🟣 Indigo |
| 3 | **Bug Tracker** | Error tracking with statistics | 🔴 Red |
| 4 | **Job Tracker** | Application pipeline & interviews | 🔵 Blue |
| 5 | **Project Manager** | Goals, milestones, tasks, progress | 🟣 Purple |
| 6 | **Habit Tracker** | Daily habits & productivity metrics | 🟡 Amber |
| 7 | **Subscriptions** | Recurring costs & renewal reminders | 🩷 Pink |
| 8 | **Inventory** | Personal items with warranty tracking | 🟢 Teal |
| 9 | **Bookmarks** | Resource manager with collections | 🟠 Orange |

## Tech Stack

### Backend (Vercel Ready)

- **Next.js 15** - API Routes (Serverless)
- **Drizzle ORM** - Type-safe SQL
- **PostgreSQL** - Database (Supabase/Neon/Vercel Postgres)
- **JWT Auth** - Stateless authentication
- **Zod** - Request validation

### Mobile

- **Flutter 3.5+** - Cross-platform
- **Go Router** - Navigation
- **BLoC Pattern** - State management
- **sqflite** - Offline-first local DB
- **Shared Preferences** - Token storage

## Getting Started

### 1. Database

Easiest — Docker. It starts Postgres and applies `database/schema.sql` on the first boot:

```bash
docker compose up -d
# postgresql://user:password@localhost:5432/personal_super_app
```

Without Docker (Supabase / Neon / local Postgres), create a database and apply the schema:

```bash
psql "$DATABASE_URL" -f database/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # then set DATABASE_URL + JWT_SECRET
npm install
npm run dev            # http://localhost:3000
```

- `npm run seed` fills the demo account with sample data for all 9 modules
  (login `demo@example.com` / `demo-password-123`; override with `SEED_EMAIL` /
  `SEED_PASSWORD`, re-seed with `SEED_FORCE=1`).
- Admin console at `http://localhost:3000/admin` — promote yourself via
  `POST /api/admin/bootstrap` while no admin exists yet.
- `next build` inlines env values into the Edge middleware, so make sure `.env`
  exists before a production build.

### 3. Mobile Apps

```bash
cd mobile
flutter pub get
flutter run -d chrome      # web (uses http://localhost:3000/api by default)
flutter run -d windows     # desktop
flutter run                # Android / iOS device or emulator
```

#### Demo Mode (tanpa backend / login)

Mau coba prototypenya tanpa database dan tanpa login? Di halaman login, tekan
**"Coba Demo (Tanpa Login)"**. Aplikasi langsung masuk ke dashboard dengan data
contoh di semua 9 modul (tersimpan di memori, jadi create/update/delete tetap
bisa dicoba). Tidak perlu menjalankan backend sama sekali.

- Mode demo diingat sampai Anda menekan **Sign Out** (kembali ke halaman login).
- Semua data demo hilang saat aplikasi ditutup / di-refresh (web).

### 4. Web App (Next.js)

Versi web yang lebih ringan dan web-friendly ada di folder `web/` (Next.js 15 +
React 19 + TypeScript, PWA-ready, demo mode tersimpan di `localStorage`):

```bash
cd web
npm install
npm run dev        # http://localhost:3001
```

- Klik **"Coba Demo (Tanpa Login)"** di halaman awal — tidak perlu backend/database.
- Atau login dengan akun asli jika backend + database sudah berjalan
  (`NEXT_PUBLIC_API_URL`, default `http://localhost:3000/api`).
- Detail fitur dan rute ada di `web/README.md`.

Point the app at another API:

```bash
flutter run --dart-define=API_URL=http://10.0.2.2:3000/api     # Android emulator
flutter run --dart-define=API_URL=https://your-api.vercel.app/api
```

## API Endpoints

| Endpoint | Method | Description |
| ---------- | -------- | ------------- |
| `/api/auth` | POST | Login / Register |
| `/api/dashboard` | GET | Aggregated dashboard data |
| `/api/journal` | GET/POST | Journal entries |
| `/api/bugs` | GET/POST | Bug entries |
| `/api/jobs` | GET/POST | Job applications |
| `/api/jobs/websites` | GET/POST/PUT/DELETE | Job source websites |
| `/api/projects` | GET/POST | Projects |
| `/api/habits` | GET/POST | Habits & logs |
| `/api/subscriptions` | GET/POST | Subscriptions |
| `/api/inventory` | GET/POST | Inventory items |
| `/api/bookmarks` | GET/POST | Bookmarks |

### API Conventions

All endpoints follow the same shape — clients must match it exactly:

- **Update / delete** take the id as a query parameter: `PUT /api/<module>?id=<uuid>`,
  `DELETE /api/<module>?id=<uuid>`.
- **Child resources** use the parent id as a query parameter on the collection
  route: `GET /api/projects/tasks?projectId=<uuid>`, and the same id goes in the
  request body when creating: `POST /api/projects/tasks` with `{ "projectId": "<uuid>" }`.
- **Pagination** is opt-in: `?page=1&pageSize=20` returns
  `{ data, total, page, pageSize, totalPages }`. Without `page`, the endpoint
  returns the plain array.
- **Auth**: every request except `/api/auth/*` needs `Authorization: Bearer <accessToken>`.
  Tokens are verified in `src/middleware.ts`, which runs on the Edge runtime and
  therefore uses `lib/jwt-edge.ts` (WebCrypto) instead of `jsonwebtoken`.
- Optional fields accept `null` (to clear a value) as well as being omitted.
- **Dates** are plain `YYYY-MM-DD` strings. "Today", the current month and the
  90-day habit window are resolved in the user's `timezone` (`Asia/Jakarta` by
  default) via `lib/user-time.ts`, not on the server clock — see
  `GET`/`PUT /api/profile` where the timezone is validated as an IANA name.

## Deployment

The intended setup is **Vercel** (Next.js API) + **Supabase** (Postgres) + the
Flutter app. Docker is only a local option for machines without Postgres.

### 1. Database (Supabase)

Paste `database/schema.sql` into the Supabase SQL Editor and run it (it creates
all tables, indexes and triggers, and enables RLS). RLS is enabled without
policies on purpose: the backend connects as the table owner, and the app
authenticates with its own JWTs — never expose the anon key to a client.

### 2. Backend to Vercel

```bash
cd backend
vercel --prod
```

Environment variables:

- `DATABASE_URL` — Supabase **pooler** URI (port `6543`) with `sslmode=require`:
  `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require`
  Prisma-only parameters (`pgbouncer=true`, `connection_limit=1`) are harmless in
  the dashboard copy but are stripped by `lib/db-url.ts`, because postgres.js
  forwards unknown parameters as startup parameters and the pooler rejects them.
  Prepared statements are already disabled (`prepare: false`), which is required
  when going through a transaction pooler.
- `JWT_SECRET` — random secret. It must exist **at build time**: Next inlines env
  values into the Edge middleware, so a build without it produces an API that
  rejects every token with `401 Invalid token`.

### 3. Flutter app

```bash
cd mobile
flutter build apk --dart-define=API_URL=https://<your-api>.vercel.app/api   # Android
flutter build web --dart-define=API_URL=https://<your-api>.vercel.app/api   # web
```

`mobile/build/web` is a static bundle, so it can be served by Vercel, Netlify or
Firebase Hosting. Native builds are distributed through the Play Store / App Store.

## Features

- ✅ JWT Authentication with **refresh token rotation** (15m access + 30d refresh, revocable)
- ✅ Rate limiting on `/api/auth` (brute-force protection)
- ✅ User-scoped CRUD security (IDOR protection on all endpoints)
- ✅ Profile & change password endpoints
- ✅ **Forgot / reset password** flow
- ✅ **Secure token storage** (flutter_secure_storage)
- ✅ Data export (JSON/CSV) via `/api/export`
- ✅ CORS support for Flutter web
- ✅ 401 auto-refresh + auto-logout on token expiry
- ✅ **Pagination** on list endpoints (`?page=1&pageSize=20`)
- ✅ **Admin bootstrap** endpoint (first user becomes admin)
- ✅ **Job Tracker statistics** (response/interview/offer rate)
- ✅ **Habit streaks & heatmap** (90-day view)
- ✅ **Custom accent color** (8 theme colors)
- ✅ **Multi-language** (English / Bahasa Indonesia)
- ✅ **PWA install** (web)
- ✅ **Search & filter** in Journal, Bookmarks
- ✅ **Shimmer loading** states
- ✅ **Open links** (bookmarks, job postings)
- ✅ Dark mode support
- ✅ Biometric lock (Android/iOS)
- ✅ Dashboard with aggregated metrics
- ✅ Comprehensive database schema with indexes
- ✅ Modular architecture for easy extension
- ✅ Type-safe API with Zod validation + sanitized error responses
- ✅ Unit tests (backend: vitest, mobile: flutter_test)
- ✅ CI/CD with GitHub Actions

## Roadmap

- [ ] **Image upload to object storage** — inventory photos and avatars are
      currently embedded as base64 data URIs in `photoUrls` / `avatarUrl`, so
      list responses carry the full image payloads. Upload endpoints + Vercel
      Blob / S3 would fix this (`cached_network_image` is already a dependency).
- [ ] **Reminder notifications** — `flutter_local_notifications` and `timezone`
      are installed but unused; wire them to `habits.reminderTime` and
      `subscriptions.reminderDays`.
- [ ] **Offline-first sync** — `lib/data/local_db.dart` (sqflite) is not wired to
      any screen yet; the connectivity banner only reports state.
- [ ] Server-side search & pagination in the client (`?page=`/`?pageSize=` and a
      `q` filter) instead of loading full lists and filtering in memory.
- [ ] Home screen widget (needs Android platform)
- [ ] Push notifications for reminders (needs a push service, not just local
      notifications)

## Done

- [x] Photo capture for inventory items / avatar (stored as data URIs for now)
- [x] Calendar view for habits (`table_calendar`)
- [x] Offline detection banner (`connectivity_plus`)
- [x] Dates resolved in the user's timezone instead of the server's
- [x] Edge-compatible JWT verification + user-scoped child-resource writes

