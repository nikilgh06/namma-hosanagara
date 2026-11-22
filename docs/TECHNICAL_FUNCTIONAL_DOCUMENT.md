# Namma Hosanagara: Technical & Functional Document

| | |
|---|---|
| Version | 0.5 (pilot build) |
| As of | 2026-11-21 |
| Owner | Nikil (nikil.gh@himalayawellness.com) |
| Status | Pilot. Works locally and on a single server. Not ready for public launch until the open decisions in §6 are made. |

**Contents:** 1. Overview · 2. Functional specification · 3. Technical architecture · 4. Data model · 5. Done today · 6. Open decisions · 7. Roadmap & deferred features · 8. Launch checklist · 9. Operations: admin data handling, performance and reliability · 10. How the data connects (link matrix)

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
| Service provider | `/provider/login`: mobile first, then a PIN or OTP depending on `NEXT_PUBLIC_PROVIDER_LOGIN_MODE` (§3.7). New numbers continue to registration | 30 days | Log in, then register (lands as pending), follow the application status, set availability, see leads, edit profile and location, change PIN, share a visiting card |
| Admin | `/admin` (not linked publicly): PIN | 12 hours | Approve or reject (with a reason), archive / restore, erase personal data on request, reset provider PINs, onboard on site with GPS, handle complaints, view full details and analytics. **No hard delete** |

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
| Home | `/` | Search (text and Kannada voice); **📍 Near me** (phone GPS → nearest live taluk, or "coming soon / outside district"); "your taluk" shortcut to the last taluk visited; "My contacts" shortcut; one card per launched taluk with provider count, available-today count and hoblis; greyed "coming soon" cards for other taluks with a register prompt |
| Taluk | `/hosanagara` | Emergency strip (snake rescue, ambulance); categories in 4 sections (agriculture, home & repair, transport, daily needs), each with a provider count; empty categories greyed as "none yet" |
| Category | `/hosanagara/electrician` | Village filter chips; "📍 Show nearest first" (sorts by distance and shows "📍 2.4 km"); provider cards, available ones first, then nearest (or most contacted); busy providers marked "ಇಂದು ಬ್ಯುಸಿ"; empty state with a WhatsApp invite for providers |
| Search | `/search?q=&taluk=&near=` | Spelling-tolerant (§2.7): name, village, address, description, services and synonyms; every word must match exactly, by prefix or with a small typo; best matches first; limited to one taluk when searched from a taluk page; keeps the distance sort |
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

1. **Log in first** at `/provider/login` with the mobile number. A registered number goes to the dashboard (after its PIN or OTP). A new number gets a short "applicant" login (2 hours) that unlocks `/provider/register` for **that number only**. The form's phone field is filled in and locked; the server takes the number from the login, never from the form. This keeps unwanted requests out of the admin queue.
2. **Register** (fields in §2.5.1). Afterwards the applicant login becomes a provider login and the dashboard opens.
3. **Follow the status** on the dashboard: Submitted → Under review → Approved / Rejected. A rejection shows the admin's reason; the provider fixes the profile and taps "Send for review again" (once a day).
4. **Go live:** an approved provider appears publicly once their taluk is launched.
5. **Identity changes** (name, phone, main service, village) go through the admin helpdesk on WhatsApp (needs D3). Everything else the provider edits themselves.

**Login modes** (`NEXT_PUBLIC_PROVIDER_LOGIN_MODE`):

| Mode | When | How it works |
|---|---|---|
| `phone` | Local testing only (set in `.env.local` now) | Phone number only, no check. **A production build refuses it** and falls back to `pin` |
| `pin` | Live, until an SMS gateway is bought | New providers choose a 4-digit PIN at registration (no 1234 / 1111-style PINs). Five wrong tries lock that phone for 15 minutes (10 a day). The admin can reset a forgotten PIN after a call, which also lifts the lockout |
| `otp` | Once SMS/WhatsApp OTP is bought (D2) | 6-digit code to the phone; new numbers get one too, as step 1 of registering |

#### 2.5.1 What a provider enters

