# Namma Hosanagara: Technical & Functional Document

| | |
|---|---|
| Version | 0.3 (pilot build) |
| As of | 2026-11-21 |
| Owner | Nikil (nikil.gh@himalayawellness.com) |
| Status | Pilot. Works locally and on a single server. Not ready for public launch until the open decisions in §6 are made. |

**Contents:** 1. Overview · 2. Functional specification · 3. Technical architecture · 4. Data model · 5. Done today · 6. Open decisions · 7. Roadmap & deferred features · 8. Launch checklist

---

## 1. Overview

Namma Hosanagara is a Kannada-first mobile web app (PWA) that connects villagers in Shivamogga district with verified local service providers: arecanut climbers, plumbers, borewell, electricians, transport and more. Users go taluk → service category → contact list, then call or WhatsApp a provider in one tap.

### 1.1 Business model

| Party | Now (launch phase) | Later |
|---|---|---|
| Villagers (users) | Free, always | Free, always |
| Service providers | Free onboarding, to build supply | Platform takes a commission %, set per service category, with per-provider overrides (§6, D5) |
| Admin / operator | Verifies providers by phone, onboards them on the spot | Manages commission rules and field agents per taluk |

### 1.2 Rollout geography

- **Target:** all 7 taluks of Shivamogga district.
- **Live now:** Hosanagara taluk (including Ripponpet hobli), then Sagar.
- **Coming soon:** Thirthahalli, Shivamogga, Bhadravathi, Shikaripura and Soraba. They show as greyed cards, and their providers can already register.
- **To launch a taluk:** set `is_launched: true` in `src/lib/catalog.ts`.

### 1.3 Deferred

APMC market rates and a grain marketplace come later, once the directory has earned trust (§7). Users don't see them today.

### 1.4 Language

Kannada is the default. Users can switch the whole UI to English (§2.6).

---

## 2. Functional specification

There are three roles, each with its own login and session. Anyone can browse without logging in, but seeing provider phone numbers needs a one-time user login with name and phone.

### 2.1 Roles

| Role | How they log in | Session | What they can do |
|---|---|---|---|
| User (villager) | `/login` → "ಗ್ರಾಹಕರು": name + 10-digit mobile, no OTP | 180 days | Browse taluks, categories and providers. After login: see numbers, call / WhatsApp, save contacts, see recent calls, rate after a call, report a wrong number |
| Service provider | `/login` → "ಸೇವಾದಾರರು": mobile + 6-digit OTP | 30 days | Register free (lands as pending), see verification status, set "busy today", see lead and recommendation counts, share a WhatsApp visiting card |
| Admin | `/admin` (not linked publicly): PIN | 12 hours | Approve, reject, unpublish or delete providers; onboard providers in about 30 seconds; handle wrong-number reports; see user and lead counts |

### 2.2 User journey: taluk → category → contacts

Every step has its own URL. The phone's back button works, and a link like "Plumbers in Hosanagara" can be shared on WhatsApp.

```mermaid
flowchart LR
  H["Home /<br/>taluk cards"] --> T["Taluk /hosanagara<br/>category cards"]
  T --> C["Category /hosanagara/electrician<br/>provider cards"]
  H -. search .-> S["/search?q="]
  T -. search .-> S
  C -->|"not logged in"| L["/login/user<br/>name + phone"]
  L -->|"returns to same page"| C
  C -->|"Call / WhatsApp"| P(("Provider"))
  P -. "next visit" .-> R["Rate prompt<br/>👍 / 👎 / skip"]
```

| Screen | URL | What's on it |
|---|---|---|
| Home | `/` | Search (text and Kannada voice); "your taluk" shortcut to the last taluk visited; "My contacts" shortcut; one card per launched taluk with provider count, available-today count and hoblis; greyed "coming soon" cards for other taluks with a register prompt |
| Taluk | `/hosanagara` | Emergency strip (snake rescue, ambulance); categories in 4 sections (agriculture, home & repair, transport, daily needs), each with a provider count; empty categories greyed as "none yet" |
| Category | `/hosanagara/electrician` | Village filter chips; provider cards, available ones first and then most contacted; busy providers marked "ಇಂದು ಬ್ಯುಸಿ"; empty state with a WhatsApp invite for providers |
| Search | `/search?q=&taluk=` | Matches name, village, address, category and synonyms ("motor" finds borewell); every word must match; limited to one taluk when searched from a taluk page |
| Login chooser | `/login` | Two cards: user, or provider (login / free registration) |
| User login | `/login/user?next=` | Name + mobile; returns to `next` (same-site paths only) |
| My page | `/me` | Profile, saved contacts, recent calls with "2 hours ago"-style times, logout |

