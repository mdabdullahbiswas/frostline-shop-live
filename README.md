# FROSTLINE — Men's Winter Fashion

Premium men's winter-fashion shop for Bangladesh: hoodies, jackets,
sweatshirts and sweaters with cash-on-delivery ordering, order tracking,
policies, and an owner admin panel. Fully bilingual (English default,
Bangla available, choice remembered).

Runs free on **Cloudflare Pages + D1** — no card needed.

- Frontend: Vite + React (`src/`)
- Backend: Cloudflare Pages Functions (`functions/api/[[path]].ts`)
- Database: Cloudflare D1, bound as `DB`. Tables and the 12-product seed
  are created automatically on the first request; `migrations/` holds the
  same SQL if you prefer to apply it manually.

## Deploy (Cloudflare dashboard)

1. **Create the database**: Cloudflare dashboard → Storage & Databases →
   D1 → Create database → name it `frostline-shop`.
2. **Create the Pages project**: Workers & Pages → Create → Pages →
   Connect to Git → choose this repository (`mdabdullahbiswas/frostline-shop`),
   production branch `main`.
   - Build command: `npm run build`
   - Build output directory: `dist`
3. **Bind the database**: Pages project → Settings → Bindings → Add →
   D1 database → variable name `DB` → select `frostline-shop`.
   Then redeploy (Deployments → Retry deployment) so the binding applies.
4. Open the site (`https://frostline-shop.pages.dev`), scroll to the
   footer, tap **Admin**, switch to sign-up, and create the owner account
   with your email + password. **Do this immediately after deploying** —
   the first sign-up becomes the only admin; after that sign-up is locked.

No environment variables or secrets are needed.

## Local development

```sh
npm install
npm run build
npx wrangler pages dev dist --d1 DB --port 8788   # site + API + local D1
```

Or `npm run dev` for the frontend alone (API proxied to port 8788).

## How it works

- Prices, coupons (WINTER10 / SHIPFREE), delivery charges (৳70 inside
  Dhaka, ৳130 outside, free above ৳2000), bKash advance outside Dhaka,
  fake-order risk flags and stock decrement all run server-side in the
  Pages Function — the browser never sets totals.
- Tracking needs the order number **and** the mobile number.
- Customer orders/messages are visible only with a valid admin session
  (PBKDF2-hashed password, hashed session token, HttpOnly cookie,
  login lockout after 5 failed attempts).