| Field | Required | Limits | Who can change it later | Why customers need it |
|---|---|---|---|---|
| Main service (category) | Yes | One of 16 | Admin | Decides where they're listed |
| Name in Kannada | Yes | 2–150 characters | Admin | Shown on the card |
| Name in English | No (defaults to the Kannada name) | ≤ 150 | Admin | Shown in English mode |
| Mobile for calls | Yes — taken from the login, can't be typed | Valid Indian mobile, unique | Admin | Call button |
| Login PIN | Yes in `pin` mode | 4 digits, not trivially guessable; stored only as a salted scrypt hash | Provider (dashboard) or admin reset | Logging in without SMS |
| WhatsApp number | No (defaults to the mobile) | Valid Indian mobile | Admin | WhatsApp button |
| Taluk and village | Yes | Any of the 7 taluks | Admin | Base location |
| Experience | No | 0–60 years | Admin | Trust |
| Address landmark | No | ≤ 255 | Admin | Helps people find a shop |
| About your service | No | ≤ 300 | Provider | What exactly they do; also searchable |
| Extra services | No | Up to 2 more categories | Provider | Listed under those services too |
| Service area | No | Whole taluk, or up to 15 villages in the same taluk | Provider | Appears under those villages' filter chips |
| Approximate charges | No | ≤ 80 characters, free text | Provider | Sets expectations before a call |
| Shop / work location (GPS) | No; "📍 Use my current location" button | Phone GPS, inside Karnataka, accuracy ≤ 2 km | Provider (dashboard) or admin on site | "Nearest first" sorting and the distance shown on cards |
| Show directions on map | No; only with a location | Opt-in checkbox ("customers can come to my shop") | Provider | Adds a Google Maps directions link; otherwise customers see only the distance |
| Team size | No; asked only for crew services (arecanut climbers, spraying, mason, harvester/JCB) | 1–100 | Provider | Climber and spray gangs are hired by team |
| Consent to publish | Yes | Checkbox; time stored | — | DPDP Act 2023 |

#### 2.5.2 Provider dashboard

- **Application status:** a three-step tracker (Submitted → Under review → Approved / Rejected) with dates; on rejection the admin's reason and a "Send for review again" button.
- **Change PIN** (`pin` mode): current PIN + new PIN.
- **Availability:**
  - *Available*
  - *Busy today* (back automatically tomorrow)
  - *Busy until a date* (up to 60 days ahead; back automatically the day after)

  Dates use India time.
- **Leads:** contacts in the last 7 days, total contacts, 👍 and 👎.
- **Lead tracking:** a 14-day bar chart split into calls and WhatsApp, a 30-day total, and the 10 most recent contacts (channel + "2 hours ago"). Customer names and numbers are never shown to providers.
- **Complaints:** a warning when customers have open wrong-number or not-reachable reports about them.
- **My services:** main and extra services, each with a link to the public listing (once verified and the taluk is live), plus their service area.
- **Profile:** a completeness bar (description, service area, charges, experience, landmark) and an editor for the provider-editable fields above. Each save is recorded in the audit log.
- **WhatsApp visiting card** and **helpdesk** link.

### 2.6 Language (Kannada / English)

- **Scope:** Kannada is the default on every user and provider screen. An "EN | ಕನ್ನಡ" switch in the header and on the login pages changes the whole UI.
- **What changes:** labels, provider, category and village names, error messages, and the voice-search language (`kn-IN` or `en-IN`).
- **Remembering:** the choice is saved on the device for a year.
- **Search:** matches both scripts whichever language is chosen.
- **Admin portal:** stays in its current mixed Kannada/English (D14).

### 2.7 Search and "Near me"

- **Spelling-tolerant search:** each word is compared after folding common variants.
  - *Kannada:* long and short vowels, aspirated and plain consonants (ಕ/ಖ, ದ/ಧ…), ಶ/ಷ/ಸ, ಳ/ಲ, ಣ/ನ, anusvara vs written nasal, virama.
  - *English:* doubled letters, ph/f, sh/s, w/v, trailing vowels.
  - *Matching:* exact word scores 3, start of a word 2, within 1–2 typos 1. Every word must match; results are ranked by score, then availability and distance.
  - *Tested:* "borwel", "plumbar", "electrision", "gubiga", ಬೊರ್ವೆಲ್, ಎಲೆಕ್ಟ್ರಿಸಿಯನ್ and ಪ್ಲಂಬರ all find the right providers.
- **Near me (home page):** uses the phone's free GPS (browser Geolocation) to pick the nearest live taluk from approximate taluk-town coordinates. It carries a position rounded to about 1 km in the URL (`?near=`), so listings and search sort by distance.
  - *Privacy:* the position is never stored or logged by the app.
  - *Elsewhere in the district:* a not-yet-launched taluk shows "coming soon" with the nearest live taluk; further than 60 km from every taluk town shows "outside the district".
  - *HTTPS:* phones only allow location on HTTPS (and localhost).