### 2.3 Provider card

- **Always shown:** Kannada and English name, village, "verified" badge, "busy today" badge, recommendation count, years of experience, address landmark.
- **Logged-in user:** Call and WhatsApp buttons, a ☆ to save, and "wrong number?" with three reasons (wrong number, not reachable, other).
- **Anonymous visitor:** phone numbers never reach the browser. The card shows "log in to see number (free)".

### 2.4 Trust features

1. **Verification.** A self-registered provider stays hidden until an admin calls them and approves.
2. **Rate after call.** If a user contacted a provider between 5 minutes and 7 days ago, their next visit asks "how was the service?" (👍 / 👎 / skip). Each user gets one vote per provider; changing the vote adjusts the counts.
3. **Wrong-number reports.** They go to the admin "ದೂರುಗಳು" tab, grouped per provider, with Call, Unpublish and Resolved actions.
4. **Consent.** Registration needs a ticked consent to publish name, village and number, as India's DPDP Act 2023 expects. Admins confirm consent verbally when onboarding someone themselves.
5. **Lead tracking.** Call and WhatsApp taps are counted, at most 3 per user (or IP) per provider per hour. They feed the provider's dashboard, the user's recent calls and the rating prompt.

### 2.5 Provider flows

1. **Register** at `/provider/register`: category, Kannada and English name, mobile, WhatsApp (defaults to the mobile), taluk and village (any of the 7 taluks), experience, address landmark, consent. A mobile number that's already registered is rejected.
2. **Verify:** an admin calls, then approves. The provider appears publicly only if their taluk is launched.
3. **Log in** with OTP. The dashboard shows status (pending, verified or rejected), the "busy today" toggle, lead and recommendation counts, and the WhatsApp visiting card.
4. **Profile changes** go through the admin helpdesk on WhatsApp (needs D3).

### 2.6 Language (Kannada / English)

- **Scope:** Kannada is the default on every user and provider screen. An "EN | ಕನ್ನಡ" switch in the header and on the login pages changes the whole UI.
- **What changes:** labels, provider, category and village names, error messages, and the voice-search language (`kn-IN` or `en-IN`).
- **Remembering:** the choice is saved on the device for a year.
- **Search:** matches both scripts whichever language is chosen.
- **Admin portal:** stays in its current mixed Kannada/English (D14).

### 2.7 Admin portal

| Tab | Purpose |
|---|---|
| 🔔 New approvals | Pending providers with Call / Approve / Reject |
| ⚠️ Complaints | Wrong-number reports per provider: Call to check, Unpublish, Resolved |
| ➕ Add | 30-second onboarding: category, names, mobile, village (grouped by taluk), "verified, publish now" |
| 📋 List | All providers with status, leads, 👍/👎 and availability; approve, unpublish, busy / available, delete |
| 📊 APMC (beta) | Only when `NEXT_PUBLIC_FEATURE_APMC=true`; a browser-only prototype |

The stats row shows verified providers, pending providers, registered users and total contacts.

---

## 3. Technical architecture

A single Next.js 16 app serves pages and JSON APIs from one Node server. Data lives in a server-side store: a JSON file today, Supabase (PostgreSQL) before a public launch.

```mermaid
flowchart TB
  subgraph Phone["Phone browser (PWA)"]
    UI["Pages (server-rendered)<br/>+ client components"]
    SW["Service worker<br/>(public pages offline)"]
  end
  subgraph Server["Next.js 16 server (Node)"]
    PX["proxy.ts<br/>page redirects"]
    PG["Pages: / · [taluk] · [taluk]/[category]<br/>search · me · login · provider · admin"]
    API["API routes /api/*<br/>each re-checks its session"]
    LIB["lib/server: db · session · auth<br/>otp · rateLimit · listing"]
  end
  DB[("Store<br/>now: .data/db.json<br/>target: Supabase Postgres + RLS")]
  SMS["SMS / WhatsApp OTP gateway<br/>(not connected yet: D2)"]
  UI --> PX --> PG
  UI --> API
  PG --> LIB
  API --> LIB
  LIB --> DB
  LIB -.-> SMS
```

