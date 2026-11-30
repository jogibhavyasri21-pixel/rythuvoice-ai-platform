# RythuVoice

A responsive, voice-first farm companion for Indian farmers. Signed-in farm records are stored in Neon and scoped to each account. The AI assistant and spoken playback use Vercel AI Gateway when available, with cautious fallbacks. Weather, mandi prices, and seeded farm examples remain clearly identified as demonstration data until verified sources are connected.

## Run locally

Requirements: Node.js 24, pnpm (via Corepack), and Docker Compose if using the container.

```sh
cp .env.example .env
# Set DATABASE_URL and BETTER_AUTH_SECRET in .env
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:3000>. Local sign-in and account creation require a Neon PostgreSQL connection string and a private Better Auth secret. The Vercel project supplies both through its connected Neon integration. Each farmer's profile, preferences, reminders, and diary are stored in Neon and scoped to the authenticated account.

### AI assistant and spoken playback

Authenticated AI answers and generated speech use Vercel AI Gateway from server-side routes. Vercel preview and deployment environments provide Gateway authentication automatically. When Gateway is unavailable, assistant requests return cautious fallback guidance and spoken playback falls back to the browser voice when available. The public demo does not call paid AI services. Never place provider credentials in client-side variables.

### Optional live mandi data

The mandi connector uses the Government of India Open Data API (AGMARKNET). Add `DATA_GOV_IN_API_KEY` as a server-only environment variable after obtaining a key from data.gov.in. Without it, the app must keep prices marked as unavailable or sample data; it must not present sample figures as live rates.

### Docker Compose

```sh
cp .env.example .env
# Set DATABASE_URL and BETTER_AUTH_SECRET in .env
docker compose up --build
```

Open <http://localhost:3000>. Compose connects to the configured Neon database for account and farm-record persistence. Vercel AI Gateway features require Gateway authentication in the runtime; without it, safe fallbacks remain available. Live mandi prices require the server-only `DATA_GOV_IN_API_KEY`. Never commit `.env`.

## Main features

- Dashboard and responsive navigation, multilingual voice/text assistant (Telugu, Hindi, English, Tamil, Kannada), repeat-aloud answers, and an IME-aware text fallback.
- Farm profile, crop entry, diary, expense totals, reminders, accessibility preferences, and server-persisted records.
- Crop symptom review with local image preview and cautious non-diagnostic guidance; uploaded images are not sent to a model or saved on the server.
- Weather and mandi screens clearly mark their figures as sample data; soil pH entry does not invent missing values; official scheme portals link to government sources.
- Server-side Vercel AI Gateway adapter for multilingual assistant responses and text-to-speech, with safe fallbacks.

## Project structure

```text
app/
  api/assistant/route.ts   # authenticated AI Gateway adapter and safe fallback
  api/speech/route.ts      # authenticated generated speech endpoint
  api/auth/[...all]/route.ts # Better Auth handler
  api/farm/route.ts        # validated, account-scoped farm-record API
  sign-in/ and sign-up/    # email/password authentication pages
  demo/                    # read-only, non-persistent sample experience
  layout.tsx               # application metadata
  page.tsx                 # authenticated dashboard entry
  globals.css              # responsive design system
components/
  auth-form.tsx            # shared sign-in and sign-up form
  farm-dashboard.tsx       # modular farmer dashboard experience
lib/
  auth.ts and auth-client.ts # Better Auth server and client
  db/                      # shared Neon pool, Drizzle client and schema
  farm-store.ts            # demo record defaults and type definitions
Dockerfile                 # multi-stage, non-root container build
docker-compose.yml         # port 3000 and durable data volume
.env.example               # optional server-side integration settings
```

## Accounts and API

- `/sign-in` and `/sign-up` use Better Auth email/password sessions; `/` redirects unauthenticated visitors to sign-in.
- `/demo` offers a clearly labelled sample workspace without saving changes. Its assistant requests receive deterministic safe fallback responses only.
- `POST /api/assistant` — authenticated text question; returns `{ reply, mode }` (`ai-gateway` or `fallback`).
- `POST /api/speech` — authenticated, validated text-to-speech; returns generated WAV audio from AI Gateway.
- `GET /api/farm` — reads the signed-in farmer's farm record.
- `PUT /api/farm` — validates and persists only the signed-in farmer's profile, diary, reminders, expenses, and accessibility preferences.

All live farm-record queries are scoped by the verified Better Auth session user ID. Demo weather, market prices, farm records, and educational content are sample information; integrate verified providers before presenting any such information as live.

## Architecture note

This repository is hosted in a preconfigured Next.js App Router workspace. The implementation uses Next.js 16 with TypeScript, React, server Route Handlers, and a single Node process (rather than Vite plus a separate Express service); this avoids adding a second frontend/backend runtime to the supplied project. The requested external integration boundaries are kept server-side. If a separate Express API or a Vite frontend is required for a production deployment, extract the route handlers and frontend into separate services as a deliberate follow-on. This prototype does not claim to be that split deployment.

## Safety and limitations

This is a demonstration, not a substitute for a qualified agronomist or local agricultural extension service. Sample weather, market prices, farm records, and educational content are not live or verified farm advice. The application does not calculate pesticide doses, diagnose disease, determine scheme eligibility, or provide a verified crop treatment. Confirm current, local decisions with official or qualified sources. Speech recognition support and available speech voices depend on the browser, device, and network; microphone permission is requested by the browser when voice input is used.
