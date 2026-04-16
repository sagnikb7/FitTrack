# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All commands run from the project root. Uses **pnpm**.

```bash
# Development
pnpm dev              # Start backend + frontend (via run.local.sh), Ctrl+C kills both
pnpm dev:client       # Start Vite dev server only (port 5173, proxies /api to :3001)
pnpm dev:server       # Start Express with --watch only (port 3001)

# Production
pnpm build            # Type-check (tsc -b) then Vite production build → dist/
pnpm start            # NODE_ENV=production — Express serves API + built frontend from dist/

# Utilities
pnpm install:all      # Install deps for both root and server/
pnpm lint             # ESLint across the project
pnpm preview          # Preview production build via Vite
```

No test framework is configured.

## Architecture

React 19 + TypeScript + Vite SPA with an Express 5 backend. All data (users + workout data) persists in MongoDB.

### Server (Auth Module)

`server/auth/` is a **self-contained, copy-pastable auth module** with zero imports from outside its own folder. Entry point: `configureAuth(app, options)` in `server/auth/index.js` — sets up express-session (MongoStore), Passport local strategy, optional Nodemailer, compiles the User model, and mounts routes at `/api/auth/`. Returns the compiled `User` model.

**Important**: The auth module does NOT connect to MongoDB — the consuming app must connect before calling `configureAuth()`.

The User schema is extensible via `userFields` option — app-specific fields (firstName, dob, etc.) are passed in `server/index.js` and merged into the schema before model compilation.

**Rate limiting**: Built-in in-memory IP-based rate limiter on public auth endpoints (register, login, forgot-password, reset-password). Enabled by default (15 req/15 min per IP). Configure via `rateLimit` option: `true` (defaults), `false` (disable), or `{ windowMs, max }` (custom). See `server/auth/middleware/rateLimit.js`.

Key files:
- `server/auth/models/User.js` — `createUserSchema(extraFields)` factory. Auth-only fields (email, password, resetToken, resetTokenExpiry). Dynamic `toSafeObject()` strips sensitive fields.
- `server/auth/routes/auth.routes.js` — `createAuthRoutes(User, clientUrl, appName, rateLimitOpts)`. 6 endpoints: register, login, logout, me, forgot-password, reset-password.
- `server/auth/middleware/rateLimit.js` — `createRateLimiter({ windowMs, max })`. In-memory fixed-window, keyed by IP, zero deps.
- `server/auth/config/passport.js` — `configurePassport(User)`. Local strategy + serialize/deserialize.
- `server/auth/utils/mailer.js` — Nodemailer transporter. `sendResetEmail(to, resetUrl, appName)` — falls back to console.log if SMTP not configured.
- `server/auth/utils/token.js` — crypto reset token generation + SHA-256 hashing.

### Server (Main Module)

`server/main/` contains app-specific data routes. Entry point: `configureMainRoutes(app, User)` — receives the User model from `configureAuth`.

Routes (all under `/api/data/`, require auth):
- `profile.routes.js` — `createProfileRoutes(User)`. GET/PUT profile + POST onboarding.
- `schedules.routes.js` — CRUD for weekly schedules.
- `presets.routes.js` — CRUD for weekly presets.
- `workoutLogs.routes.js` — CRUD for workout logs.

**Validation**: Joi schemas in `server/*/validation/schemas.js`, applied via `validate()` middleware from `server/*/validation/helper.js`.

**Data transforms**: Email is lowercased at the Mongoose schema level (`lowercase: true` on the email field). firstName/lastName are capitalized (first letter upper, rest lower) in the profile route handlers via `capitalize()`.

Environment: `server/.env` (see `.env.example` for template). Variables: `MONGO_URI`, `SESSION_SECRET`, `SMTP_HOST/PORT/USER/PASS`, `CLIENT_URL`, `PORT`.

### State & Data Flow

Two context providers:
- `AuthContext` (`src/context/AuthContext.tsx`) — wraps the entire app. Checks session via `GET /api/auth/me` on mount. Exposes `user`, `isAuthenticated`, `login()`, `register()`, `completeOnboarding()`, `logout()`, `forgotPassword()`, `resetPassword()`.
- `AppContext` (`src/context/AppContext.tsx`) — wraps the authenticated app only. Fetches all workout data from `/api/data` on mount. Access via `useApp()` hook.