### 3.1 Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript 5 (strict) |
| Styling | Tailwind CSS 3, lucide-react icons |
| Data (now) | JSON file `.data/db.json`, written through an atomic queue; dev seeds sample providers on first run |
| Data (target) | Supabase PostgreSQL with row-level security (`supabase/schema.sql`) |
| Auth | HMAC-SHA256 signed, HttpOnly session cookies, one per role (`namma_user_session`, `namma_provider_session`, `namma_admin_session`) |
| PWA | Web manifest, PNG icons (180, 192, 512), service worker in production builds |
| Quality | ESLint 9 flat config (Next core-web-vitals + TypeScript), `tsc --noEmit`; `npm audit` reports 0 vulnerabilities |
| Runtime | Node 20.9+ |

### 3.2 Code layout

| Path | Holds |
|---|---|
| `src/app/` | Pages and API routes (`src/app/api/`) |
| `src/proxy.ts` | Page redirects for `/admin/*` and `/provider/dashboard`; Next 16's renamed middleware |
| `src/lib/catalog.ts` | 7 taluks (with `is_launched`), 24 sample villages, 16 categories in 4 sections, search keywords |
| `src/lib/server/` | `db.ts` (store), `session.ts`, `auth.ts`, `otp.ts`, `rateLimit.ts`, `listing.ts`, dev-only `seed.ts` |
| `src/lib/i18n/` | `messages.ts` (about 230 keys, each `{kn, en}` side by side), `index.ts` (`t()`, `pick()` for `name_kn`/`name_en`), `server.ts` (`getLang()`, `getT()`) |
| `src/lib/` | `validation.ts`, `phone.ts`, `search.ts`, `config.ts`, `types.ts` |
| `src/components/` | Header, Footer, Breadcrumb, SearchBox, ProviderCard, RatePrompt, CategoryIcon, RememberTaluk, ServiceWorkerRegister, LanguageProvider (`useT()`), LanguageToggle |
| `src/features/apmc/` | Deferred APMC module, off by default (`README.md` describes the plan) |
| `supabase/` | `schema.sql` (target schema), `future/apmc.sql` (deferred tables) |
| `public/` | Manifest, icons, `sw.js` |

### 3.3 API

| Endpoint | Method | Who | Purpose and limits |
|---|---|---|---|
| `/api/user/login`, `/api/user/logout` | POST | Public | Name + phone login; 10 per hour per IP |
| `/api/user/saved` | POST | User | Save or unsave a provider |
| `/api/user/rate` | POST | User | 👍 / 👎 / skip |
| `/api/user/report` | POST | User | Wrong-number report; 10 per hour |
| `/api/providers/register` | POST | Public | Self-registration, lands as pending; 5 per hour per IP |
| `/api/providers/:id/contact` | POST | Public | Call / WhatsApp beacon; at most 3 counted per user or IP per provider per hour |
| `/api/provider/otp/request`, `/api/provider/otp/verify` | POST | Public | 6-digit OTP, 5-minute expiry, 5 attempts, 3 requests per phone per 15 minutes |
| `/api/provider/me` | GET, PATCH | Provider | Own profile; can only change availability |
| `/api/provider/logout` | POST | Provider | End session |
| `/api/admin/login`, `/api/admin/logout` | POST | Public | PIN; 5 tries per IP and 30 overall per 15 minutes |
| `/api/admin/providers`, `/api/admin/providers/:id` | GET, POST, PATCH, DELETE | Admin | List, onboard, approve / reject / unpublish, availability, delete |
| `/api/admin/reports` | GET, POST | Admin | Open reports + user count; resolve a provider's reports |

### 3.4 Security controls

- **Session checks:** every API route checks its own session; the proxy only redirects pages. A user cookie cannot call provider or admin APIs (tested: 401).
- **Admin PIN:** read from `ADMIN_SECRET_PIN` and compared in constant time. Production refuses PINs under 8 characters and the two PINs that were published earlier.
- **OTP:** stored hashed, single use, and never sent to unregistered numbers (saves SMS cost).
- **Phone privacy:** provider numbers are left out of pages for anonymous visitors.
- **Response headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, and a permissions policy that allows only the microphone (for voice search).
- **Rate limits:** kept in memory, so they assume a single server. `x-forwarded-for` can be spoofed, so admin login also has a global cap.
- **Known limitation:** user phone numbers are not verified (no OTP, by decision). Anyone willing to type a fake number can see provider numbers; anonymous scraping is still blocked.

### 3.5 Offline and performance

