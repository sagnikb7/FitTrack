# FitTrack

A premium gym tracking web app for weekly workout planning and recording. Built with a CRED-inspired glassmorphism UI — dark glass surfaces, red accents. Full-stack with Express + MongoDB backend and React frontend.

## Quick Start

```bash
cp server/.env.example server/.env   # Fill in MongoDB URI, session secret, SMTP creds
pnpm install:all                     # Install frontend + backend deps
pnpm dev                             # Starts backend + frontend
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
| Persistence | MongoDB (users + all workout data)                             |
| Layout      | Mobile-first responsive (min-width breakpoints, 44px touch targets) |
| Styling     | CSS Modules + CSS custom properties                            |
| Typography  | Sora (display) + DM Sans (body) + DM Mono (data)              |
| Design      | Glassmorphism, dark/light themes, red `#dc2626` accent         |

## Architecture

```
server/
  index.js                       Express entry point (DB connect, wires auth + data modules)
  constants.js                   App constants (GENDERS, EXERCISE_CATEGORIES, etc.)
  core/
    db.js                        Mongoose connection helper
  auth/                          ← Copy-pastable auth module (zero app-specific imports)
    index.js                     configureAuth(app, options) → returns User model
    config/
      passport.js                Local strategy setup (receives User as param)
    models/
      User.js                    createUserSchema(extraFields) — extensible via userFields
    routes/
      auth.routes.js             /register, /login, /logout, /me, /forgot-password, /reset-password
    middleware/
      isAuthenticated.js         Session guard
    utils/
      mailer.js                  Nodemailer transporter (configurable app name)
      token.js                   Crypto reset token generation
    validation/
      schemas.js                 Joi schemas for auth endpoints
  main/                          ← App-specific data module
    index.js                     configureMainRoutes(app, User)
    models/                      Mongoose schemas (WeeklySchedule, WeeklyPreset, WorkoutLog)
    routes/                      REST endpoints for profile, schedules, presets, logs
    validation/
      schemas.js                 Joi schemas for data endpoints + onboarding

src/                             ← Frontend
  components/
    layout/         App shell — glass header + bottom nav
    ui/             Reusable design system (Button, Card, Input, Badge, ...)
  context/
    AppContext.tsx   State provider for workout data (fetches from /api/data)
    AuthContext.tsx  Auth state provider (session-based, talks to /api/auth)
  data/             Seeded exercise catalog (30 exercises)
  hooks/            useRouter — hash-based routing
  pages/
    auth/           Login, Register, ForgotPassword, ResetPassword, Onboarding
    ...             Dashboard, Profile, Planner, Presets, RecordWorkout, WorkoutLog, LogDetail
  styles/           Design tokens (variables.css) and global reset
  types/            TypeScript interfaces
  utils/
    api.ts          Fetch wrapper for auth + data API calls
    dates.ts        Date utilities (Monday-based weeks) and ID generation
```

### Authentication (Reusable Module)

The `server/auth/` directory is a **self-contained, copy-pastable auth module** with zero imports from outside its own folder. Drop it into any Express + Mongoose app:

```js
import { configureAuth } from './auth/index.js';

// Connect to MongoDB first (your responsibility)
await mongoose.connect(process.env.MONGO_URI);

// Configure auth — returns the compiled User model
const User = configureAuth(app, {
  mongoUri: process.env.MONGO_URI,     // for session store
  sessionSecret: process.env.SESSION_SECRET,
  clientUrl: process.env.CLIENT_URL,
  appName: 'MyApp',                    // used in password reset emails
  smtp: { host, port, user, pass },    // optional, falls back to console.log
  rateLimit: true,                     // optional, default true. false to disable, or { windowMs, max }
  userFields: {                        // optional, extend User schema
    firstName: { type: String, default: null },
    role: { type: String, default: 'user' },
  },
});
```

The `userFields` option merges app-specific fields into the User schema before model compilation. The `toSafeObject()` method dynamically strips sensitive fields (password, reset tokens) and returns everything else.

**Rate limiting** — public auth endpoints (register, login, forgot-password, reset-password) are rate-limited by IP. Enabled by default at 15 requests per 15 minutes per IP. In-memory fixed-window store, zero external deps. Customize via the `rateLimit` option: `true` for defaults, `false` to disable, or `{ windowMs: 60000, max: 5 }` for custom limits.

**Auth API endpoints** — all under `/api/auth/`:

| Method | Endpoint           | Description                        |
|--------|--------------------|------------------------------------|
| POST   | `/register`        | Create account + auto-login        |
| POST   | `/login`           | Authenticate + create session      |
| POST   | `/logout`          | Destroy session                    |
| GET    | `/me`              | Return current user (or 401)       |
| POST   | `/forgot-password` | Send reset email (no enumeration)  |
| POST   | `/reset-password`  | Verify token + set new password    |

**Data API endpoints** — all under `/api/data/` (require auth):

| Method | Endpoint                      | Description                  |
|--------|-------------------------------|------------------------------|
| GET    | `/profile`                    | Get user profile             |
| PUT    | `/profile`                    | Update profile               |
| POST   | `/profile/onboarding`         | Complete onboarding          |
| GET    | `/schedules`                  | List all schedules           |
| GET    | `/schedules/week/:weekId`     | Get specific week            |
| PUT    | `/schedules`                  | Upsert schedule              |
| DELETE | `/schedules/:id`              | Delete schedule              |
| GET    | `/presets`                    | List all presets             |
| PUT    | `/presets`                    | Upsert preset                |
| DELETE | `/presets/:id`                | Delete preset                |
| GET    | `/workout-logs`               | List all workout logs        |
| POST   | `/workout-logs`               | Create workout log           |
| PUT    | `/workout-logs/:id`           | Update workout log           |
| DELETE | `/workout-logs/:id`           | Delete workout log           |