`AuthProvider` sits outside `AppProvider` in `App.tsx`. Unauthenticated users see auth pages; authenticated users get onboarding (if needed) then `AppProvider` mounted.

### API Layer

`src/utils/api.ts` contains two namespaces:
- `authApi` — auth endpoints (register, login, logout, me, forgotPassword, resetPassword)
- `dataApi` — data endpoints (profile, onboarding, schedules, presets, workoutLogs)

Both use a shared `request()` function with `credentials: 'include'` for session cookies.

### Routing

Custom hash-based router (`src/hooks/useRouter.ts`). Routes are defined as a `Route` union type. Navigation uses `navigate(route, params?)` which sets `window.location.hash`. Query params are passed as `Record<string, string>`.

Auth routes (`login`, `register`, `forgot-password`, `reset-password`) are handled by `AuthGate` in `App.tsx` before the main app mounts. Pages receive `navigate` and optionally `params` as props — there is no router context.

### Styling

CSS Modules (`.module.css` co-located with components) using design tokens from `src/styles/variables.css`.

- **Mobile-first**: Base styles target phones. Desktop enhancements use `min-width` media queries (481px for form layouts, 768px for 2-column grids and wider containers). Never add `max-width` breakpoints for layout.
- **Touch targets**: All interactive elements use `--touch-target-min` (44px). Safe areas handled via `env(safe-area-inset-*)` for notched phones.
- **Themes**: CRED-inspired glassmorphism with dark (default) and light themes, controlled by `data-theme="dark|light"` attribute on `<html>`
- **Fonts**: Sora (display/headings), DM Sans (body), DM Mono (data/numbers) — loaded from Google Fonts
- **Glass**: surfaces use `backdrop-filter: blur()` with semi-transparent RGBA backgrounds, three elevation tiers
- **Accent**: red `#dc2626` with glow effects (`--shadow-glow`, `--color-accent-glow`)
- **Tracking tokens**: `--tracking-tight` (-0.03em) on headings, `--tracking-wide` (0.08em) on uppercase micro labels
- **Shell tokens**: `--nav-height` (56px), `--header-height` (48px) — use these instead of magic numbers for padding/positioning calculations

Full design system reference: **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)**

### Dashboard (`src/pages/Dashboard.tsx`)

Sections are ordered around a **context → action → reflection** flow:

1. **Header** — greeting (uses `profile.firstName`) + current day/date.
2. **Plan Prompt** *(conditional: no schedule for this week)* — dashed-border card nudging the user to the planner. Mutually exclusive with Planned Today.
3. **Planned Today** *(conditional: schedule exists)* — shows today's exercises sorted by `order`. Two states:
   - **Training day** — exercise list with set counts.
   - **Rest day** — Moon icon, recovery message, next training day preview (scans remaining weekdays for the first day with exercises), and a "View Plan" ghost button linking to the planner.
4. **Record Workout** — primary full-width CTA. Sits after the plan so the user sees *what* to do before being asked to *do* it.
5. **Monthly Stats** *(conditional: at least 1 workout this month)* — workouts count, volume/sets, consistency %, streak. Retrospective motivation.
6. **Recent Workouts** *(conditional: any logs exist)* — last N logs (`DASHBOARD_RECENT_COUNT`), each clickable to log detail.

When reordering or adding sections, preserve this flow: today-focused content at top, backward-looking content at bottom.

### Key Conventions

- **Week starts on Monday** — `dayOfWeek` 0=Monday through 6=Sunday (differs from JS `Date.getDay()`). All date logic in `src/utils/dates.ts` handles this conversion.
- **IDs** — generated via `crypto.randomUUID()` (see `generateId()` in `src/utils/dates.ts`)
- **Exercise catalog** — 30 default exercises loaded from `src/data/exercises.json`.
- **Icons** — `lucide-react` for all icons. Tree-shakeable; import only what you need.
- **UI components** — barrel-exported from `src/components/ui/index.ts` (Button, Input, Select, Card, Badge, DayTabs, ExerciseRow, SearchSelect, etc.)
- **Max 15 exercises per day** (`MAX_EXERCISES_PER_DAY` constant in `src/constants.ts`)
- **Frontend config** — `src/config.ts` (API base paths, planning horizon, viewing limits) and `src/constants.ts` (business limits, defaults, timing). Never inline magic numbers or tunable values in components or utilities — always define them in `config.ts` (environment/deployment-level) or `constants.ts` (business rules/UI defaults).