- **Server rendering:** pages render on the server, so the first view is fast on weak signal.
- **Offline cache:** in production a service worker keeps the last good copy of public pages (network first) and caches build assets.
- **Never cached:** login, My page, provider and admin pages, and every API.
- **Caveat:** on a shared phone, public pages viewed while logged in can stay in the offline cache after logout.

### 3.6 Internationalisation

- **Language cookie:** `nh_lang` (`kn` by default, or `en`) is read on the server, so pages render straight in the chosen language with no flash.
- **Strings:** all UI strings live in one dictionary with both languages side by side.
- **Data names:** come from the existing `name_kn` / `name_en` fields.
- **API errors:** follow the same cookie.
- **Toggle:** "EN | ಕನ್ನಡ" sets the cookie (1 year, not HttpOnly) and calls `router.refresh()`, so the page updates in place. It appears in the Header, on `/login`, `/login/user`, `/provider/login`, `/provider/register` and in the provider dashboard header.
- **Shown in both scripts on purpose:** taluk cards show the other-language name underneath; provider cards show both names. Addresses exist only in Kannada (`short_address_kn`).
- **Trade-off:** reading the cookie in the root layout makes every page render per request, which is fine for this app.

### 3.7 Configuration (`.env.local`; template in `.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `SESSION_SECRET` | Yes | Signs session cookies; 32+ random characters (`openssl rand -base64 48`) |
| `ADMIN_SECRET_PIN` | Yes | Admin PIN; 8+ characters, never the pincode |
| `NEXT_PUBLIC_APP_URL` | Yes for launch | Link used in WhatsApp shares |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | Optional | Admin helpdesk number shown to providers; hidden if empty |
| `NEXT_PUBLIC_FEATURE_APMC` | No | `false`; turns on the deferred APMC module |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | At migration | Supabase (not wired yet) |

### 3.8 Run

```bash
npm install
cp .env.example .env.local      # fill SESSION_SECRET and ADMIN_SECRET_PIN
npm run dev                     # http://localhost:3000 ; phone: http://<Mac IP>:3000
npm run lint && npx tsc --noEmit && npm run build
```

In development the provider OTP is shown on screen and printed in the terminal; no SMS is sent and there is no cost.

---

## 4. Data model

### 4.1 Entities (current file store)

| Entity | Key fields | Notes |
|---|---|---|
| Taluk | `id`, `name_kn`, `name_en`, `is_launched` | In code (`catalog.ts`); 7 taluks |
| Location (village) | `id`, taluk, hobli, gram panchayat, village (kn/en), pincode | In code; 24 sample villages (D15) |
| Category | `id`, `slug`, `name_kn`, `name_en`, `section_id`, `icon_name`, `is_urgent` | In code; 16 categories, 4 sections; search keywords per slug |
| Provider | `id`, names, `primary_phone` (unique), `whatsapp_number`, `category_id`, `base_location_id`, `status` (pending / verified / rejected), `is_available_today`, `total_calls_count`, `thumbs_up_count`, `thumbs_down_count`, `experience_years`, `short_address_kn`, `consent_at`, `verified_at`, `created_at` | Location names are derived from `base_location_id`, not stored |
| User | `id`, `name`, `phone` (unique), `saved_provider_ids[]`, `created_at`, `last_seen_at` | Name + phone, unverified |
| Contact event | `provider_id`, `user_id?`, `channel` (call / whatsapp), `at` | Last 20,000 kept |
| Rating | `user_id`, `provider_id`, `vote` (up / down / skip), `at` | One per user per provider |
| Report | `id`, `provider_id`, `user_id`, `reason`, `resolved`, `at` | One open report per user per provider |

### 4.2 Target Supabase schema (`supabase/schema.sql`)

| Table | Public (anon) access | Notes |
|---|---|---|
| `taluks` | Read all | Seeded with the 7 taluks |
| `locations` | Read active | Latitude/longitude columns ready for "nearest provider" |
| `categories` | Read active | `keywords TEXT[]` for search |
| `service_providers` | Read only `verified` providers in launched taluks | Phone format checks, unique phone, `consent_at`, `verified_at` |
| `contact_events` | None | Lead history; basis for commission |
| `commission_rules` | None | % per category, optional per-provider override, `effective_from` |
| `admin_users` | None | Roles `admin` / `field_agent`, optional taluk scope |
| `apmc_rates`, `grain_requests` | Defined in `supabase/future/apmc.sql` | Deferred |

Row-level security is on for every table. All writes go through server routes using the service-role key after the route has checked the session.

