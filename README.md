# RADIX — Root Cause, Not Just Alerts

RADIX is a self-hosted incident diagnosis platform. It watches the metrics of your services, detects statistical anomalies, and applies deterministic correlation rules to explain **why** a problem likely happened. For example: "a deployment 3 minutes ago, error rate spiked from 2% to 45%, and the logs show a database timeout." Incidents appear on a live dashboard.

## How It Works

```
Service (with monitoring middleware)
   │  POST /api/events/metric  (X-API-Key)
   ▼
Backend (Express) ── stores metric in PostgreSQL
   │
   ▼
Worker (every 10 s) ── finds services with error rate ≥ 8%
   │  baseline check: value > mean + 2σ (last 30 readings)
   ▼
Correlation rules (8) ── match deployment, error logs, DB latency, CPU
   │  confidence: HIGH / MEDIUM / LOW / NONE
   ▼
Incident stored → AI summary (template fallback) → email / Slack alerts
   │
   ▼
Socket.io (project-scoped rooms) → live dashboard update
```

The rules decide the cause. The AI only writes the English summary.

## Features

- **Auth:** register and login with JWT; passwords hashed with bcrypt
- **Projects:** API keys are shown once and stored only as SHA-256 hashes
- **Ingestion:** authenticated metric and log endpoints
- **Deployments:** signed GitHub-style webhook that records deployments for correlation
- **Detection:** rolling 30-reading baseline with a mean + 2σ threshold
- **Correlation:** 8 rules with confidence scoring and evidence
- **Incidents:** status workflow, comments, auto-generated postmortem on resolve, similar incidents
- **Real-time:** Socket.io updates scoped to each project
- **Alerts:** email (Resend) and Slack incoming webhooks
- **AI summary:** Hugging Face model, with a template fallback
- **Dashboard:** service health, incident feed, incident detail, team management, project settings, public status page
- **Demo:** demo app with monitoring middleware, a traffic simulator, and a signed deploy trigger

## Tech Stack

| Layer           | Technology                                   |
| --------------- | -------------------------------------------- |
| Backend         | Node.js, Express, TypeScript                 |
| Database        | PostgreSQL (Supabase), Drizzle ORM           |
| Queue and cache | Redis, BullMQ (used when Redis is available) |
| Real-time       | Socket.io                                    |
| Frontend        | React, Vite, TypeScript, Tailwind CSS        |
| AI              | Hugging Face chat completions                |
| Email           | Resend                                       |
| Testing         | Vitest                                       |
| CI              | GitHub Actions                               |

## Repository Layout

```
backend/     API, worker, rule engine, database schema and migrations
frontend/    React dashboard
demo-app/    Monitored sample shop, simulator, and deploy trigger
.github/     CI workflow
```

## Running Locally

**Prerequisites:** Node.js 20+, a PostgreSQL database (Supabase works), and optionally a Redis instance (Upstash works).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in `backend/.env`:

| Variable                | Purpose                                |
| ----------------------- | -------------------------------------- |
| `DATABASE_URL`          | PostgreSQL connection string           |
| `JWT_SECRET`            | Long random string for signing tokens  |
| `PORT`                  | Usually `3001`                         |
| `FRONTEND_URL`          | Usually `http://localhost:5173`        |
| `GITHUB_WEBHOOK_SECRET` | Shared secret for signed deploy events |
| `REDIS_URL`             | Optional. Enables the BullMQ path      |
| `HUGGING_FACE_API_KEY`  | Optional. Enables AI summaries         |
| `RESEND_API_KEY`        | Optional. Enables email alerts         |

Then run:

```bash
npm run db:migrate
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:3001
VITE_SOCKET_URL=http://localhost:3001
```

Then run `npm run dev` and open `http://localhost:5173`.

### 3. Demo App

```bash
cd demo-app
npm install
cp .env.example .env
```

Set `RADIX_API_KEY` to the key shown when you create a project in RADIX, and `RADIX_PROJECT_ID` to that project's ID. Then run `npm run dev` (port 4000).

## Demo Walkthrough

1. Register in the dashboard and create a project. Copy the API key (it's shown once).
2. Put the key in `demo-app/.env` and start the demo app.
3. Let normal traffic run for a minute to build a baseline.
4. Trigger a deployment: `npm run deploy -- --repo=<owner/repo> --projectId=<id> --author=<name>`
5. Break the demo shop: `POST http://localhost:4000/admin/break`
6. Watch the incident appear on the dashboard.
7. Restore the shop: `POST http://localhost:4000/admin/fix`

## Tests and Checks

```bash
cd backend
npx tsc --noEmit     # typecheck
npm test             # Vitest suite
```

CI runs the backend typecheck and tests, the frontend build, and the demo-app typecheck on every push.

## Known Limitations

- Detection only runs for services with an error rate of 8% or higher in the last minute.
- CPU in the demo app is simulated.
- An incident is raised at most once per service every 10 minutes.
- Without Redis, the worker runs on a 10-second polling loop instead of the BullMQ queue.

## Status

Working: authentication, project and key management, ingestion, the detection worker, the rule engine, incident creation, and the dashboard.
