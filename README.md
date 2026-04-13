# FitTrack

A premium gym tracking web app for weekly workout planning and recording. Built with a CRED-inspired glassmorphism UI — dark glass surfaces, red accents. User authentication backed by MongoDB; workout data persists client-side in IndexedDB.

## Quick Start

```bash
cp server/.env.example server/.env   # Fill in MongoDB URI, session secret, SMTP creds
./run.local.sh                       # Installs deps, starts backend + frontend
```

Open [http://localhost:5173](http://localhost:5173) — Vite proxies `/api` requests to the backend at `:3001`. Ctrl+C stops both.

## What It Does

**Plan** your week — assign exercises to each day (Mon-Sun), set target reps and weights, save reusable weekly presets.

**Record** your workouts — load today's plan automatically, log actual sets/reps/weights, mark completions, add notes.

**Review** your history — browse past workouts, see what you hit vs. what you planned.

## Tech Stack

| Layer       | Choice                                                        |
|-------------|---------------------------------------------------------------|
| Framework   | React 19 + TypeScript                                          |
| Bundler     | Vite                                                           |
| Backend     | Express 5 + Mongoose + Passport.js                             |
| Auth        | Local strategy, bcrypt, express-session + connect-mongo         |
| Email       | Nodemailer (SMTP, for password reset)                          |
| Persistence | IndexedDB (workouts, client-side) + MongoDB (users, server)    |
| Styling     | CSS Modules + CSS custom properties                            |
| Typography  | Sora (display) + DM Sans (body) + DM Mono (data)              |
| Design      | Glassmorphism, dark/light themes, red `#dc2626` accent         |

## Architecture

```
server/                          ← Backend (standalone, reusable auth module)
  index.js                       Express entry point
  .env.example                   Environment variable template
  auth/
    index.js                     configureAuth(app, options) barrel export
    config/
      db.js                      Mongoose connection
      passport.js                Local strategy setup
    models/
      User.js                    User schema (bcrypt, reset tokens)
    routes/
      auth.routes.js             /register, /login, /logout, /me, /forgot-password, /reset-password
    middleware/
      isAuthenticated.js         Session guard
    utils/
      mailer.js                  Nodemailer transporter
      token.js                   Crypto reset token generation

src/                             ← Frontend
  components/
    layout/         App shell — glass header + bottom nav
    ui/             Reusable design system (Button, Card, Input, Badge, ...)
  context/
    AppContext.tsx   State provider for workout data (IndexedDB)
    AuthContext.tsx  Auth state provider (session-based, talks to /api/auth)
  data/             Seeded exercise catalog (30 exercises)
  db/
    index.ts        IndexedDB schema and object stores
    storage.ts      Generic CRUD operations
    repositories.ts Domain-typed API (profileRepo, scheduleRepo, ...)
  hooks/            useRouter — hash-based routing
  pages/
    auth/           Login, Register, ForgotPassword, ResetPassword
    ...             Dashboard, Profile, Planner, Presets, RecordWorkout, WorkoutLog, LogDetail
  styles/           Design tokens (variables.css) and global reset
  types/            TypeScript interfaces
  utils/
    api.ts          Fetch wrapper for auth API calls
    dates.ts        Date utilities (Monday-based weeks) and ID generation
```

### Data Flow

`AppContext` wraps the app. On mount it loads everything from IndexedDB into memory. Each save/delete method writes to IndexedDB first, then updates in-memory state. Access via `useApp()`.

### Storage (3-tier)

```
IndexedDB schema (db/index.ts)
    |
Generic CRUD (db/storage.ts)
    |
Domain repos (db/repositories.ts)  <-- swap this layer to add a backend
```

### Authentication (Server)

MongoDB-backed auth with Passport.js local strategy. Sessions stored in MongoDB via connect-mongo (7-day expiry). Passwords hashed with bcrypt (12 rounds). Password reset uses crypto tokens (SHA-256 hashed before DB storage) with Nodemailer SMTP delivery.

**API endpoints** — all under `/api/auth/`:

| Method | Endpoint           | Description                        |
|--------|--------------------|------------------------------------|
| POST   | `/register`        | Create account + auto-login        |
| POST   | `/login`           | Authenticate + create session      |
| POST   | `/logout`          | Destroy session                    |
| GET    | `/me`              | Return current user (or 401)       |
| POST   | `/forgot-password` | Send reset email (no enumeration)  |
| POST   | `/reset-password`  | Verify token + set new password    |

**Reusable module** — the `server/auth/` directory is self-contained. Drop it into any Express app:

```js
import { configureAuth } from './auth/index.js';

await configureAuth(app, {
  mongoUri: process.env.MONGO_URI,
  sessionSecret: process.env.SESSION_SECRET,
  clientUrl: process.env.CLIENT_URL,
  smtp: { host, port, user, pass },
});
```

**Environment variables** — see `server/.env.example` for the full list (`MONGO_URI`, `SESSION_SECRET`, `SMTP_*`, `CLIENT_URL`, `PORT`).

### Routing

Hash-based (`#/planner`, `#/record`, etc.) via a custom `useRouter` hook. No router library.

| Route              | Page                     | Auth required |
|--------------------|--------------------------|---------------|
| `#/login`          | Sign in                  | No            |
| `#/register`       | Create account           | No            |
| `#/forgot-password`| Request password reset   | No            |
| `#/reset-password` | Set new password (token) | No            |
| `#/`               | Dashboard                | Yes           |
| `#/profile`        | User profile             | Yes           |
| `#/planner`        | Weekly schedule planner   | Yes           |
| `#/presets`        | Saved weekly presets      | Yes           |
| `#/record`         | Record a workout         | Yes           |
| `#/log`            | Workout history          | Yes           |
| `#/log-detail`     | Single workout detail    | Yes           |

### Data Model

- **UserProfile** — name, weight, DOB, gender
- **ExerciseDefinition** — exercise catalog (30 defaults + user customs)
- **WeeklySchedule** — week-keyed plan with 7 day plans, up to 15 exercises each
- **WeeklyPreset** — reusable full-week templates
- **WorkoutLogEntry** — recorded workout with actual sets, reps, weights, completion status

## Design System

CRED-inspired glassmorphism with frosted glass surfaces, `backdrop-filter` blur, and a restrained red accent palette. Dual themes switchable via `data-theme` attribute.

Full reference: **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)**

Key design decisions:
- **Glass surfaces** over solid backgrounds — `backdrop-filter: blur()` with semi-transparent RGBA backgrounds
- **Three-tier elevation** — base, elevated, heavy blur for increasing prominence
- **Tight display tracking** (-0.03em on headings) for a premium feel
- **Dark theme default** — near-black `#0a0a0a` with noise texture and subtle red radial glow
- **Accessibility** — `prefers-reduced-motion` and `prefers-contrast: more` fallbacks baked in

## Scripts

```bash
npm run dev       # Dev server with HMR
npm run build     # Type-check + production build to dist/
npm run lint      # ESLint
npm run preview   # Preview production build
```

## Key Conventions

- **Week starts Monday** — `dayOfWeek` 0=Mon through 6=Sun (not JS `Date.getDay()`)
- **IDs** — `crypto.randomUUID()` via `generateId()` in `src/utils/dates.ts`
- **Exercise limit** — `MAX_EXERCISES_PER_DAY = 15` (in `src/types/index.ts`)
- **Themes** — `data-theme="dark"` (default) or `"light"` on `<html>`
- **Auth gate** — unauthenticated users see login/register pages; authenticated users see the main app
- **Workout data stays client-side** — swap persistence by replacing `db/repositories.ts` only
