# Inventory Reservation System

A take-home style ecommerce inventory reservation demo built with **Next.js 15**, **TypeScript**, **Prisma**, and **PostgreSQL** (Supabase-compatible).

The core requirement is **concurrency correctness**: if two clients reserve the last available unit at the same time, exactly one request succeeds and the other receives **HTTP 409**.

## Features

- Product catalog with per-warehouse stock and computed availability
- Temporary reservations (10 minute TTL)
- Confirm purchase (commits inventory)
- Cancel / release reservation
- Lazy expiry cleanup on new reservations
- Row-level locking with `SELECT ... FOR UPDATE` inside Prisma transactions

## Tech Stack

- Next.js 15 App Router
- TypeScript
- Prisma ORM
- PostgreSQL (Supabase)
- Tailwind CSS

## Prerequisites

- Node.js 20+
- PostgreSQL database (Supabase project recommended)

## Environment Variables

Copy the example file:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |

For Supabase:

1. Open **Project Settings → Database**
2. Copy the **URI** connection string
3. Prefer the **direct** connection for `prisma migrate` (pooler URLs can break migrations)

Example:

```env
DATABASE_URL="postgresql://postgres.[ref]:[password]@db.[ref].supabase.co:5432/postgres"
```

## Setup

```bash
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Useful scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start Next.js dev server |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed products, warehouses, stock |
| `npm run db:reset` | Reset DB and re-seed |
| `npm run test:concurrency` | Parallel reservation stress test |

## API

### `GET /api/products`

Returns products with warehouse stock and `availableUnits = totalUnits - reservedUnits`.

### `GET /api/warehouses`

Returns all warehouses.

### `POST /api/reservations`

```json
{
  "productId": "cuid",
  "warehouseId": "cuid",
  "quantity": 1
}
```

Creates a `PENDING` reservation expiring in **10 minutes**.

- `201` reservation created
- `409` insufficient stock

### `POST /api/reservations/:id/confirm`

Confirms a reservation if still `PENDING` and not expired.

- `200` confirmed
- `410` expired
- `409` invalid state (already released/confirmed)

### `POST /api/reservations/:id/release`

Releases a `PENDING` reservation early.

### `GET /api/reservations/:id`

Fetches reservation details for the checkout UI.

## Concurrency Approach

Race conditions happen when two transactions both read the same available stock and increment `reservedUnits`, overselling inventory.

### Strategy

All stock mutations run inside a **single database transaction** and begin by locking the stock row:

```sql
SELECT id, "totalUnits", "reservedUnits"
FROM "Stock"
WHERE "productId" = $1 AND "warehouseId" = $2
FOR UPDATE;
```

`FOR UPDATE` blocks concurrent transactions on that row until commit/rollback. The second transaction waits, then sees updated `reservedUnits` and correctly fails with **409** if stock is insufficient.

This avoids naive read-then-update logic outside a lock.

Implementation: `src/lib/reservations.ts`

### Why not only Prisma `findUnique`?

ORM reads do not acquire row locks by default. Two concurrent reads can observe the same availability snapshot. Raw SQL `FOR UPDATE` is the minimal, explicit way to enforce serialised updates per stock row.

## Expiry Strategy

Reservations expire after 10 minutes while still `PENDING`.

### Lazy cleanup (implemented)

Before creating a new reservation, the API:

1. Finds expired `PENDING` reservations
2. Decrements `reservedUnits` on their stock rows
3. Marks them `RELEASED`

This keeps the implementation simple and avoids background infrastructure for a take-home scope.

### Production improvement

In production you would typically add:

- A cron job or queue worker (e.g. Supabase Edge Function, GitHub Actions cron, BullMQ worker) that periodically releases expired reservations
- Optional DB partial index on `(status, expiresAt)` where `status = 'PENDING'` for efficient sweeps
- Metrics/alerts on stale `PENDING` rows

Lazy cleanup alone means expired stock may remain reserved until the next reservation attempt touches the system.

## Tradeoffs

| Choice | Benefit | Cost |
|--------|---------|------|
| `SELECT FOR UPDATE` | Strong correctness per SKU/warehouse | Row lock contention under extreme load |
| Lazy expiry | No worker infrastructure | Expired units may linger until next write |
| Single stock row per product/warehouse | Simple mental model | No lot/bin granularity |
| 10 minute TTL constant | Easy checkout window | Not configurable per product |

## Project Structure

```
prisma/
  schema.prisma      # models, enums, indexes
  seed.ts            # sample catalog
src/
  app/
    api/             # route handlers
    reservations/    # checkout page
    page.tsx         # product listing
  components/        # UI
  lib/
    reservations.ts  # transactional domain logic
    prisma.ts        # Prisma singleton
  types/
scripts/
  concurrency-test.ts
```

## Deployment Notes

1. Set `DATABASE_URL` in your hosting provider (Vercel, etc.)
2. Run migrations in CI/CD: `npx prisma migrate deploy`
3. Ensure `postinstall` runs `prisma generate` (configured in `package.json`)
4. Use a direct Postgres connection or Prisma-compatible pooler for serverless

## Testing Concurrency Locally

1. Seed the database and note a product/warehouse pair with **1** available unit  
   (seed includes Wireless Headphones @ Central Fulfillment with `totalUnits: 1`).
2. Start the dev server: `npm run dev`
3. Grab IDs from `/api/products`
4. Run:

```bash
PRODUCT_ID=... WAREHOUSE_ID=... npm run test:concurrency
```

Expected: exactly **one** `201` and the rest `409`.

## Future Improvements

- Background expiry worker + observability
- Idempotency keys on `POST /api/reservations`
- Reservation quantity limits per customer/session
- Integration tests with real Postgres (e.g. Testcontainers)
- Admin UI for stock adjustments
- Webhook/event on `CONFIRMED` for order fulfillment

## License

MIT (for take-home / demo use).
