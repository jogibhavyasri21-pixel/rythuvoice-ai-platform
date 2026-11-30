# RythuVoice

A responsive, voice-first farm companion prototype for Indian farmers. The seeded Guntur farm, weather, mandi prices, crop assessments, and reminders are clearly presented as demo information. The assistant asks follow-up questions rather than presenting a crop diagnosis as certain. Browser speech recognition and speech synthesis are optional browser capabilities; text chat remains available when they are unavailable.

## Run locally

Requirements: Node.js 24, pnpm (via Corepack), and Docker Compose if using the container.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:3000>. The app starts without secrets. Farm records and preferences persist in `.data/rythuvoice.sqlite` using Node's built-in SQLite module. This file is local prototype storage, not a multi-user hosted database. Keep `.data` private and back it up if you need to retain records.

### Optional Gemini assistant

Set `GEMINI_API_KEY` in the server environment (never prefix it with `NEXT_PUBLIC_`). Optionally set `GEMINI_MODEL`. Without credentials, the clearly labelled demo assistant provides deterministic, cautious fallback replies. When Gemini is unavailable, the API returns a safe demo answer instead of treating a failed request as live AI output. Do not send confidential or sensitive farmer information to an unconfigured third-party service.

### Docker Compose

```sh
cp .env.example .env
docker compose up --build
```

Open <http://localhost:3000>. Compose mounts a named volume at `/app/.data` for SQLite persistence. A server-side `.env` is optional; no credential is needed to demonstrate the app. Never commit `.env`.

## Main features

- Dashboard and responsive navigation, multilingual voice/text assistant (Telugu, Hindi, English, Tamil, Kannada), repeat-aloud answers, and an IME-aware text fallback.
- Farm profile, crop entry, diary, expense totals, reminders, accessibility preferences, and server-persisted records.
- Crop symptom review with local image preview and cautious non-diagnostic guidance; uploaded images are not sent to a model or saved on the server.
- Weather and mandi screens clearly mark their figures as sample data; soil pH entry does not invent missing values; official scheme portals link to government sources.
- Server-side assistant integration adapter with an optional Gemini API and a useful no-key fallback.

## Project structure

```text
app/
  api/assistant/route.ts   # server-side AI adapter and safe demo fallback
  api/farm/route.ts        # validated farm-record API
  layout.tsx               # application metadata
  page.tsx                 # dashboard composition and product interactions
  globals.css              # responsive design system
lib/
  farm-store.ts            # SQLite storage and record defaults
Dockerfile                 # multi-stage, non-root container build
 docker-compose.yml        # port 3000 and durable data volume
.env.example               # optional server-side integration settings
```

## API

- `POST /api/assistant` — validated text question; returns `{ reply, mode }` (`demo` or `gemini`).
- `GET /api/farm` — reads the local demo farm record.
- `PUT /api/farm` — validates and persists farm profile, diary, reminders, expenses, and accessibility preferences.

The storage model intentionally has one local demo-farm record. Add authentication and tenant-scoped authorization before using it with real users. Integrate verified weather, mandi, scheme and crop-health providers before surfacing any of those results as live information.

## Architecture note

This repository is hosted in a preconfigured Next.js App Router workspace. The implementation uses Next.js 16 with TypeScript, React, server Route Handlers, and a single Node process (rather than Vite plus a separate Express service); this avoids adding a second frontend/backend runtime to the supplied project. The requested external integration boundaries are kept server-side. If a separate Express API or a Vite frontend is required for a production deployment, extract the route handlers and frontend into separate services as a deliberate follow-on. This prototype does not claim to be that split deployment.

## Safety and limitations

This is a demonstration, not a substitute for a qualified agronomist or local agricultural extension service. Sample weather, market prices, farm records, and educational content are not live or verified farm advice. The application does not calculate pesticide doses, diagnose disease, determine scheme eligibility, or provide a verified crop treatment. Confirm current, local decisions with official or qualified sources. Speech recognition support and available speech voices depend on the browser, device, and network; microphone permission is requested by the browser when voice input is used.
