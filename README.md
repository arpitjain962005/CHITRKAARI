# Scan, Customize & Pick Up in 5 Mins

Next.js 14 (App Router) · Supabase · Razorpay · fal.ai
Four surfaces: `/` consumer flow, `/track/[token]` live tracker, `/counter` ops,
`/counter/analytics` brand data.

## Design system
| Token | Value | Used for |
|---|---|---|
| Canvas | `#FAFAFA` | page background |
| Surface | `#FFFFFF` + `1px #EAEAEA` | every card |
| Ink / Muted | `#111111` / `#666666` | text |
| Crimson | `#C82333` | primary CTA + active progress **only** |
| Amber | `#D97706` | live status badge **only** |

Plus Jakarta Sans for text, JetBrains Mono for tokens, timers and prices.
The only carnival detail is the perforated ticket stub on the tracker: CSS
radial-gradient notches, no extra DOM. No gradients, no neon, no clipart.

## Setup
1. `npx create-next-app@latest booth --typescript --tailwind --eslint --app --src-dir`,
   then copy these files over.
2. `npm install`
3. Supabase → SQL Editor → run `supabase/schema.sql` (tables, `issue_token()`,
   RLS, realtime, `uploads` bucket, a default event session).
4. `cp .env.example .env.local` and fill in keys + a 4-digit `COUNTER_PIN`.
5. `npm run dev`

Fonts load from Google Fonts via `<link>`. To self-host them (one less round trip
on 4G), swap to `next/font/google` in `src/app/layout.tsx` and set
`--font-sans` / `--font-mono` from the returned `variable`.

## Flow
`/` → apparel & fit → studio (upload compressed to <1.5 MB, 10 style pills, 3 free generations) → checkout with OG Founder's Club opt-in → Razorpay 50% advance.
`verify-payment` checks the HMAC, then `issue_token()` atomically takes the next
daily number → `A21` → `/track/A21`.

Tracker subscribes to Supabase Realtime with a 15s poll as a venue-wifi safety net,
and runs a live `mm:ss` countdown from `(orders_ahead × 2.5) + 2` minutes.

Counter polls every 4s: one tap per stage, print-file download, walk-in modal.
Analytics aggregates sell-through by product, design category, size, colour and
event, and exports the OG Club list as CSV.

## Deploying to Vercel

1. Import the repo, framework preset Next.js, no build overrides needed.
2. Add these in Settings, Environment Variables, for Production and Preview both:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_RAZORPAY_KEY_ID
NEXT_PUBLIC_BRAND_HANDLE
NEXT_PUBLIC_EVENT_NAME
SUPABASE_SERVICE_ROLE_KEY
FAL_KEY
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
COUNTER_PIN
```

3. Redeploy.

The build itself no longer needs any of them. Supabase, Razorpay and the counter
PIN are all constructed on first request, not at module scope, because Next's
"collect page data" step imports every route file during `next build`. A client
built at module scope throws `supabaseUrl is required` there and fails the whole
build, which is what happened on the first deploy. Every API route is also
`export const dynamic = 'force-dynamic'`, so nothing is prerendered.

Without the env vars the site builds and serves, but any route that touches
Supabase, fal.ai or Razorpay returns a 500 saying what is unset.

## Security
- `FAL_KEY`, `RAZORPAY_KEY_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `COUNTER_PIN`
  are server-only. Nothing sensitive is `NEXT_PUBLIC_`.
- **Phone, Instagram and club opt-in live in `order_contacts`, which has no RLS
  policy**, service role only. The tracker needs anon SELECT on `orders` for
  Realtime, and those rows carry no PII beyond a first name.
- Preview cap is enforced in the database (`ai_usage`), not just localStorage:
  3 per session, 12 per IP per day. A localStorage-only cap is one devtools
  click away from unlimited fal.ai spend.
- Razorpay signature compared with `timingSafeEqual`; `issue_token()` is
  idempotent, so a replayed callback can't burn a second token.
- `/counter` cookie is an HMAC of the PIN, httpOnly, 16h.

## Not built yet
WhatsApp "ready" alerts, needs a Gupshup/Interakt account and an approved
template. The counter has tap-to-call in the meantime.
