# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Frontend
npm run dev       # Start dev server (Vite HMR, default port 5173, proxies /api to :3001)
npm run build     # Type-check (tsc -b) then Vite production build to dist/
npm run lint      # ESLint across the project
npm run preview   # Preview production build locally

# Backend
cd server && node index.js   # Start Express server on port 3001

# Both at once
./run.local.sh               # Preflight checks, starts backend + frontend, Ctrl+C kills both
```

No test framework is configured.

## Architecture

React 19 + TypeScript + Vite SPA with an Express 5 backend for authentication. Workout data persists client-side in IndexedDB; user accounts live in MongoDB.

### Server (Auth Module)

`server/auth/` is a self-contained, reusable auth module. Entry point: `configureAuth(app, options)` in `server/auth/index.js` — wires up Mongoose, express-session (MongoStore), Passport local strategy, optional Nodemailer, and mounts routes at `/api/auth/`.

Key files:
- `server/auth/models/User.js` — Mongoose schema with bcrypt pre-save hook, `comparePassword()`, `toSafeObject()` methods
- `server/auth/routes/auth.routes.js` — 6 endpoints: register, login, logout, me, forgot-password, reset-password
- `server/auth/utils/token.js` — crypto reset token generation + SHA-256 hashing
- `server/auth/utils/mailer.js` — Nodemailer transporter (falls back to console.log if SMTP not configured)

Environment: `server/.env` (see `.env.example` for template). Variables: `MONGO_URI`, `SESSION_SECRET`, `SMTP_HOST/PORT/USER/PASS`, `CLIENT_URL`, `PORT`.

### State & Data Flow

Two context providers:
- `AuthContext` (`src/context/AuthContext.tsx`) — wraps the entire app. Checks session via `GET /api/auth/me` on mount. Exposes `user`, `isAuthenticated`, `login()`, `register()`, `logout()`, `forgotPassword()`, `resetPassword()`.
- `AppContext` (`src/context/AppContext.tsx`) — wraps the authenticated app only. Loads workout data from IndexedDB on mount. Access via `useApp()` hook.

`AuthProvider` sits outside `AppProvider` in `App.tsx`. Unauthenticated users see auth pages; authenticated users get `AppProvider` mounted.

### Storage Layer (3-tier)

1. **`db/index.ts`** — IndexedDB schema: database name (`fittrack-db`), version, and object store definitions
2. **`db/storage.ts`** — Generic CRUD (`getAll`, `getById`, `getByIndex`, `put`, `remove`, `clear`) over any store
3. **`db/repositories.ts`** — Domain-typed APIs (`profileRepo`, `customExerciseRepo`, `scheduleRepo`, `presetRepo`, `workoutLogRepo`)

To swap persistence (e.g., to a REST API), replace the repository layer only.

### Routing

Custom hash-based router (`src/hooks/useRouter.ts`). Routes are defined as a `Route` union type. Navigation uses `navigate(route, params?)` which sets `window.location.hash`. Query params are passed as `Record<string, string>`.

Auth routes (`login`, `register`, `forgot-password`, `reset-password`) are handled by `AuthGate` in `App.tsx` before the main app mounts. Pages receive `navigate` and optionally `params` as props — there is no router context.

### Styling

CSS Modules (`.module.css` co-located with components) using design tokens from `src/styles/variables.css`.

- **Themes**: CRED-inspired glassmorphism with dark (default) and light themes, controlled by `data-theme="dark|light"` attribute on `<html>`
- **Fonts**: Sora (display/headings), DM Sans (body), DM Mono (data/numbers) — loaded from Google Fonts
- **Glass**: surfaces use `backdrop-filter: blur()` with semi-transparent RGBA backgrounds, three elevation tiers
- **Accent**: red `#dc2626` with glow effects (`--shadow-glow`, `--color-accent-glow`)
- **Tracking tokens**: `--tracking-tight` (-0.03em) on headings, `--tracking-wide` (0.08em) on uppercase micro labels

Full design system reference: **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)**

### Key Conventions

- **Week starts on Monday** — `dayOfWeek` 0=Monday through 6=Sunday (differs from JS `Date.getDay()`). All date logic in `src/utils/dates.ts` handles this conversion.
- **IDs** — generated via `crypto.randomUUID()` (see `generateId()` in `src/utils/dates.ts`)
- **Exercise catalog** — 30 default exercises loaded from `src/data/exercises.json`; user-created exercises stored separately in IndexedDB (`customExercises` store). `getAllExercises()` merges both lists.
- **UI components** — barrel-exported from `src/components/ui/index.ts` (Button, Input, Select, Card, Badge, DayTabs, ExerciseRow, SearchSelect, etc.)
- **Max 15 exercises per day** (`MAX_EXERCISES_PER_DAY` constant in `src/types/index.ts`)
