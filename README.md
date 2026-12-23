# RentForge Server

Backend API for **RentForge**, an equipment rental platform where customers can
rent construction, photography, vehicle, agriculture, electronics and event
equipment from local owners across Bangladesh. Built with Express, TypeScript
and MongoDB (Mongoose).

**Live API:** TBD after deployment

**Client:** RentForge client (Next.js + BetterAuth) — the client issues JWTs,
this server verifies them against the client's JWKS endpoint and reads each
user's role (`customer` / `owner` / `admin`) from the shared MongoDB `user`
collection.

## Features

- Public equipment catalogue: search (name + location), category / rental-type
  / price-range / availability filters, price & newest sorting, pagination
- Role-based access control with three middlewares: `verifyRenter` (customer),
  `verifyOwner`, `verifyAdmin`, on top of `verifyToken` (JWKS verification)
- Favorites for customers, with duplicate protection
- Bookings with server-side price calculation (daily / weekly / monthly units)
  and overlap-based availability checking (409 when fully booked)
- Stripe Checkout payments in BDT with idempotent payment verification
- Owner equipment management (new listings start as `pending`) and analytics
  with monthly earnings
- Admin user management, equipment approval workflow, rentals and analytics
  with monthly bookings/revenue
- Daily cron job that marks finished confirmed bookings as `completed`
- Idempotent seed script with realistic Bangladeshi equipment and reviews

## API Summary

All routes are under `/api`. Errors return JSON `{ message }`.
Authenticated routes expect `Authorization: Bearer <BetterAuth JWT>`.

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | DB/auth/Stripe status |
| GET | `/api/equipment` | Public | Approved equipment (search/filter/sort/pagination) |
| GET | `/api/equipment/:id` | Public* | Equipment details (*pending/rejected: owner/admin only) |
| GET | `/api/reviews?limit=6` | Public | Customer reviews |
| GET | `/api/stats` | Public | Home page counters |
| GET / PATCH | `/api/profile` | Logged in | View / update profile (name, image, phone, address) |
| GET / POST / DELETE | `/api/favorites` | Customer | List / add / remove favorites |
| GET | `/api/favorites/check/:equipmentId` | Customer | Is this equipment favorited? |
| POST | `/api/bookings` | Customer | Create a booking (price + availability checked) |
| POST | `/api/payments/create-checkout-session` | Customer | Start Stripe Checkout for a booking |
| POST | `/api/payments/verify` | Customer | Verify a Stripe session (idempotent) |
| GET | `/api/my-rentals` | Customer | My bookings |
| POST | `/api/equipment` | Owner | Add equipment (starts as pending) |
| GET | `/api/my-equipment` | Owner | My listings |
| GET | `/api/owner/rentals` | Owner | Bookings for my equipment |
| GET | `/api/owner/analytics` | Owner | Counts, earnings, monthly chart data |
| PATCH / DELETE | `/api/equipment/:id` | Owner / Admin | Edit or delete (owner: own only) |
| GET | `/api/admin/users` | Admin | All users |
| PATCH | `/api/admin/users/:id/role` | Admin | Change a user's role |
| GET | `/api/admin/equipment?status=` | Admin | All equipment, optional status filter |
| PATCH | `/api/admin/equipment/:id/status` | Admin | Approve / reject / set pending |
| GET | `/api/admin/rentals` | Admin | All bookings |
| GET | `/api/admin/analytics` | Admin | Totals, revenue, monthly chart data |

## Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
| --- | --- |
| `PORT` | Port to listen on (default 5000) |
| `MONGODB_URI` | MongoDB connection string (same DB as the client) |
| `CLIENT_URL` | Client origin for CORS and Stripe redirect URLs |
| `AUTH_ISSUER` | BetterAuth base URL (JWT issuer/audience) |
| `JWKS_URL` | BetterAuth JWKS endpoint, e.g. `<client>/api/auth/jwks` |
| `STRIPE_SECRET_KEY` | Stripe secret key (optional locally; checkout returns 503 without it) |
| `ADMIN_EMAIL` | Optional; promoted to admin by the seed script |

## Getting Started

```bash
npm install
cp .env.example .env   # then fill in your values
npm run seed           # seed equipment + reviews (idempotent)
npm run dev            # development with tsx watch
npm run build          # compile TypeScript to dist/
npm start              # run the compiled server
```

## Seed & Demo Accounts

`npm run seed` upserts 16 approved equipment listings across all six
categories (plus 2 pending listings for testing the admin approval flow) and
6 customer reviews. It is safe to re-run.

Seeded equipment belongs to demo owners such as `owner@rentforge.demo`.
To try the dashboards, register accounts on the client first, then set their
roles (`customer` is the default; use the admin panel, or set `ADMIN_EMAIL`
in `.env` and re-run the seed to create your first admin, who can then
promote an account to `owner`).

## Payments (Stripe Test Mode)

Checkout uses Stripe in test mode with currency BDT. Use the standard Stripe
test card to pay:

- Card number: `4242 4242 4242 4242`
- Expiry: any future date · CVC: any 3 digits · ZIP: any value

## NPM Packages

**Dependencies:** express, mongoose, cors, dotenv, jose (JWKS JWT
verification), stripe, node-cron

**Dev dependencies:** typescript, tsx, @types/express, @types/cors,
@types/node, @types/node-cron, mongodb-memory-server (local smoke tests)
