# MaintainIQ

**AI-Powered QR Maintenance & Asset History Platform**
*Scan. Report. Diagnose. Maintain.*

A production-ready MERN stack application built for the SMIT Final Hackathon. Facility teams
register physical assets, print a generated QR code for each one, and anyone who scans it can
instantly view the asset's history or file a maintenance issue — which is automatically
triaged by Groq-powered AI (root cause, recommended action, priority, estimated downtime).

---
## Architecture

```
┌─────────────┐      ┌──────────────────┐      ┌─────────────┐
│   React SPA │─────▶│  Express REST API │─────▶│   MongoDB   │
│ (Vite+Tail) │      │   (Node.js 18)    │      │  (Atlas)    │
└─────────────┘      └────────┬─────────┘      └─────────────┘
                               │
                               ▼
                        ┌─────────────┐
                        │   Groq AI   │
                        │ (Llama 3.3) │
                        └─────────────┘
```

- **Backend**: Node.js + Express + Mongoose, JWT auth with role-based access control
  (admin / technician / viewer), Helmet + rate limiting + Mongo-sanitize + XSS protection,
  centralized error handling, structured logging (Winston), health check endpoint,
  admin-only user management (promote/demote/deactivate).
- **Frontend**: React 18 + Vite + Tailwind, React Router, Axios with interceptors,
  auth context, toast notifications, Recharts-powered analytics dashboard.
- **AI**: Groq SDK (`llama-3.3-70b-versatile`) analyzes each reported issue against the
  asset's profile and recent history to return a structured diagnosis (cause, fix, priority,
  downtime estimate).
- **QR codes**: generated server-side per asset (`qrcode` npm package) and stored as a data
  URL; the code encodes a public URL (`/assets/:assetId`) that works without login.
- **Photo evidence**: reporters can attach up to 3 photos per issue (multer, in-memory ->
  base64, no filesystem/S3 dependency).
- **Containers**: multi-stage Dockerfiles for both services (non-root users, health checks).
- **CI/CD**: GitHub Actions — CI (lint, test, docker build validation) on every PR; CD
  (build → push to ECR → zero-downtime ECS Fargate rollout) on merge to `main`.
- **Cloud**: AWS (ECS Fargate + ECR + ALB), with a simpler EC2 + Docker Compose fallback —
  see `deploy/aws/README.md`.

---
## Project structure
```
maintainiq/
├── backend/            Express API (see backend/src)
├── frontend/            React app (see frontend/src)
├── deploy/aws/           ECS task-definition templates + deployment guide
├── docker-compose.yml     Local dev stack (Mongo + API + SPA)
├── docker-compose.prod.yml Production stack (pulls pre-built images)
└── .github/workflows/     ci.yml (test/build) & cd.yml (deploy)
```

---
## Quick start (local, no Docker)

### 1. Backend
```bash
cd backend
cp .env.example .env      # fill in MONGO_URI and GROQ_API_KEY at minimum
npm install
npm run dev                # starts on http://localhost:5000
npm run seed                # optional: creates demo admin/technician + 3 sample assets
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # starts on http://localhost:5173
```

Login with the seeded admin: `admin@maintainiq.com` / `Admin@12345`

---
## Quick start (Docker Compose)
```bash
cp backend/.env.example backend/.env   # fill in GROQ_API_KEY, JWT_SECRET
docker compose up --build
# Frontend: http://localhost:5173
# Backend:  http://localhost:5000
```

---
## Environment variables

### backend/.env
| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `GROQ_API_KEY` | API key from console.groq.com |
| `GROQ_MODEL` | Defaults to `llama-3.3-70b-versatile` |
| `CLIENT_URL` | Frontend origin, for CORS |
| `PUBLIC_APP_URL` | Base URL encoded into generated QR codes |
| `AI_RATE_LIMIT_WINDOW_MS` | Window for the stricter AI-endpoint rate limit (default 10 min) |
| `AI_RATE_LIMIT_MAX` | Max AI/report-diagnosis calls per window (default 20) |

### frontend/.env
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL, e.g. `http://localhost:5000/api` |

---
## API overview

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account (viewer role) |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/auth/me` | Private | Current user |
| GET | `/api/users` | Admin | List/search users |
| GET | `/api/users/:id` | Admin | Get a single user |
| PUT | `/api/users/:id` | Admin | Update role / active status / department |
| DELETE | `/api/users/:id` | Admin | Delete a user account |
| GET/POST | `/api/assets` | Private | List / create assets |
| GET | `/api/assets/:id` | Public | Asset detail (by assetId) + history + reports — QR landing page |
| PUT/DELETE | `/api/assets/:id` | Admin/Tech | Update / delete asset |
| POST | `/api/assets/:id/qrcode` | Admin/Tech | Regenerate QR code |
| POST | `/api/reports` | Public | File a maintenance report (`multipart/form-data`, up to 3 photos, field `images`) — triggers AI diagnosis |
| GET | `/api/reports` | Private | List reports |
| GET | `/api/reports/analytics/summary` | Private | Aggregated stats for dashboard charts (status/priority mix, 14-day trend, avg resolution time) |
| GET | `/api/reports/:id` | Private | Single report |
| PUT | `/api/reports/:id` | Admin/Tech | Update status/assignment |
| POST | `/api/reports/:id/diagnose` | Admin/Tech | Re-run AI diagnosis |
| POST | `/api/ai/diagnose` | Private | Ad-hoc diagnosis without creating a report |
| GET | `/health` | Public | Health check (used by Docker/ALB) |

Photo attachments on reports are stored as base64 data URLs directly on the `MaintenanceReport`
document (same pattern as the generated QR codes) rather than on local disk or S3 — this keeps
the API stateless, which matters since it runs on ephemeral ECS Fargate tasks. Limits: 3 images
per report, 2MB per image (JPEG/PNG/WEBP/GIF only).

`/api/ai/diagnose`, report creation, and re-diagnosis are all rate-limited more tightly
(`AI_RATE_LIMIT_MAX`, default 20 per 10 minutes) than the rest of the API, since each call spends
Groq quota.

---
## Testing
```bash
cd backend && npm test   # Jest + Supertest + in-memory MongoDB
```
Covers auth (registration/login/validation), asset RBAC, report filing + analytics,
and admin-only user management (including the self-demotion/self-deactivation guard rails).

## Deployment
See `deploy/aws/README.md` for full ECS Fargate + ALB instructions, plus a fast-path
EC2 + Docker Compose option. GitHub Actions handles build/push/deploy automatically once
the required repo secrets are configured (documented in that same file).

---
## Roles
- **admin**: full access — manage users (`/users` page: promote/demote/deactivate), assets, reports.
- **technician**: create/update assets, manage reports.
- **viewer**: read-only; can still file reports via QR scan (as can anonymous users).