**Environment variables** — see `server/.env.example` for the full list (`MONGO_URI`, `SESSION_SECRET`, `SMTP_*`, `CLIENT_URL`, `PORT`).

### Data Flow

`AppContext` wraps the authenticated app. On mount it fetches all data from `/api/data` endpoints into memory. Each save/delete method calls the API first, then updates in-memory state. Access via `useApp()`.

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
- **ExerciseDefinition** — exercise catalog (30 defaults from `src/data/exercises.json`)
- **WeeklySchedule** — week-keyed plan with 7 day plans, up to 15 exercises each
- **WeeklyPreset** — reusable full-week templates
- **WorkoutLogEntry** — recorded workout with actual sets, reps, weights, completion status

## Design System

CRED-inspired glassmorphism with frosted glass surfaces, `backdrop-filter` blur, and a restrained red accent palette. Dual themes switchable via `data-theme` attribute.

Full reference: **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)**

Key design decisions:
- **Mobile-first** — base styles target phones; desktop enhancements via `min-width` queries (481px, 768px). Safe area support for notched devices.
- **44px touch targets** — all interactive elements (buttons, inputs, tabs, nav items, dropdown options) meet WCAG 2.5.8 minimum
- **Glass surfaces** over solid backgrounds — `backdrop-filter: blur()` with semi-transparent RGBA backgrounds
- **Three-tier elevation** — base, elevated, heavy blur for increasing prominence
- **Tight display tracking** (-0.03em on headings) for a premium feel
- **Dark theme default** — near-black `#0a0a0a` with noise texture and subtle red radial glow
- **Desktop enhancements** — 2-column grids for log/detail/preset pages, wider content containers, horizontal nav labels at 768px+
- **Accessibility** — `prefers-reduced-motion` and `prefers-contrast: more` fallbacks baked in

## Scripts

All commands run from the project root:

```bash
# Development
pnpm dev              # Start backend + frontend (via run.local.sh)
pnpm dev:client       # Start Vite dev server only
pnpm dev:server       # Start Express with --watch only

# Production
pnpm build            # Type-check + Vite production build → dist/
pnpm start            # Serve built app from Express (NODE_ENV=production)

# Utilities
pnpm install:all      # Install deps for both root and server/
pnpm lint             # ESLint
pnpm preview          # Preview production build via Vite
```

## Business Rules

Rules are defined as constants in `src/constants.ts` (frontend) and `server/constants.js` (backend) so they can be tuned in one place.

| Rule | Constant | Default | Enforced |
|------|----------|---------|----------|
| Max exercises per day | `MAX_EXERCISES_PER_DAY` | 15 | Frontend + backend |
| Max saved presets per user | `MAX_PRESETS` | 5 | Frontend (disabled button) + backend (400 on create) |
| Workout recording window | `RECORD_WORKOUT_WINDOW_DAYS` | 7 | Frontend (date picker min/max) + backend (400 on POST) |
| Preset name format | Joi pattern | `^[a-zA-Z0-9 ]+$`, max 50 chars | Frontend (prompt validation) + backend (Joi) |

### Weekly Planner Behavior

- **Auto-save** — every mutation (add, delete, reorder, copy) saves immediately. No manual save button.
- **Past days are read-only** — no add/edit/delete actions shown for days in the past.
- **Copy from another day** — appears on empty editable days as clickable chips. Only shows days that have exercises. Single tap copies exercises to the current day.
- **Copy Previous Week** — appears only when (1) the previous week has a schedule with at least one exercise, AND (2) the current week is completely empty (all days are rest days).
- **Apply Preset** — appears only when the current week has zero exercises across all days.
- **Save Preset** — appears only when the current week has at least one exercise planned.
- **Week persistence** — navigating away from the planner and back restores the last viewed week (via sessionStorage).
- **Target reps** — stored as an integer, not a range.

### Recording Workouts

- Users cannot record workouts for future dates.
- Users can backfill missed workouts up to `RECORD_WORKOUT_WINDOW_DAYS` (7) days in the past.
- Both constraints are enforced in the date picker UI and validated server-side.

## PWA (Progressive Web App)

FitTrack is installable as a standalone app on mobile and desktop. Add to home screen from the browser menu for a full-screen, native-like experience.

- **Manifest** — `public/manifest.json`. `display: standalone`, portrait orientation, `#0a0a0a` theme/background.
- **Icons** — SVG-based (`public/icon.svg` for the circular app icon, `public/icon-maskable.svg` for Android adaptive icons). Red "F" on black circle with a subtle accent ring.
- **Service worker** — `public/sw.js`, registered in `src/main.tsx`. Three caching strategies:
  - **Google Fonts** (CSS + woff2) — cache-first, indefinite. Fonts load instantly on repeat visits.
  - **Static assets** (JS, CSS, SVG, images) — stale-while-revalidate. Serves cached version immediately, fetches fresh copy in background.
  - **Navigation** — network-first with offline fallback to cached app shell.
  - API calls (`/api/*`) are never cached.
- **Apple PWA** — `apple-mobile-web-app-capable`, `black-translucent` status bar, apple-touch-icon.

## Key Conventions

- **Week starts Monday** — `dayOfWeek` 0=Mon through 6=Sun (not JS `Date.getDay()`)
- **IDs** — `crypto.randomUUID()` via `generateId()` in `src/utils/dates.ts`
- **Frontend config** — `src/config.ts` (API paths, planning horizon) and `src/constants.ts` (business limits, defaults)
- **Themes** — `data-theme="dark"` (default) or `"light"` on `<html>`
- **Auth gate** — unauthenticated users see login/register pages; authenticated users get onboarding then the main app