**Gap to close at migration:** the schema doesn't yet have `app_users`, `ratings`, `provider_reports` or saved contacts. They need adding when the file store is replaced (part of D1).

---

## 5. Done today

Everything below was built and checked on 2026-11-21: type check, lint and production build pass, `npm audit` reports 0 vulnerabilities, end-to-end API tests were run against the dev server, and screens were checked in mobile-width screenshots.

| Area | Delivered |
|---|---|
| Platform | Upgraded Next.js 14.2.15 → 16.4.6 and React 18 → 19, which clears the critical advisories (one allowed bypassing the admin check); ESLint 9 added |
| Persistence | Server-side store with atomic writes; every write survives a refresh and is shared across users |
| Admin security | Server-side PIN check, signed HttpOnly cookie, rate limits; hardcoded and published PINs removed; forged-cookie bypass closed |
| Provider login | Real 6-digit OTP (shown on screen in dev); dashboard shows the logged-in provider's real data |
| User login | Name + phone; separate login chooser with user and provider doors |
| UI flow | Home taluk cards → taluk category cards → contact list; coming-soon taluks; greyed empty categories; emergency strip; village chips; breadcrumbs; last-taluk shortcut |
| User features | Phone numbers hidden until login; saved contacts; recent calls; rate after call; wrong-number reports |
| Admin | Approval queue, complaints tab, 30-second onboarding, provider management (approve, unpublish, availability, delete), user count |
| Search | Category names and synonyms in both scripts, multi-word, can be limited to a taluk; Kannada voice search |
| Bugs fixed | WhatsApp number saved as one digit; registration fields thrown away; hidden category filter; busy providers shown as available; rates labelled "today" when they weren't |
| Compliance | Consent checkbox at registration; consent timestamp stored |
| PWA | PNG icons, offline cache, pinch-zoom re-enabled, duplicate meta tags removed |
| APMC | Removed from the user view; isolated in `src/features/apmc/` behind a flag, with a written plan and draft tables |
| Schema | Rewritten to match the app: RLS on every table, private commission table, contact events, admin roles |
| Language | Kannada default with an English switch (see §2.6) |

---

## 6. Open decisions

None of these blocks local testing. D1 to D4 block a public launch.

| # | Decision | Options | Recommendation | Cost / impact | Blocks launch? |
|---|---|---|---|---|---|
| D1 | Backend and hosting | (a) Supabase + Vercel; (b) single VPS keeping the file store; (c) other | (a). The file store can't run on serverless hosts. Also add the missing user, rating and report tables | Supabase and Vercel free tiers are likely enough for the pilot; confirm limits | **Yes** |
| D2 | Provider OTP delivery | (a) WhatsApp OTP (Meta); (b) SMS via MSG91 or similar; (c) both, SMS as fallback | (a) at launch, add SMS later | WhatsApp about ₹0.115 + GST per delivered OTP, no DLT. SMS about ₹0.13–0.25 + GST per OTP plus about ₹5,900 one-time DLT registration. About 2,000 OTPs a month ≈ ₹280–600 | **Yes** |
| D3 | Admin helpdesk WhatsApp number | Choose a number | A dedicated business number | None | Yes (providers need a way to edit profiles) |
| D4 | Admin access | (a) a strong shared PIN; (b) per-admin phone login with roles (`admin_users`) | (a) for the pilot; (b) before adding field agents. **The PIN in `.env.local` is still a published one and must be changed now** | None | **Yes** (change the PIN) |
| D5 | Commission model | When to start; % per category; lead-based vs job-based; how to collect (UPI or a payment gateway); invoicing and GST | Keep free until there's provider supply in 2 taluks. Then lead-based with a monthly statement from `contact_events` | Payment gateway fees about 2% (confirm) | No |
| D6 | Daily availability | (a) manual toggle (current); (b) auto-reset each morning; (c) "busy until <date>" | (c) | Small change | No |
| D7 | Domain and `NEXT_PUBLIC_APP_URL` | Choose a domain | A short, easy-to-say domain | About ₹800–1,500 a year (confirm) | Yes (share links) |
| D8 | Next-taluk launch criteria | e.g. at least N verified providers across M categories | At least 20 verified providers covering the 8 most-needed categories | None | No |
| D9 | User phone verification | Keep no-OTP (current) or add OTP later | Keep no-OTP; revisit if scraping or abuse shows up in the logs | OTP for users would multiply SMS cost | No |
| D10 | Privacy policy, terms, data deletion | Write the pages; retention period for user numbers; "delete my data" flow | Needed before public launch under the DPDP Act | Legal review | Yes |
| D11 | Mobile app | PWA only, or wrap as an Android app (TWA or Capacitor) for the Play Store | PWA for the pilot; Play Store later for reach | Play Console $25 one-time | No |
| D12 | APMC launch timing and data source | Trader/APMC self-posts, Agmarknet/data.gov.in feed, or both | After trust is established; start with verified trader posts | Trader role + approval flow | No |
| D13 | Grain requests | Who can post, moderation, expiry | Logged-in users only, auto-expire after 15 days, admin moderation | — | No |
| D14 | Admin portal language | Keep mixed, or full Kannada/English switch | Keep mixed until field agents join | Small change | No |
| D15 | Village master data | Complete list of gram panchayats and villages for Hosanagara and Sagar (currently 24 samples across 7 taluks) | Load the official GP/village list before launch | Data entry | Yes |
| D16 | Real provider onboarding | Field drive plan; replace dev seed data (fake numbers) | Admin "Add" tab on-site in Hosanagara first | Field time | Yes |
| D17 | Provider photos | Add photo upload (storage needed) | Later; boosts trust | Storage cost | No |
| D18 | Analytics | Track searches with no results and drop-offs | Add with D1; it shows which services to recruit | — | No |

