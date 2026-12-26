# Curiomiles Internal Frontend

Base frontend scaffold for the Curiomiles internal tools, built with Vite,
React 19, and TypeScript. It contains only the shell, tooling, and dev proxy
configuration. Features, pages, and routes are added on top.

## Tech stack

- React 19 + TypeScript
- Vite 8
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
├── App.tsx          # Root application component
├── main.tsx         # Browser entry
├── index.css        # Base styles
└── vite-env.d.ts    # Vite environment typings
public/
└── favicon.svg
```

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
