# BS Meuble — mobilier & agencement sur mesure

Storefront and admin dashboard for a Tunisian furniture and interior woodwork workshop.
Customers can buy pieces in **standard size** (fixed price in DT, cash on delivery) or request a
**sur-mesure quote** (their own dimensions, wood and finish). The team handles orders and quotes
from `/admin`.

**Stack:** TanStack Start (React 19, server rendering) · Vite · Tailwind CSS 4 · shadcn/ui ·
Supabase (Postgres, Auth, Row Level Security) · Vercel.

## Features

- **Catalogue**: 5 categories, filters, search, favorites, cart. Each product card has three
  actions: **Commander** (adds the piece and opens the checkout form directly), **Sur-mesure**
  (opens the quote form directly) and a small WhatsApp button that opens a chat with the shop
  about that product.
- **Taille standard / Sur-mesure** switch on every product (each mode can be turned off per
  product in the admin).
- **Quote form**: Largeur / Hauteur / Profondeur (cm), wood or finish, notes, name,
  phone/WhatsApp, city and optional email. Each request gets a reference like `DEV-2026-01004`.
- **Checkout**: delivery details, then a reference like `CMD-2026-01049`. The database
  recalculates prices; anything the browser sends is ignored.
- **Customer accounts `/compte`**: anyone can sign up with name, phone, city, email and password
  (no confirmation email, see setup step 4). Signed-in customers get their details pre-filled and
  follow their own orders and quotes, including the quote price, with a progress bar. Ordering
  without an account still works.
- **Admin `/admin`** (Supabase login, admins only). Visitors and customers see no link to it: type
  `/admin` in the address bar and sign in. The dashboard button then shows in the site header.
  - overview built from real data. Payment is on delivery, so the **chiffre d'affaires** counts
    what is delivered: standard orders and sur-mesure quotes (with their quoted price) marked
    _Livré_, in the month of delivery. Confirmed or in-production work shows apart as
    **En cours**, and a delivered quote without a price is flagged until you add it.
  - **Demandes de devis**: dimensions and notes, quote price, the 6 statuses, and
    pre-filled WhatsApp and phone buttons
  - **Commandes**: statuses and internal notes
  - **Produits**: add, edit, delete, and the standard / sur-mesure switches
  - **Page d'accueil**: the announcement bar, the big home image, the « Nouvelle collection »
    card (its title and which product it shows) and how many featured products « Notre
    sélection » shows (4, 8 or 12), with a live preview; plus the featured-product switches
  - new orders and quote requests appear on their own (refresh every 30 s while the page is open)
    with a notification
- **Demo mode**: without Supabase variables the app runs on built-in demo data stored in the
  browser, customer accounts included. `/admin` is then open only in local development and stays
  closed in production.

## Run locally

```sh
npm install          # or: bun install (bun.lock is the lockfile of record)
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev          # http://localhost:8080
```

Scripts: `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`.

## Set up Supabase (once)