- **Distances:** computed on the server from providers' GPS. Exact coordinates never leave the server unless the provider opted into map directions. Providers without a location are listed after those with one.

### 2.8 Admin portal

| Tab | Purpose |
|---|---|
| 🔔 New approvals | Pending providers with submitted time, GPS flag, Call / Approve / Reject (asks for a reason the provider will see) / Full details |
| 📈 Analytics | Verified / pending / users / 30-day contacts / ratings / complaints / average review time; contacts per day (call vs WhatsApp); sign-ups per day; services by contacts; **services with no provider** (recruit list); top villages; top searches; **searches with no result** |
| ⚠️ Complaints | Wrong-number reports per provider: Call to check, Unpublish, Resolved |
| ➕ Add | 30-second onboarding: category, names, mobile, village (grouped by taluk), "verified, publish now" |
| 📋 List | Active / Archived switch. Active: status, leads, 👍/👎, availability, GPS flag; approve, unpublish, busy / available, **reset PIN**, **archive**, details. Archived: **restore**, or **erase personal data** (only on the person's request: typed ERASE + reason) |
| 👥 Users | Registered villagers: name, **masked** phone (98••••••99), contacts, saved, ratings, reports, joined / last seen; tap a name for full activity (contacts, saved, ratings, complaints; phone never shown); **erase** on the person's request |
| 🧾 Audit | Last 200 actions (who, what, when, IP, **old → new values**): logins and failed logins, approvals and rejections, archive / restore / erase, PIN resets and changes, profile and availability edits, resubmissions, report resolutions, exports; **CSV export** of the provider list |

**Provider and user details** (a tap on "Details" or a name) show everything in one place:
- **Provider:** status and dates, rejection reason, consent, phone/WhatsApp, landmark, GPS (map link for the admin), services and area, charges, team, leads (7 / 30 days / all time), ratings, saved-by count, every complaint, and the change history from the audit log.
- **User:** joined / last seen, saved providers, recent contacts, ratings given, complaints filed.

**Nothing is ever hard-deleted.** Archive hides a provider everywhere public and blocks their login but keeps leads, ratings, complaints and history. Erasure is the only irreversible action, reserved for DPDP requests; it wipes names, phone, text, GPS and PIN and keeps anonymous counts.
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
| `/api/user/login`, `/api/user/logout` | POST | Public | Name + phone login; 60 per hour per IP (shared mobile IPs) |
| `/api/user/saved` | POST | User | Save or unsave a provider |
| `/api/user/rate` | POST | User | 👍 / 👎 / skip |
| `/api/user/report` | POST | User | Wrong-number report; 10 per hour |
| `/api/providers/register` | POST | Applicant | Self-registration with the phone from the applicant login, lands as pending, logs the provider in; per IP: 30 attempts and 10 successful sign-ups per hour (rejected attempts don't use the sign-up allowance) |
| `/api/providers/:id/contact` | POST | Public | Call / WhatsApp beacon; at most 3 counted per user or IP per provider per hour |
| `/api/provider/start` | POST | Public | Step 1 for every provider: phone → `dashboard`, `register` (applicant login), `pin` or `otp`; 30 per IP per 15 minutes |
| `/api/provider/applicant` | GET | Applicant | The logged-in phone, shown locked on the registration form |
| `/api/provider/pin-login` | POST | Public | `pin` mode; 5 failures per phone per 15 minutes, 10 per day, 30 per IP; failures audited |
| `/api/provider/pin` | POST | Provider | Change PIN (needs the current one) |
| `/api/provider/resubmit` | POST | Provider | Rejected → pending again; once a day |
| `/api/provider/otp/request`, `/api/provider/otp/verify` | POST | Public | `otp` mode only (404 otherwise); 6-digit OTP, 5-minute expiry, 5 attempts; 3 requests per phone and 30 per IP per 15 minutes; a new number becomes an applicant |
| `/api/provider/me` | GET, PATCH | Provider | Own profile + 7-day stats; change availability (`is_available_today`, `busy_until`) and provider-editable profile fields (only the fields sent change) |
| `/api/provider/logout` | POST | Provider | End session |
| `/api/admin/login`, `/api/admin/logout` | POST | Public | PIN; 5 tries per IP and 30 overall per 15 minutes |
| `/api/admin/providers` | GET, POST | Admin | List; on-site onboarding (optional PIN and GPS) |
| `/api/admin/providers/:id` | GET, PATCH | Admin | Full details (stats, complaints, history); approve / reject with `review_note` / unpublish, availability, `archived: true/false`. **No DELETE (405)** |
| `/api/admin/providers/:id/reset-pin` | POST | Admin | New random PIN shown once; lifts any lockout |
| `/api/admin/providers/:id/erase` | POST | Admin | DPDP erasure of an archived provider; needs `confirm: "ERASE"` and a reason |
| `/api/admin/reports` | GET, POST | Admin | Open reports + user count; resolve a provider's reports |
| `/api/admin/users` | GET | Admin | User list with masked phones |
| `/api/admin/users/:id` | GET | Admin | One user's activity (no phone) |
| `/api/admin/users/:id/erase` | POST | Admin | DPDP erasure; needs `confirm: "ERASE"` and a reason; ends their session |
| `/api/admin/analytics` | GET | Admin | Totals, 30-day series, services, villages, top and missed searches |
| `/api/admin/audit` | GET | Admin | Last 200 audit entries |
| `/api/admin/export` | GET | Admin | Provider list as CSV (UTF-8, formula-safe); each export is audited |
| `/api/health` | GET | Public | `{"ok":true}` or 503, for uptime monitoring; reveals nothing else |

### 3.4 Security controls

- **Session checks:** every API route checks its own session; the proxy only redirects pages. A user cookie cannot call provider or admin APIs (tested: 401).
- **Admin PIN:** read from `ADMIN_SECRET_PIN` and compared in constant time. Production refuses PINs under 8 characters and the two PINs that were published earlier.
- **OTP:** stored hashed, single use, and never sent to unregistered numbers (saves SMS cost).
- **Phone privacy:** provider numbers are left out of pages for anonymous visitors.
- **Location privacy:** provider GPS is never sent to browsers (listings get a distance; directions only on opt-in) or exported in CSV; the viewer's position is rounded to about 1 km and never stored.
- **Provider PINs:** salted scrypt hashes, never returned by any API (tested); brute force capped per phone and per IP.
- **Test login can't ship:** the `phone` login mode is ignored by production builds.
- **No hard deletes:** archive / restore and audited, confirmed erasure only.
- **Response headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, and a permissions policy that allows only the microphone (for voice search).
- **Rate limits:** kept in memory, so they assume a single server and reset when it restarts. Per-IP limits are generous because Indian mobile networks put many phones behind one shared IP (CGNAT); per-phone and global limits do the strict work. `x-forwarded-for` can be spoofed, so admin login also has a global cap.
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
| `NEXT_PUBLIC_PROVIDER_LOGIN_MODE` | Yes | `phone` (local testing only; refused by production builds), `pin` (live without SMS), `otp` (after D2) |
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
| Provider (added in v0.5) | `pin_hash`, `location {lat, lng, accuracy_m, captured_at}`, `show_on_map`, `reviewed_at`, `review_note`, `archived_at`, `erased_at`, plus the profile fields of §2.5.1 | Secrets and GPS stay server-side |
| User | `id`, `name`, `phone` (unique), `saved_provider_ids[]`, `created_at`, `last_seen_at`, `erased_at` | Name + phone, unverified |
| Search stat | `q`, `count`, `zero`, `last_at` | Aggregated, no identity; flushed every 30 s; 2,000 terms kept |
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
| Provider profile | Description, extra services, service area, charges, team size; providers edit them from the dashboard; listings, village chips and search use them |
| Availability | "Busy today" and "busy until <date>" that switch back automatically (decision D6 implemented) |
| Admin data tools | Users tab with masked phones and deletion; audit log of every admin and profile change; CSV export |
| Login-first registration | Phone login before registering; phone locked to the login; application status tracker with rejection reason and resubmission |
| Login modes | `phone` (local test), `pin` (live without SMS), `otp` (ready); PIN change and admin PIN reset |
| No hard deletes | Archive / restore; DPDP erasure with typed confirmation and reason; erased users' sessions end |
| Location | Provider GPS capture (registration, dashboard, admin on site), opt-in directions, distance sort and badges, Near me |
| Search | Spelling-tolerant, ranked, both scripts |
| Admin insight | Full provider and user details; Analytics tab; audit entries with old → new values |
| Reliability | In-memory cache of the data file; no file rewrite when nothing changed; daily backups (14 kept); 16 KB request cap; bounded limiter memory; health endpoint (§9) |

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
| D6 | Daily availability | — | **Decided and built:** "busy today" plus "busy until <date>", both switching back automatically | Done | — |
| D7 | Domain and `NEXT_PUBLIC_APP_URL` | Choose a domain | A short, easy-to-say domain | About ₹800–1,500 a year (confirm) | Yes (share links) |
| D8 | Next-taluk launch criteria | e.g. at least N verified providers across M categories | At least 20 verified providers covering the 8 most-needed categories | None | No |
| D9 | User phone verification | Keep no-OTP (current) or add OTP later | Keep no-OTP; revisit if scraping or abuse shows up in the logs | OTP for users would multiply SMS cost | No |
| D10 | Privacy policy, terms, data deletion | Write the pages (must mention optional provider GPS and the rounded viewer position); retention period for user numbers; "delete my data" flow (admin erasure is built) | Needed before public launch under the DPDP Act | Legal review | Yes |
| D11 | Mobile app | PWA only, or wrap as an Android app (TWA or Capacitor) for the Play Store | PWA for the pilot; Play Store later for reach | Play Console $25 one-time | No |
| D12 | APMC launch timing and data source | Trader/APMC self-posts, Agmarknet/data.gov.in feed, or both | After trust is established; start with verified trader posts | Trader role + approval flow | No |
| D13 | Grain requests | Who can post, moderation, expiry | Logged-in users only, auto-expire after 15 days, admin moderation | — | No |
| D14 | Admin portal language | Keep mixed, or full Kannada/English switch | Keep mixed until field agents join | Small change | No |
| D15 | Village master data | Complete list of gram panchayats and villages for Hosanagara and Sagar (currently 24 samples across 7 taluks) | Load the official GP/village list before launch | Data entry | Yes |
| D16 | Real provider onboarding | Field drive plan; replace dev seed data (fake numbers) | Admin "Add" tab on-site in Hosanagara first | Field time | Yes |
| D17 | Provider photos | Add photo upload (storage needed) | Later; boosts trust | Storage cost | No |
| D18 | Analytics | Track searches with no results and drop-offs | Add with D1; it shows which services to recruit | — | No |
| D19 | Server size and process manager | (a) small VPS, 1 vCPU / 1 GB, `next start` under PM2 or systemd with automatic restart; (b) serverless (needs D1 first) | (a) for the pilot, with `--max-old-space-size=256` and Caddy/nginx in front | About ₹400–800/month (confirm) | Yes, if not serverless |
| D20 | Off-site backups | Copy `.data/backups` to cloud storage nightly, or rely on Supabase backups after D1 | Nightly off-site copy until D1 | Small | Yes |
| D21 | Who may see personal data | Single admin PIN (now) vs named admins with roles; who can reveal full user phones; how long user data is kept | Named admins before field agents; keep user data 24 months after last visit, then delete (confirm legally) | — | Before field agents |
| D23 | Village GPS coordinates | Add verified lat/lng per village (schema ready) | Do it with D15, so "Near me" can pick the village too | Data entry | No |
| D24 | Leave test login mode | Switch `.env.local`/server to `pin` or `otp` before any deployment | Production builds already refuse `phone`; still set it explicitly | None | **Yes** |
| D22 | Provider edits needing review | Provider-edited text (description, charges) goes live immediately (now) or waits for admin review | Live immediately, audited; admin can unpublish. Revisit if abuse appears | — | No |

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
- [ ] Set `NEXT_PUBLIC_PROVIDER_LOGIN_MODE` to `pin` (or `otp` once bought) on the server (D24)
- [ ] Serve over HTTPS (needed for phone GPS: Near me and location capture)
- [ ] Choose a backend and hosting; migrate the store; add the user, rating and report tables (D1)
- [ ] Connect the OTP gateway (D2)
- [ ] Set `NEXT_PUBLIC_APP_URL` (D7) and `NEXT_PUBLIC_SUPPORT_WHATSAPP` (D3)
- [ ] Publish privacy policy and terms; add data deletion (D10)
- [ ] Load the full village list for Hosanagara and Sagar (D15)
- [ ] Onboard real providers; make sure the dev seed data never ships (D16)
- [ ] Test the production build on a real phone: install to home screen, use offline, switch language
- [ ] Confirm rate limits work behind the chosen host's proxy
- [ ] Run the production server with a heap cap and auto-restart (D19); point an uptime monitor at `/api/health`
- [ ] Set up off-site backups (D20)
- [ ] Load test on the real server (target: 0 failed requests at 100 concurrent)

---

## 9. Operations: admin data handling, performance and reliability

### 9.1 How the admin handles provider and user data

| Data | Who sees it | Rules |
|---|---|---|
| Provider phone, name, village | Public, but only after a user logs in | Published with consent. Admins can unpublish or archive at any time (restorable). A wrong-number report triggers a re-check |
| Provider GPS | Server only (admin sees a map link) | Customers see a distance; directions only if the provider opted in. Not exported. Wiped on erasure |
| Provider profile edits | Public right away | Audited (`profile.update`). The admin can unpublish if needed (D22) |
| User name and phone | Admin only, **phone masked** | Never shown to providers. Not included in exports. Erased on request (Users tab): name and phone wiped, session ended |
| User activity (contacts, saved, ratings, reports) | Admin sees counts and per-user activity (no phone) | Kept anonymously after erasure, so provider totals (leads, 👍/👎) stay correct |
| Audit log | Admin | Last 5,000 entries kept; shows who, what, when and from which IP |
| Exports | Admin | Providers only. Cells are formula-safe (CSV injection blocked). Every export is audited |
| Backups | Server operator | One snapshot per day in `.data/backups/`, 14 kept. Off-site copy pending (D20) |

**Admin working rules (recommended):**
1. Approve a provider only after a phone call that confirms the service and consent.
2. Act on any wrong-number report within 48 hours: call, then resolve or unpublish.
3. Erase a person's data within 7 days of their request (typed ERASE + reason), and note it in the helpdesk chat.
4. Never share exports outside the team. Delete downloaded CSVs after use.
5. Review the audit log weekly for unexpected logins, archives or erasures. Never archive or erase to settle a dispute — unpublish instead.

### 9.2 Measured performance (2026-11-21, MacBook, production build, 1 Node process)

Category page (`/hosanagara/electrician`), 3,000 requests, 50 at a time:

| Build | Requests/s | Median | 99th percentile | Failed | Memory (RSS) under load |
|---|---|---|---|---|---|
| Before this round | 587–652 | 79 ms | 168 ms | 0 | 530–640 MB (no cap) |
| After, no heap cap | 465–510 | 96–102 ms | — | 0 | about 537 MB |
| After, heap capped at 256 MB | 418–460 | 97–109 ms | 166–171 ms | 0 | **about 373 MB, flat** |

| Other checks | Result |
|---|---|
| Contact beacons (2,000 requests, 50 at a time) | 3,447/s, 0 failed; the file is written only when a lead is actually counted |
| Health endpoint | 3,782/s |
| 100 and 128 at a time | 0 failed |
| 150+ at a time | Connections reset by **macOS** (its connection queue, `somaxconn`, is 128). The server stays healthy. A Linux server with a reverse proxy has much higher limits |
| 200 KB request body | Rejected with 400; server unaffected |
| Page size | About 30 KB HTML, 7.6 KB gzipped |

**Reading the numbers:**
- **Throughput:** about 15% lower than before. That's the cost of bilingual rendering and the richer provider cards; data access itself is no longer the bottleneck.
- **Capacity:** about 450 pages/s on one core is roughly 1.6 million page views an hour, far above what Hosanagara and Sagar will generate.
- **Memory:** the heap cap is the cheap win: it saves about 260 MB with a small speed cost.

### 9.3 What prevents crashes and overload (built)

| Risk | Protection |
|---|---|
| Re-reading and parsing the data file on every request | Parsed copy cached in memory; re-read only when the file's modification time changes |
| Pointless disk writes | A write is skipped when nothing changed (e.g. a rate-limited contact beacon) |
| Two writes at once corrupting the file | All writes go through one queue; each write goes to a temp file and is then renamed (atomic) |
| A half-finished change left in memory after an error | The cache is dropped and re-read from disk |
| Data loss | Daily snapshot, 14 days kept |
| Huge request bodies | 16 KB cap; anything bigger reads as empty and gets a 400 |
| Rate-limiter memory growth (spoofed IPs) | Expired buckets swept every 1,000 calls; hard cap of 50,000 keys; the global admin-login cap is never evicted |
| Brute-forcing the admin PIN | 5 tries per IP plus 30 overall per 15 minutes; every failure is audited |
| Growing logs | Contact events capped at 20,000 and audit entries at 5,000 |
| Not knowing the app is down | `/api/health` for an uptime monitor |

### 9.4 Improvement plan

| When | Item | Why | Effort |
|---|---|---|---|
| Before launch | Run under PM2 or systemd with auto-restart, `NODE_OPTIONS=--max-old-space-size=256`, behind Caddy/nginx with gzip and HTTPS (D19) | Restart on crash; flat memory; absorb connection bursts | Hours |
| Before launch | Uptime monitor on `/api/health`, with alerts to the admin's phone | Know about downtime first | Minutes |
| Before launch | Off-site nightly backup (D20); do a test restore once | Survive losing the disk | Hours |
| At D1 (Supabase) | Move the store to Postgres; rate limits and OTPs to the database or Redis | Run more than one server process; no single-file limit | Days |
| At D1 | Cache public listing pages for anonymous visitors per language at the CDN (1–5 minutes) | Most traffic is anonymous browsing; it would skip rendering entirely | Hours |
| After launch | Pagination when a category has more than 50 providers in one taluk | Keeps pages small on 2G | Hours |
| After launch | Named admin accounts with roles and per-taluk scope (D21) | Accountability in the audit log; field agents | Days |
| After launch | Error tracking (e.g. Sentry) and a weekly audit review | Find failures before users report them | Hours |
| After launch | Search-with-no-results log (D18) | Shows which services to recruit | Hours |
| Ongoing | Monthly `npm audit` and Next.js patch updates | Security fixes | Minutes |

---

## 10. How the data connects (link matrix)

Every new field or feature is checked against every place that touches it. ✓ = handled, — = not applicable.

| Data | Captured | Edited by | Shown to public | Search / sort | Admin details | Export | Audit (old → new) | Archive hides | Erase wipes |
|---|---|---|---|---|---|---|---|---|---|
| Phone (provider) | Login step (locked on form) | Admin | Logged-in users only | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Names, landmark | Registration / admin | Admin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Description, charges | Registration / dashboard | Provider | ✓ | Description ✓ | ✓ | Charges ✓ | ✓ | ✓ | ✓ |
| Extra services | Registration / dashboard | Provider | Listed under them | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Service area | Registration / dashboard | Provider | Village chips | Village filter ✓ | ✓ | ✓ | ✓ | ✓ | — |
| GPS location | Registration / dashboard / admin on site | Provider, admin | Distance only (map link if opted in) | Distance sort ✓ | Map link | Yes/no only | ✓ | ✓ | ✓ |
| Availability / busy until | Dashboard / admin | Provider, admin | Badge, sort | Available first ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Status, review note | Admin review / resubmit | Admin, provider (resubmit) | Verified only listed | — | ✓ | ✓ | ✓ | ✓ | — |
| PIN | Registration / admin reset | Provider, admin | Never | — | Never | Never | Event only | Login blocked | ✓ |
| Leads (contacts) | Call / WhatsApp tap | — | Provider dashboard | Popularity sort ✓ | ✓ | ✓ | — | Kept | Kept (anonymous) |
| Ratings | Rate prompt | User | Count | — | ✓ | ✓ | — | Kept | Kept (anonymous) |
| Complaints | User report | Admin resolves | — | — | ✓ | — | ✓ | Kept | Kept |
| User name / phone | User login | User (re-login) | Never | — | Name only (phone masked) | Never | — | — | ✓ |
| Search terms | Search page | — | Never | — | Analytics | — | — | — | No identity stored |
| Viewer position | Near me / sort button | — | Never stored | Distance sort | Never | Never | Never | — | Never stored |

**Cross-checks made while building v0.5:**
- The rating prompt skipped archived and erased providers.
- An erased user's old session stopped working.
- An admin PIN reset lifts the brute-force lockout.
- Partial profile saves keep the other fields.
- `pin_hash` is stripped from every API response.
- Erasure clears GPS and the map opt-in.
- Archived providers drop out of listings, saved contacts, recent calls, distance results and the approval queue.
- The search and taluk pages carry the position into category links.
- The CSV export has GPS yes/no but no coordinates.

