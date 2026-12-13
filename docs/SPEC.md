# CHITRKAARI product spec

Live custom apparel printing booth. *Scan, Customize & Pick Up in 5 Mins.*

---

## 1. Design system

Modern minimalist streetwear. Clean editorial, closer to Uniqlo or Linear than
to a fairground. The carnival shows up once, as a detail, and nowhere else.

| Token | Value | Used for |
|---|---|---|
| Canvas | `#FAFAFA` | page background |
| Surface | `#FFFFFF`, `1px solid #EAEAEA` | every card |
| Ink | `#111111` | primary text, secondary buttons |
| Muted | `#666666` | secondary text |
| Crimson | `#C82333` | primary CTA + active progress **only** |
| Amber | `#D97706` | live status badge **only** |

- **Type:** Plus Jakarta Sans. JetBrains Mono for tokens (`A21`), timers (`04:00`)
  and prices (`₹499`).
- **Icons:** Lucide, `1.5px` stroke.
- **Carnival micro-detail:** the token ticket stub: CSS radial-gradient notches
  on the left and right edges, dashed perforation line. No extra DOM.

**Anti-slop rules.** No purple/blue gradients. No glowing neon cards. No clipart.
No decorative borders. No emoji scatter. One accent colour, used at roughly 10%.

---

## 2. Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 14 App Router, TypeScript, Tailwind |
| Data / realtime / storage | Supabase (Postgres, Realtime, `uploads` bucket) |
| AI | fal.ai `flux/dev/image-to-image` via `/api/ai-transform` |
| Payments | Razorpay, 50% UPI advance |

Server-only secrets: `FAL_KEY`, `RAZORPAY_KEY_SECRET`,
`SUPABASE_SERVICE_ROLE_KEY`, `COUNTER_PIN`.

---

## 3. Consumer flow: `/`

Three-step stepper with a sticky bottom checkout bar.

**Step 1. Apparel & fit**

| Product | Price | Pay now | At pickup | Customisation |
|---|---|---|---|---|
| Name & Number Tee | ₹399 | ₹200 | ₹199 | Name or number press only |
| Full Custom Photo Tee | ₹499 | ₹250 | ₹249 | Photo upload plus AI styles |
| Women's Jacket | ₹899 | ₹450 | ₹449 | Photo upload plus AI styles |
| Varsity or Denim Jacket | ₹1,299 | ₹650 | ₹649 | Photo upload plus AI styles |

The ₹399 tee is a different flow, not a cheaper one: it skips the upload and the
AI pills entirely and asks only for a name or number, which becomes required
rather than optional. Its design category is logged as `name_number`.

Circular swatches with an active ring: Jet Black, Crisp White, Lavender,
Sand Beige. Segmented pills for size (S/M/L/XL) and quantity (1/2/3+).

**Step 2. Studio**

Tap-to-upload, compressed client-side to under 1.5 MB. Flat vector garment
canvas with drag-to-position and pinch or slider zoom. Optional name/number.

Ten style pills, hidden on the ₹399 tee, capped at **3 free generations per
session** (styles are free to browse, each generation costs money):

`Anime` · `Cutify` · `Glorify` · `Negative` · `Sketch`
`Graffiti` · `Retro` · `Y2K` · `Comic` · `Noir`

Caption under the canvas, 12px `#666666`:
*This design is getting generated with AI. The final print will be more polished.*

**Step 3. Checkout**

First name (seeds the token letter), WhatsApp number, Instagram (optional), and
a pre-checked **OG Founder's Club** opt-in. Sticky bar shows Total, Due now, Due
at pickup, with the crimson CTA: `Pay ₹250 and start printing →`

---

## 4. Live tracker: `/track/[token]`

Ticket stub header: `A21`, customer name, live `mm:ss` countdown computed as
`(active orders ahead × 2.5) + 2` minutes.

Five-stage vertical tracker, synced over Supabase Realtime with a 15-second poll
as a venue-wifi fallback:

1. **Photo downloaded**: artwork queued
2. **Printer heating**: press warming to 175°C
3. **Almost there**: pressing your garment
4. **Packaging with affection**: quality check & folding
5. **Done**: ready at the pickup counter *(confetti + haptic)*

"While you wait": a live-update info pill, then a horizontal scroll of
Custom Photo Diary ₹349, Minimal Desk Plaque ₹399, and the ₹100-off story-tag offer.

---

## 5. Counter ops: `/counter`

PIN-gated. Compact rows sorted oldest-first: token badge, name, phone, item,
colour, size, `₹250 paid / ₹249 due`, a print-file download, and one
**Advance stage →** button that updates the customer's phone live.

**+ Walk-in order** modal for manual entry when cellular data drops, so the
queue never stalls.

---

## 6. Brand data: `/counter/analytics`

Sell-through by **product, design category, size, colour and event**, plus
totals for orders, units, gross, collected and outstanding.

One-click **Export OG Club CSV**: Name, Phone, Instagram, Item Bought, Colour,
Size, Design, Amount, Token, Date. The seed list for the D2C launch.

---

## 7. Data model

| Table | Holds |
|---|---|
| `event_sessions` | one row per pop-up; exactly one active |
| `orders` | public-safe order record, token, stage, amounts, design category |
| `order_contacts` | phone, Instagram, club opt-in. **No RLS policy, service role only** |
| `daily_sequences` | per-day rolling counter behind `issue_token()` |
| `ai_usage` | preview ledger for the server-side cap |

**Token format.** First letter of first name + rolling daily number → `A21`.
Issued by `issue_token()`, which takes the sequence atomically and is idempotent,
so a replayed payment callback cannot burn a second token.

---

## 8. Known gaps

- **WhatsApp "ready" alerts** are not wired. Needs a Gupshup or Interakt account
  and an approved template. The counter has tap-to-call in the meantime.
- **Founder's Club consent.** The opt-in ships pre-checked. Fine for one fest;
  before the list is used for marketing, add a line saying what will be sent and
  how to opt out. DPDP consent is meant to be free and specific, and a
  pre-ticked box is the pattern regulators flag.
- **Balance collection** is marked by hand at the counter. No second payment leg.
