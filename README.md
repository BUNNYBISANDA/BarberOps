![BarberOps — Engineered Chaos project 05](docs/portfolio/cover.svg)

# BarberOps

**Selected work / 05**

A role-based barbershop operations application for appointment scheduling, queue management and payment processing.

[Data model](prisma/schema.prisma) · [Server actions](lib/actions)

## Problem

Coordinate customers, barbers and administrators around the same booking state and service availability.

## Application

![BarberOps sign-in screen](docs/portfolio/application.png)

*Local login screen. Booking and staff screens require local accounts and database configuration.*

## Key features

- Customer booking and appointment history
- Barber dashboard, queue and schedules
- Admin service, barber and reporting pages
- Stripe Checkout and webhook handling

## Architecture

```mermaid
flowchart LR
  C[Customer] --> W[Next.js App Router]
  B[Barber] --> W
  A[Administrator] --> W
  W --> G[Session and role guards]
  G --> D[Server actions]
  D --> P[(PostgreSQL via Prisma)]
  W --> S[Stripe Checkout]
  S --> H[Webhook route]
  H --> P
```

## Technical stack

Next.js, React, TypeScript, Prisma, PostgreSQL, Stripe, bcryptjs, jose.

## Engineering decisions

Booking and payment creation share a transaction. PostgreSQL overlap constraints reject collisions, including concurrent bookings. Role guards enforce access to server actions.

## Getting started

Node.js 22+, npm, PostgreSQL. Configure Stripe test mode for payment testing.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

## Environment configuration

Create .env in the repository root. Use local PostgreSQL and Stripe test credentials.

```dotenv
DATABASE_URL=postgresql://<role>:<password>@localhost:5432/barberops
AUTH_SECRET=<generated-secret>
STRIPE_SECRET_KEY=<test-secret-key>
STRIPE_WEBHOOK_SECRET=<test-webhook-secret>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Testing and verification

Run the checks from the application directory with local development configuration.

```bash
npm run lint
npm run build
```

## Status and limitations

Development application. No automated test script is declared; manually test role boundaries, overlapping bookings, queue transitions and Stripe test webhooks. Administrator provisioning requires an authorized database setup. No public demo verified.

---

[Bisanda Jayathilaka](https://github.com/BUNNYBISANDA) · Engineered Chaos
