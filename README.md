# 🔥 Fireguard — Fire Extinguisher Management System

An enterprise-grade platform connecting **companies** that sell & service fire extinguishers
with the **customers** who own them. The system tracks every extinguisher's lifecycle,
proactively warns before expiry, and automatically notifies both parties when an
extinguisher expires so they can take action and contact the relevant authorities.

## ✨ Features

- **Passwordless auth** — email OTP (one-time password) over SMTP, issued as JWT sessions.
- **Role-based access** — `ADMIN`, `COMPANY`, `CUSTOMER`.
- **Company workspace** — register customers, record orders, register extinguishers with
  serials, types, capacities, and expiry dates.
- **Customer workspace** — view owned extinguishers, expiry countdowns, and notifications.
- **Expiry engine** — a daily cron job re-evaluates statuses (`ACTIVE → EXPIRING_SOON → EXPIRED`),
  creates in-app notifications, and emails both customer and company.
- **Notification center** — in-app + email alerts.
- **Dashboard analytics** — fleet health, upcoming expiries, KPIs.
- **RESTful API** — clean, versioned, documented endpoints.

## 🏗️ Architecture

```
Fire/
├── backend/                 # Node + Express + TypeScript REST API
│   ├── prisma/              # Prisma schema, migrations, seed
│   └── src/
│       ├── config/          # Typed env loading
│       ├── lib/             # prisma client, mailer, jwt
│       ├── middleware/      # auth, validation, error handling
│       ├── modules/         # feature-sliced: auth, users, companies,
│       │                    #   extinguishers, orders, notifications, dashboard
│       ├── jobs/            # cron jobs (expiry engine)
│       └── utils/           # shared helpers
├── frontend/                # Next.js 14 App Router + Tailwind UI
│   ├── app/                 # routes (auth, dashboard)
│   ├── components/          # design system + feature components
│   └── lib/                 # api client, auth store
└── docker-compose.yml       # Postgres (+ Mailhog for local SMTP testing)
```

### Layered backend
`HTTP route → controller (req/res) → service (business logic) → Prisma (data)`
Cross-cutting concerns (auth, validation, errors) live in middleware.

## 🚀 Quick start

### 0. Prerequisites
- Node 18+
- Docker (for Postgres + local mail catcher), or your own Postgres + SMTP.

### 1. Infrastructure
```bash
docker compose up -d
```
This starts Postgres on `5432` and **Mailhog** (a local SMTP catcher) on `1025` (SMTP) /
`8025` (web UI at http://localhost:8025 — view OTP emails here in dev).

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:migrate     # create the schema
npm run seed               # demo company, customer, extinguishers
npm run dev                # http://localhost:4000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                # http://localhost:3000
```

### 4. Log in
Go to http://localhost:3000, enter `owner@acme-fire.com` (seeded company) or
`customer@example.com` (seeded customer), then read the OTP code at http://localhost:8025.

## 📚 API overview

| Method | Endpoint                       | Description                       |
|--------|--------------------------------|-----------------------------------|
| POST   | `/api/v1/auth/request-otp`     | Send an OTP to an email           |
| POST   | `/api/v1/auth/verify-otp`      | Verify OTP → JWT                  |
| POST   | `/api/v1/auth/register`        | Create an account                 |
| GET    | `/api/v1/auth/me`              | Current user                      |
| GET/POST | `/api/v1/companies`          | List / create companies           |
| GET/POST | `/api/v1/customers`          | List / create customers           |
| GET/POST | `/api/v1/extinguishers`      | List / register extinguishers     |
| PATCH/DELETE | `/api/v1/extinguishers/:id` | Update / remove                |
| GET/POST | `/api/v1/orders`             | List / create orders              |
| GET    | `/api/v1/notifications`        | List notifications                |
| PATCH  | `/api/v1/notifications/:id/read`| Mark read                        |
| GET    | `/api/v1/dashboard/stats`      | KPIs & analytics                  |

See `backend/src/modules/**/**.routes.ts` for the full surface.

## 🔐 Security notes
- OTPs are single-use, time-boxed, and hashed at rest.
- JWTs are short-lived; rotate `JWT_SECRET` per environment.
- All mutating routes are role-guarded.
- Swap Mailhog for a real SMTP provider (SES, Postmark, Resend SMTP) in production.
