# DESIGN_SYSTEM.md

Design system reference for FitTrack. CRED-inspired glassmorphism with dark and light themes.

---

## Typography

### Fonts

Loaded from [Google Fonts](https://fonts.google.com):

```html
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,300..700&family=Sora:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
```

| Token            | Font     | Usage                                          |
|------------------|----------|-------------------------------------------------|
| `--font-display` | Sora     | Page titles, section headers, logo (600-800wt)  |
| `--font-body`    | DM Sans  | Body text, labels, buttons (400-600wt, optical) |
| `--font-mono`    | DM Mono  | Numbers, data (sets/reps/weights)               |

DM Sans uses an optical size axis — letterforms adapt to the rendered size automatically. Body text gets `font-feature-settings: 'ss01', 'ss02'` globally.

### Scale

Dramatic jumps for strong visual hierarchy:

```
--text-xs     0.6875rem   11px    micro labels, metadata
--text-sm     0.8125rem   13px    secondary text, captions
--text-base   0.9375rem   15px    body text
--text-lg     1.0625rem   17px    emphasized body
--text-xl     1.25rem     20px    section headers
--text-2xl    1.75rem     28px    page titles
--text-3xl    2.5rem      40px    hero numbers, dashboard stats
```

### Letter Spacing

| Token              | Value     | Usage                                |
|--------------------|-----------|--------------------------------------|
| `--tracking-tight` | -0.03em   | Display headings, hero numbers       |
| `--tracking-normal`| -0.01em   | Body text (applied globally on body) |
| `--tracking-wide`  | 0.08em    | Uppercase micro labels, table heads  |

### Weight Rules

- **800** — hero stat numbers (`--text-3xl`)
- **700** — page titles, section headers
- **600** — card titles, exercise names, button text
- **500** — uppercase micro labels, nav labels
- **400** — body text, descriptions

### Line Height

- `1.0–1.1` on display headings (tight)
- `1.65` on body text (generous for readability)

---

## Themes

Controlled via `data-theme` attribute on `<html>`:

```html
<html data-theme="dark">   <!-- default -->
<html data-theme="light">
```

All CSS variables are scoped per theme. Components reference the same variable names regardless.

### Dark Theme (default)

```
Backgrounds
  --color-bg                  #0a0a0a
  --color-bg-subtle           #111111

Surfaces (glass)
  --color-surface             rgba(255, 255, 255, 0.04)
  --color-surface-elevated    rgba(255, 255, 255, 0.07)
  --color-surface-hover       rgba(255, 255, 255, 0.10)

Text
  --color-text                #f5f5f5
  --color-text-secondary      #737373
  --color-text-muted          #525252

Borders
  --color-border              rgba(255, 255, 255, 0.06)
  --color-border-strong       rgba(255, 255, 255, 0.12)

Accent
  --color-accent              #dc2626
  --color-accent-hover        #ef4444
  --color-accent-subtle       rgba(220, 38, 38, 0.15)
  --color-accent-glow         rgba(220, 38, 38, 0.25)

Semantic
  --color-success             #22c55e
  --color-success-subtle      rgba(34, 197, 94, 0.15)
  --color-danger              #ef4444
  --color-danger-subtle       rgba(239, 68, 68, 0.15)

Shell
  --color-header-bg           rgba(10, 10, 10, 0.8)
  --color-nav-bg              rgba(10, 10, 10, 0.85)

Shadows
  --shadow-sm                 0 1px 2px rgba(0,0,0,0.3)
  --shadow-md                 0 4px 12px rgba(0,0,0,0.4)
  --shadow-lg                 0 8px 24px rgba(0,0,0,0.5)
  --shadow-glow               0 0 20px var(--color-accent-glow)
```

Dark background includes a subtle SVG noise texture overlay (`opacity: 0.03`) and a faint red radial glow anchored to top-center.

### Light Theme

```
Backgrounds
  --color-bg                  #fafaf9
  --color-bg-subtle           #f0eeec

Surfaces (glass)
  --color-surface             rgba(255, 255, 255, 0.70)
  --color-surface-elevated    rgba(255, 255, 255, 0.85)
  --color-surface-hover       rgba(255, 255, 255, 0.95)

Text
  --color-text                #0a0a0a
  --color-text-secondary      #737373
  --color-text-muted          #a3a3a3

Borders
  --color-border              rgba(0, 0, 0, 0.06)
  --color-border-strong       rgba(0, 0, 0, 0.12)

Accent
  --color-accent              #dc2626
  --color-accent-hover        #b91c1c

Shadows
  --shadow-sm                 layered, soft (0.04–0.06 alpha)
  --shadow-md                 layered, soft (0.04–0.06 alpha)
  --shadow-lg                 layered, soft (0.04–0.08 alpha)
```

Clean background, no noise. Glass surfaces provide depth.

---

## Glassmorphism

### Glass Tokens

```
--glass-blur          24px      standard surfaces (cards, inputs)
--glass-blur-heavy    40px      header, nav, dropdowns, modals
--glass-border        1px solid var(--color-border)
--glass-border-strong 1px solid var(--color-border-strong)
```

### Surface Pattern

```css
.glass {
  background: var(--color-surface);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: var(--glass-border);
}
```

### Elevation Tiers

| Tier     | Background                 | Blur   | Use                         |
|----------|----------------------------|--------|-----------------------------|
| Base     | `--color-surface`          | 24px   | Content cards, form areas   |
| Elevated | `--color-surface-elevated` | 24px   | Interactive/clickable cards |
| Heavy    | `--color-surface-elevated` | 40px   | Dropdowns, overlays, shell  |

Clickable cards lift on hover (`translateY(-1px)`) and gain `--color-surface-hover`.

---

## Spacing

```
--space-xs    4px
--space-sm    8px
--space-md    16px
--space-lg    24px
--space-xl    32px
--space-2xl   48px
```

## Border Radius

```
--radius-sm     6px       icon buttons, small elements
--radius-md    10px       inputs, buttons, tabs
--radius-lg    16px       cards, panels
--radius-xl    24px       modal sheets, large containers
--radius-full  9999px     pills, badges
```

## Transitions

```
--transition-fast     150ms ease                              button presses, micro-interactions
--transition-base     250ms ease                              general transitions
--transition-smooth   350ms cubic-bezier(0.4, 0, 0.2, 1)     glass hovers, theme changes
```

---

## Component Patterns

### Buttons

| Variant   | Idle                                     | Hover                                      |
|-----------|------------------------------------------|--------------------------------------------|
| Primary   | Solid `--color-accent`, white text       | `--color-accent-hover` + `--shadow-glow`   |
| Secondary | Glass surface, `--color-border-strong`   | `--color-surface-hover`, lighter border     |
| Ghost     | Transparent                              | `--color-surface-hover`                    |
| Danger    | Outlined `--color-danger`                | Solid fill `--color-danger`, white text    |

### Inputs, Selects, Textareas

Glass surface background with `--color-border-strong` border (2px). Focus: border becomes `--color-accent` + `--shadow-glow`.

### Header and Bottom Nav

Heavy glass blur. Semi-transparent themed background (`--color-header-bg`, `--color-nav-bg`). Active nav item: `--color-accent` text.

### Badges

- **Default**: glass surface with `--glass-border-strong`
- **Accent**: `--color-accent-subtle` bg, `--color-accent` text
- **Success**: `--color-success-subtle` bg, `--color-success` text
- **Muted**: glass surface, `--color-text-secondary` text

### Checkboxes (custom)

Unchecked: `--color-border-strong` border, transparent bg. Checked: solid `--color-success` fill with white checkmark and subtle success glow.

---

## Accessibility

- WCAG AA contrast ratios on all text against glass surfaces
- `focus-visible`: 2px solid `--color-accent`, 2px offset
- Minimum 44x44px touch targets on mobile
- `prefers-reduced-motion`: disables animations, hides noise/glow overlays
- `prefers-contrast: more`: glass falls back to solid `--color-bg-subtle` backgrounds, borders use `--color-text-secondary`
