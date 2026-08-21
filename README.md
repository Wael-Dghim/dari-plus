# DARI+

A premium furniture and interior-design commerce platform. Bilingual
French / Arabic with full RTL, a bespoke-quote pipeline alongside standard
purchase, and server-authoritative pricing throughout.

```bash
npm install
npm run dev          # http://localhost:3000 → redirects to /fr
```

No configuration is required to run it. The app boots on a file-backed
datasource seeded from `src/server/data/seed.ts`.

---

## Stack

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 (App Router) | Server components keep pricing and stock off the client; metadata API covers SEO |
| Language | TypeScript, strict | The `fr`/`ar` dictionary pair is compile-time checked — a missing translation is a build error |
| Styling | Tailwind CSS v4 | CSS-first tokens in `globals.css`; no component hardcodes a colour, duration or easing curve |
| Motion | CSS transitions + Motion (`motion/react`) | Split deliberately — see below |
| Validation | Zod | Every mutation entry point parses input server-side |
| Data | File store (default) or Supabase/Postgres | One `DataSource` interface, two drivers |

### Why motion is split across two systems

Scroll reveals are **CSS transitions** toggled by one shared
`IntersectionObserver` (`src/components/motion/reveal.tsx`). A page with sixty
revealing elements costs sixty attribute writes, not sixty JS animation
subscriptions, and the transitions run on the compositor.

Motion (Framer) is reserved for what CSS cannot express well: the cart drawer,
gallery crossfades, price and quantity roll-overs, wizard step transitions,
and SVG path drawing.

The system is three speeds and four curves, defined once in `src/lib/motion.ts`
and mirrored as CSS custom properties in `globals.css`:

```
fast   200ms   micro-interactions — hover, press, swatch state
medium 480ms   component transitions — drawers, panels, steps
slow   900ms   editorial — imagery, headlines, section entrances
```

`prefers-reduced-motion: reduce` resolves every reveal to its final state, so
content is never withheld from anyone.

---

## Architecture

```
src/
├─ app/[locale]/          Routes. French slugs in both languages.
├─ components/
│  ├─ motion/             Reveal, SplitHeadline, Parallax
│  ├─ ui/                 Button, fields, skeletons, section heading
│  └─ …                   home, catalog, product, cart, checkout, quote, account
├─ i18n/                  dictionaries.ts is the single translation source
├─ lib/                   types, money formatting, motion tokens
└─ server/
   ├─ db/                 DataSource interface + local and Supabase drivers
   ├─ actions/            "use server" entry points
   ├─ catalog.ts          filtering, faceting, variant resolution
   ├─ cart.ts             the only place a cart price is produced
   ├─ orders.ts           order creation, stock reservation, payment phases
   └─ payments/           provider interface, offline + Stripe
```

### Money

Every amount is an **integer in millimes** (1 TND = 1000 millimes). No float
touches a price. `formatPrice()` renders three decimals only when the amount
has a fractional part, so catalogue prices read as `480 TND`.

### The variant matrix is sparse on purpose

Not every size exists in every finish. Three states are surfaced separately,
because they lead the customer to different places:

- **offered + in stock** — selectable
- **offered + out of stock** — selectable, CTA becomes a restock notice
- **not offered at all** — struck through, with the bespoke route offered

Seed data encodes real gaps (`30×30 + Noyer` isn't made; `70×70 + Noir` is sold
out) so the behaviour is exercised out of the box.

### Server-side authority

The client may assert exactly two things: a `variantId` and a `quantity`.
Prices, names, images, availability and totals are all recomputed from the
catalogue on every cart read (`src/server/cart.ts`), quantities are capped to
real stock, and unresolvable variants are dropped and reported.

Order access is by opaque token (guests) or session ownership (customers) — a
bare order reference is never sufficient, since references appear in emails.

---

## Payments

Four phases, deliberately separate:

```
order creation → payment init → payment confirmation → order confirmation
```

**No provider marks an order paid on its own say-so.** The default `offline`
provider leaves the order in `awaiting_payment`, which is the truth: the money
has not arrived. Only a signature-verified webhook
(`src/app/api/payments/webhook/route.ts`) can move an order to `paid`, and it
checks the captured amount against the stored total before doing so.

Card payment is offered in the UI **only** when a provider is actually
configured. Showing a card form that cannot take money is worse than not
offering one.