1. **Create the tables and security rules.** In Supabase, open **SQL Editor → New query**,
   paste [`db/schema.sql`](db/schema.sql) and click **Run**. The script can be run again safely:
   after pulling a new version, run it again (it adds the `site_settings` table used by the
   _Page d'accueil_ settings, for example).
2. **Import the 15 starter products.** Run [`db/seed.sql`](db/seed.sql) the same way. You can
   also skip this and click _Importer le catalogue de départ_ in the admin later.
3. **Create your admin account.**
   - Go to **Authentication → Users → Add user → Create new user**, enter your email and a
     strong password, and tick **Auto Confirm User**.
   - Then run in the SQL editor:
     ```sql
     insert into public.admin_users (user_id)
     select id from auth.users where email = 'your-email@example.com'
     on conflict do nothing;
     ```
4. **Let customers sign up without a confirmation email.** Go to
   **Authentication → Sign In / Providers**: keep _Allow new users to sign up_ **on**, and under
   **Email** turn **off** _Confirm email_. A customer account is never an admin: only accounts
   listed in `admin_users` are. If you leave _Confirm email_ on, the site tells new customers to
   check their inbox (Supabase's built-in mailer only sends a few emails per hour).
5. **Copy the keys.** In **Project Settings → API**, copy the _Project URL_ and the
   **anon public** key into `.env.local`. Never use the `service_role` key: the app doesn't need
   it, and it bypasses every security rule.

### E-mail the owner about new orders and quotes (optional)

The database e-mails the owner through [Resend](https://resend.com) for every order and quote
request, plus a recap at 8:00 (Tunis) of anything still _En attente_ after 24 hours.

1. Create the Resend account **with the owner's address**: without a verified domain, Resend only
   delivers to the account's own address. Create an API key with _Sending access_.
2. In Supabase, go to **Integrations → Vault → Add new secret**: name `resend_api_key`, value the
   key. Never put it in the code, in a `VITE_*` variable or in a SQL file.
3. Run [`db/notifications.sql`](db/notifications.sql) in the SQL editor.
4. Set the address used by the dashboard button, then send a test:
   ```sql
   update private.email_settings set site_url = 'https://your-site.example';
   select private.send_test_email();
   ```

The recipient, sender, daily limit and on/off switch are in `private.email_settings`. The comments
at the end of the script show how to read Resend's answer if nothing arrives.

### What the security rules allow

| Who                      | Products | Orders / quotes                                                    |
| ------------------------ | -------- | ------------------------------------------------------------------ |
| Visitor (anon key)       | read     | create only through `place_order()` / `submit_quote()`; no reading |
| Customer (logged in)     | read     | their own orders and quotes through `my_orders()` / `my_quotes()`  |
| Admin (in `admin_users`) | full     | read, update status, quote price, notes, delete                    |

Home page settings (`site_settings`): everyone can read them, only admins can change them.

Both functions check every field, recalculate order prices from the `products` table, and accept
at most 5 submissions per phone number per hour. When the visitor is signed in, they also link
the order or quote to the account (`user_id`). `my_orders()` and `my_quotes()` return only the
caller's rows and never the internal admin notes.

## Deploy to Vercel

1. In Vercel, go to **Add New → Project** and import this GitHub repository. Keep the detected
   settings: the build command is `npm run build`, and nitro produces the Vercel output itself.
   No `vercel.json` is needed. This is a server-rendered app, so don't add single-page-app
   rewrites.
2. In **Settings → Environment Variables**, add these for **Production** and **Preview**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy. `VITE_*` values are baked in at build time, so **redeploy** after changing them.
4. In Supabase, go to **Authentication → URL Configuration** and set _Site URL_ to your Vercel
   domain.

## Customise

- Shop name, phone, WhatsApp, email, Facebook and Instagram links: [`src/lib/site.ts`](src/lib/site.ts).
  Every page, the footer and the WhatsApp buttons read them from there.
- Logo and icons: [`public/brand/`](public/brand) (`logo.webp` for light backgrounds,
  `logo-light.webp` for dark ones), plus `public/favicon.ico` and `public/apple-touch-icon.png`.
  The original artwork is `src/logo/logo_final.jpg`.
- Home page texts, image and featured products: in the admin, tab **Page d'accueil**.
- Woods and finishes offered in the quote form: `WOOD_FINISHES` in
  [`src/data/orders.ts`](src/data/orders.ts).

## Project layout

```
db/schema.sql, db/seed.sql     Supabase tables, RLS policies, functions, starter catalogue
src/lib/supabase.ts            Supabase client (null → demo mode)
src/lib/api.ts                 Supabase queries + row ↔ model mapping
src/store/shop.tsx             ShopProvider: shared state for storefront and admin
src/store/account.tsx          AccountProvider: customer sign-up, sign-in and profile
src/routes/compte.tsx          /compte: customer area (orders, quotes, profile)
src/lib/admin-auth.ts          /admin access (Supabase Auth + admin_users)
src/lib/forms.ts               zod validation for the quote, checkout, contact and account forms
src/lib/contact.ts             phone normalisation, WhatsApp links and messages
src/components/storefront/     product modal, quote form, cart, cards
src/components/admin/          dashboard sections (devis, commandes, produits…)
```

This project started in [Lovable](https://lovable.dev).
