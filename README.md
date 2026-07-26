# Dental Assistant

A production-shaped MVP for multi-practice dental financial analytics, built with Next.js App Router, PostgreSQL, and Auth.js.

## Quick Start

### Local Development

```bash
npm install
npx prisma generate
npm run seed
npm run dev
```

### Docker

```bash
docker compose up --build
```

Docker runs `prisma migrate deploy` before starting the web server.

### Demo Seed

The seed script creates a demo practice with:
- Practice "Demo Practice"
- Owner `demo@dentalassistant.local` / `DemoPassword123!`
- 3 providers (Dr. Avery Morgan, Dr. Jordan Rivera, Taylor Lee) [synthetic demo names]
- 4 insurance plans (Cigna, Delta, Aetna, FFS)
- 23 CDT procedures with costs from workbook
- 11 synthetic appointments with profitability calculations

## Auth

Uses Auth.js with Credentials provider and JWT sessions.

| Role   | Permissions                          |
|--------|--------------------------------------|
| OWNER  | Full access (manage staff, billing)  |
| ADMIN  | Manage costs, labor rates, overhead  |
| ANALYST| Read-only dashboard and analytics    |

Signup accepts `practiceName`, `name`, `email`, `password` only. Password minimum 10 chars.

## Stripe Billing

Stripe integration is **disabled by default**. To enable:

1. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` in `.env`
2. Owners/admins can initiate checkout from the billing section
3. Webhook stores events idempotently and maps subscriptions to practices

Billing CTA shows "Configuration required" when Stripe vars are absent.

## Tenant Isolation

All business records carry `practiceId`. Every query/action is scoped to the session's practice. No tenant ID comes from the browser.

## Profitability Formulas

- Doctor minutes: exam minutes (hygiene) else scheduled minutes
- Assistant cost: duration * assistantCount * rate ($36/hr)
- Hygienist cost: only for hygiene appointments, duration * rate ($54/hr)
- Supplies/labs: sum quantity * effective-dated procedure cost
- Monthly overhead: sum of 4 categories ($39,137.91)
- Overhead/hour: monthly overhead / 103.2 clinical hours
- Appointment overhead: duration/60 * overhead/hour
- Total cost: labor + supplies/labs + overhead
- Profit: revenue - total cost
- Margin: profit/revenue * 100 (null if revenue=0)

Cancelled appointments are excluded from analytics.

## Workbook Mapping

The 23 CDT procedures, overhead categories, labor rates, and appointment data are seeded from the workbook `profitabilitymodel.xlsx`. The file is preserved unchanged.

**Disclaimer: All provider names and patient data are synthetic. The local source workbook (`profitabilitymodel.xlsx`) is intentionally excluded from the public source repository and Docker images. No real PHI/clinical data is included.**

## Migrations

```bash
npx prisma migrate deploy   # apply to production
npx prisma migrate push     # apply schema changes locally
```

## Limitations

- No clinical/PHI data (synthetic only)
- No patient names
- No invitation flow
- No external integrations beyond Stripe scaffold
- Demo seed is not auto-seeded in production

## Environment Variables

| Variable                     | Required  | Default              |
|------------------------------|-----------|----------------------|
| `DATABASE_URL`               | Yes       | local postgres       |
| `NEXTAUTH_SECRET`            | **Yes**     | (none; must be set in env) |
| `NEXTAUTH_URL`               | No          | http://localhost:3000|
| `STRIPE_SECRET_KEY`          | No          | empty (billing off) |
| `STRIPE_PRICE_ID`            | No          | empty               |
| `STRIPE_WEBHOOK_SECRET`      | No          | empty               |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`| No   | empty               |

*Note: `src/middleware.ts` is the Next.js middleware file (file name is correct per framework).*