```bash
PAYMENT_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Duplicate submissions are guarded by a client-generated idempotency key: a
double-fire resolves to a single order and decrements stock once.

---

## Bilingual & RTL

`dictionaries.ts` defines `fr` first; `Dictionary = typeof fr` means the `ar`
object fails to compile if a key is missing. The Arabic is written rather than
translated word-for-word — sentence rhythm and length are adapted.

Each script gets its own type system, not one font stretched across both:

- **Latin** — Cormorant Garamond (display) + Jost (UI)
- **Arabic** — Amiri (display) + IBM Plex Sans Arabic (UI)

Arabic is never letter-spaced or uppercased; the `label-eyebrow` and
`prose-editorial` utilities switch behaviour inside an RTL subtree. Numerals
stay Latin and LTR-isolated via `.numeral`, which is correct for Tunisia and
keeps prices intact in RTL context.

Locale is resolved in middleware (cookie → `Accept-Language` q-values → French)
and forwarded as a request header, so `<html lang dir>` is right in the first
byte rather than corrected after hydration.

Directional detail that RTL usually breaks, handled here: the cart drawer
enters from the inline-end edge in both directions; wizard steps advance along
the reading direction; button arrows mirror; the free-shipping progress bar
fills from the correct edge; gallery arrow keys map to physical position.

---

## Data layer

One interface (`src/server/db/types.ts`), two drivers.

**Local (default).** Catalogue from `seed.ts`; everything written — customers,
addresses, orders, quotes, stock, carts — persisted to `.data/store.json`.
Writes are serialised; a read-only filesystem degrades to in-memory rather
than throwing.

**Supabase/Postgres.** Activated when both `NEXT_PUBLIC_SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` are set:

```bash
psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql
psql "$DATABASE_URL" -f supabase/seed.sql
```

`seed.sql` is **generated** from the same TypeScript seed (`npm run gen:seed`),
so the two backends cannot drift.

Stock reservation is a SQL function (`reserve_stock`) that locks rows and
validates the whole basket before decrementing — doing it in two round-trips
from the application would let concurrent checkouts oversell.

RLS is on for every table. The catalogue is publicly readable; customer, order
and quote tables have no permissive policy and therefore deny by default. The
app connects with the service role and enforces ownership in `src/server`,
where the session is known.

---

## Imagery

All artwork is generated: `npm run gen:images` writes 82 layered SVG "material
studies" into `public/images` (~430 KB total). Each is a composed studio scene
— wall, floor, light falloff, object, contact shadow, film grain — with
surfaces filled by procedural materials: wood grain from stretched turbulence,
marble veining from displaced fractal noise, concrete, travertine, linen weave,
brushed brass.

They are deliberately *art* rather than faux-photography.

### Replacing them with real photography

Image URLs are data, not code — they live in `product_images.url` (or
`src/server/data/seed.ts` on the local datasource). Nothing in the component
layer needs to change.

1. **Shoot to these ratios.** `object-cover` crops anything else, and it will
   crop from the centre:

   | Where | Ratio | Filename pattern |
   | --- | --- | --- |
   | Product cards, detail gallery | **4:5** portrait | `products/{slug}-{colour}` |
   | Room / lifestyle shot | 4:5 portrait | `products/{slug}-scene` |
   | Material close-up | 4:5 portrait | `products/{slug}-detail` |
   | Collection panels | 4:3 | `editorial/collection-{slug}` |
   | Hero | 16:9 (safe area centred) | `editorial/hero-primary` |
   | Material swatches | 1:1 | `materials/{slug}` |

2. **Update the extension.** The seed generates `.svg` paths; a JPEG saved
   under a `.svg` filename will be served with the wrong content type. Change
   the extension where the URL is built (`src/server/data/seed.ts`) or in the
   `product_images` rows, then re-run `npm run gen:seed`.

3. **Turn `dangerouslyAllowSVG` back off.** In `next.config.ts` it exists only
   because the placeholder art is SVG. Once the catalogue is raster, delete it
   along with `contentDispositionType` and `contentSecurityPolicy`. This matters
   most if images ever become client-uploadable: a same-origin SVG can carry
   script, and rasterising uploads is the safe path.

Remote sources (Supabase Storage, a CDN) need their host added to
`images.remotePatterns` — `**.supabase.co` is already allowed.

Social cards are a separate matter: they are generated as real **PNG** via
`next/og`, because every social platform refuses SVG for Open Graph. Arabic
cards are given an explicit font — Satori's Latin-only fallback fails outright
on Arabic text.

---

## Routes

| Route | |
| --- | --- |
| `/[locale]` | Homepage — hero, manifesto, collections, featured, materials, bespoke |
| `/[locale]/produits` | Catalogue — search, filters, sort, facets (all state in the URL) |
| `/[locale]/produits/[slug]` | Product — gallery, variant matrix, sticky mobile CTA |
| `/[locale]/demande-devis` | 8-step bespoke quote wizard |
| `/[locale]/panier` · `/commande` · `/commande/succes` | Cart, guest checkout, confirmation |
| `/[locale]/compte/…` | Login, register, profile, orders, order detail, addresses |
| `/[locale]/savoir-faire` | Craft, materials, guarantee, FAQ, locations + directions |
| `/[locale]/realisations` | Case studies |
| `/[locale]/confidentialite` | Privacy policy |
| `/robots.txt` · `/sitemap.xml` | Filter params excluded; hreflang pairs emitted |

---

## Verified

Exercised end-to-end against a production build:

- Variant matrix — 15 of 16 combinations for Éclipse; the excluded pair absent,
  the sold-out pair present with `available: false`
- Cart pricing recomputed server-side — base + size adjustment + finish
  supplement, shipping threshold applied
- Order creation — stock 3 → 1 on a quantity of 2, cart cleared, payment left
  at `awaiting_payment`
- Idempotency — same key returns the same order reference and decrements stock
  once
- Order access — valid token yes, wrong token no
- Quote submission — reference issued, category backfilled from the product
- Catalogue — 12 products, category filter, price sort, search across FR and AR
- RTL — `dir="rtl"`, Arabic titles and metadata, hreflang pairs
- OG images render as PNG in both languages; 404 and locale redirect correct

## Not wired up

Stated plainly rather than faked:

- **Transactional email.** No order confirmation or quote notification is sent.
- **Password reset.** The request endpoint exists and always reports success
  (so it can't enumerate accounts), but issues no token — a reset flow that
  appears to work and sends nothing is worse than a visibly absent one.
- **Newsletter.** The footer form acknowledges the address locally only.
- **Stripe.** Real integration against the documented Checkout Session API, but
  not executed against live credentials — treat the first transaction as the
  integration test. Same caveat for the Supabase driver.
- **Admin dashboard.** Not built; the schema is designed for one.

---

## Deploying

The app builds and runs anywhere Next.js 15 does. Two things must be true
before a deploy is real rather than a demo:

**1. Set `AUTH_SECRET`.** It signs the session and cart cookies. There is a
development fallback, and the app deliberately **throws on boot in production**
if it is unset — an unsigned session cookie is a forgeable one.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**2. Point it at Postgres.** The default datasource writes to `.data/store.json`
on local disk. On a serverless or container platform that filesystem is
read-only or ephemeral, so the store degrades to in-memory and **every order,
quote and account is lost on the next cold start.** It will appear to work,
which is exactly what makes it dangerous. Set both Supabase variables and apply
the migrations:

```bash
psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql
psql "$DATABASE_URL" -f supabase/seed.sql
```

Optional but worth doing: set `NEXT_PUBLIC_SITE_URL` so canonical URLs, sitemap
entries, Open Graph tags and payment return URLs use the real domain instead of
`localhost:3000`.

Payments stay on the honest `offline` path until Stripe is configured — see
[Payments](#payments).

### Vercel

Auto-detected; no `vercel.json` needed. Add the environment variables in
project settings, then:

```bash
npx vercel --prod
```

### Anywhere else

```bash
npm ci && npm run build && npm start   # binds PORT, default 3000
```

Node 20.9+ (declared in `engines`). `next build` and `next dev` share `.next/`,
so don't run a build while a dev server is up — the dev server will fail with
`Cannot find module './vendor-chunks/*.js'` until `.next` is cleared.

---

## Environment

Everything is optional in development. See `.env.example`.

```bash
AUTH_SECRET=            # required in production — signs session + cart cookies
NEXT_PUBLIC_SITE_URL=   # canonical URLs, OG, payment returns
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
PAYMENT_PROVIDER=offline
```

`AUTH_SECRET` has a development fallback and **throws in production** if unset.
Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Scripts

```bash
npm run dev         npm run build       npm start
npm run typecheck   npm run lint
npm run gen:images  npm run gen:seed
```
