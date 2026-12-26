# Curiomiles Internal Frontend

Base frontend scaffold for the Curiomiles internal tools, built with Vite,
React 19, TypeScript, Tailwind CSS v4, and shadcn/ui. It contains the app shell,
design tokens, light/dark theming, and dev proxy configuration. Features, pages,
and routes are added on top.

## Tech stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- shadcn/ui (Radix, Nova preset) + Lucide icons
- oxlint

## Getting started

Requirements: Node.js and npm.

```bash
npm install
cp .env.example .env.local   # optional local overrides
npm run dev
```

The dev server runs on `http://localhost:5173`. Requests to `/api` are proxied
to `VITE_PROXY_TARGET` (default `http://localhost:4000`).

## Scripts

| Script              | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Start the Vite dev server        |
| `npm run build`     | Type-check and build to `dist/`  |
| `npm run preview`   | Preview the production build     |
| `npm run typecheck` | Type-check without emitting      |
| `npm run lint`      | Run oxlint                       |

## Project structure

```
src/
├── components/
│   ├── ui/                  # shadcn/ui components (button, card, badge, ...)
│   ├── mode-toggle.tsx      # Light / Dark / System menu
│   ├── theme-context.ts     # Theme context + useTheme hook
│   └── theme-provider.tsx   # Applies .dark/.light on <html>
├── lib/
│   └── utils.ts             # cn() helper
├── App.tsx                  # Root application component
├── main.tsx                 # Browser entry (wraps App in ThemeProvider)
├── index.css                # Tailwind import + shadcn theme tokens
└── vite-env.d.ts            # Vite environment typings
public/
└── favicon.svg
components.json              # shadcn/ui configuration
```

## shadcn/ui

- `components.json` configures shadcn/ui (style `radix-nova`, neutral base,
  Tailwind v4 CSS variables, `@/` aliases).
- UI primitives live in `src/components/ui/`. Add more with the CLI rather than
  hand-rolling components:

  ```bash
  npx shadcn@latest add <component>
  ```

- Theme tokens (`--background`, `--foreground`, `--primary`, `--border`, …) are
  defined in `src/index.css`; customise them there, not with hard-coded colours.
- The `@/` alias maps to `src/` in `vite.config.ts` and both tsconfigs.

## Dark mode

- `ThemeProvider` toggles the `dark` / `light` class on `<html>`, syncs
  `color-scheme` and `theme-color`, persists the preference in
  `localStorage['curiomiles.theme']`, and follows OS changes in System mode.
- `ModeToggle` (shadcn `Button` + `DropdownMenu`) switches between Light, Dark,
  and System.
- The inline script in `index.html` applies the saved class before paint to
  avoid a theme flash.
- Style both themes with shadcn tokens and Tailwind `dark:` variants; keep
  layouts responsive across mobile and desktop.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to browser code. Never put
secrets in `.env` files.

| Variable            | Default                 | Purpose                                     |
| ------------------- | ----------------------- | ------------------------------------------- |
| `VITE_API_BASE_URL` | `/api/v1`               | Browser-facing API base path                |
| `VITE_PROXY_TARGET` | `http://localhost:4000` | Backend origin used by the Vite dev proxy   |

## Deployment (Vercel)

- Build command: `npm run build`; output directory: `dist/`.
- `vercel.json` rewrites non-file routes to `/index.html` so client-side routes
  resolve on refresh.
- Set `VITE_API_BASE_URL` (and any future `VITE_` variables) in Project
  Settings → Environment Variables; they are baked in at build time, so redeploy
  after changing them.