---

## 7. Roadmap & deferred features

### 7.1 Phases

| Phase | Scope | Exit criteria |
|---|---|---|
| 0. Pilot (now) | Local and single-server build; admin onboards real Hosanagara providers | Decisions D1–D4, D7, D10, D15, D16 made |
| 1. Public launch: Hosanagara + Ripponpet | Supabase + hosting, OTP gateway, domain, privacy pages, real providers | Verified providers in the core categories; first user ratings coming in |
| 2. Sagar | Launch Sagar, field agents with taluk scope, "busy until" | D8 met for Sagar |
| 3. Monetisation | Commission rules live, monthly provider statements, payments | D5 decided; providers see value in leads |
| 4. District | Remaining 5 taluks | D8 met per taluk |
| 5. APMC & grain marketplace | `src/features/apmc/` built out (see below) | Trust established; D12, D13 decided |

### 7.2 APMC and grain marketplace (deferred, isolated)

All the code lives in `src/features/apmc/` and stays hidden unless `NEXT_PUBLIC_FEATURE_APMC=true`.

- **Planned:**
  1. Verified APMC yards and traders post daily prices (market, commodity, variety, min/modal/max, date).
  2. Farmers post sell/buy requests for grain (commodity, quantity, village, expected price), and traders respond.
- **Exists today:**
  - Rate types and validation (min ≤ modal ≤ max).
  - Sample data.
  - A ticker that always shows the real rate date and never claims old prices are today's.
  - A browser-only admin editor.
  - Draft tables in `supabase/future/apmc.sql`.
- **Needed before launch:** server persistence, a trader role with approval, and a decision on where the data comes from (D12).

### 7.3 Feature backlog (not yet decided)

- **Post a job:** "need 4 climbers in Gubbiga on Dec 5", broadcast to matching providers. Useful in the arecanut harvest season.
- **Availability without the app:** providers toggle availability by missed call or WhatsApp message, since many don't use the app daily.
- **Local information:** weather and dry-day forecast for Bordeaux spraying; MESCOM power-cut schedule; an emergency numbers strip that works offline (108, forest department for elephant or leopard sightings).
- **WhatsApp bot:** "plumber gubbiga" returns 3 contacts.
- **Kannada text-to-speech** for low-literacy users.
- **Nearest provider** using village coordinates (columns already in the schema).
- **Admin tools:** bulk CSV import and an audit log.

---

## 8. Launch checklist

- [ ] Change `ADMIN_SECRET_PIN` (D4)
- [ ] Choose a backend and hosting; migrate the store; add the user, rating and report tables (D1)
- [ ] Connect the OTP gateway (D2)
- [ ] Set `NEXT_PUBLIC_APP_URL` (D7) and `NEXT_PUBLIC_SUPPORT_WHATSAPP` (D3)
- [ ] Publish privacy policy and terms; add data deletion (D10)
- [ ] Load the full village list for Hosanagara and Sagar (D15)
- [ ] Onboard real providers; make sure the dev seed data never ships (D16)
- [ ] Test the production build on a real phone: install to home screen, use offline, switch language
- [ ] Confirm rate limits work behind the chosen host's proxy
