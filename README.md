# ನಮ್ಮ ಹೊಸನಗರ (Namma Hosanagara)
### Local Service Directory for Shivamogga District

A Kannada-first mobile web app (PWA) that connects villagers with verified local
service providers: arecanut climbers, plumbers, borewell, electricians, transport and more.

- **Villagers:** always free. No login. Search by voice or text, then call or WhatsApp in one tap.
- **Providers:** free onboarding during the launch phase. Later, a commission set per service
  (the schema already has `commission_rules` for this).
- **Rollout:** Hosanagara taluk (incl. Ripponpet) → Sagar → other Shivamogga taluks.
  Turn a taluk on with `is_launched` in [`src/lib/catalog.ts`](src/lib/catalog.ts).
  Providers from any taluk can register ahead of launch.
- **APMC rates / grain marketplace:** deferred. The code is isolated in
  [`src/features/apmc/`](src/features/apmc/README.md) and hidden unless
  `NEXT_PUBLIC_FEATURE_APMC=true`.

Full specification, open decisions and roadmap: [docs/TECHNICAL_FUNCTIONAL_DOCUMENT.md](docs/TECHNICAL_FUNCTIONAL_DOCUMENT.md).

---

## Roles & screens

| Role | Entry | What they can do |
|---|---|---|
| Villager (user) | `/` → `/hosanagara` → `/hosanagara/electrician` | Browse taluk → category → providers without logging in. To see phone numbers and call or WhatsApp, log in once at `/login/user` with name and phone (no OTP). Logged-in users also get saved contacts (⭐), recent calls (`/me`), a 👍/👎 prompt after a call, and "wrong number?" reports |
| Provider | `/login` → provider card, `/provider/register` | Register (goes to pending), log in with OTP, set "busy today", see lead count, share a visiting card |
| Admin | `/admin` (not linked publicly) | Approve or reject registrations, handle wrong-number reports, add providers on the spot, unpublish, delete |

`/login` is the shared entry point, with two separate doors for users and providers. Each role
has its own signed cookie, and one role's cookie can't access the others' APIs.

## How it works

- **Data:** the server-side store uses `.data/db.json` locally and Supabase on Vercel.
  The local development store seeds sample providers on first run. Supabase starts empty.
- **Auth:** HMAC-signed, HttpOnly session cookies ([`src/lib/server/session.ts`](src/lib/server/session.ts)).
  [`src/proxy.ts`](src/proxy.ts) redirects pages, and every API route re-checks the session itself.
- **Admin login:** PIN from `ADMIN_SECRET_PIN`, rate-limited. Production refuses PINs shorter
  than 8 characters and the old published PINs.
- **Provider login modes** (`NEXT_PUBLIC_PROVIDER_LOGIN_MODE`): `phone` = phone only, no check, for local testing (production builds refuse it); `pin` = phone + 4-digit PIN (live until SMS is bought); `otp` = SMS code. Providers always log in *before* registering, so the admin only gets requests from logged-in numbers. In dev, the sample providers' PIN is `2580`.
- **Provider OTP:** 6-digit, expires after 5 minutes, at most 5 attempts. **In dev the OTP is shown on screen
  and printed in the terminal.** In production it returns "SMS unavailable" until an SMS gateway
  (DLT-registered, e.g. MSG91, or Supabase phone auth) is wired into
  [`src/lib/server/otp.ts`](src/lib/server/otp.ts).
- **Lead tracking:** Call and WhatsApp taps send a beacon to `/api/providers/:id/contact`
  (at most 3 counted per user or IP, per provider, per hour). It also feeds recent calls and the rating prompt.
- **Phone privacy:** listing pages leave out provider numbers entirely for anonymous visitors.
- **Offline:** a service worker (production builds only) caches the last directory page.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in SESSION_SECRET and ADMIN_SECRET_PIN
npm run dev
```

Requires Node 20.9+. Generate a session secret with `openssl rand -base64 48`.

### Test on your phone
1. Put the phone and the Mac on the same Wi-Fi.
2. Run `ipconfig getifaddr en0` and open `http://<MAC_IP>:3000` on the phone.
3. In Safari: Share → **Add to Home Screen**.

## Troubleshooting

- **The page keeps reloading by itself in dev** (the browser console shows `HMR hash mismatch`): the `.next` build cache is out of sync, usually because `npm run build` ran while `npm run dev` was running. Stop the dev server, run `rm -rf .next`, then `npm run dev` again. Don't run a production build while the dev server is running.
- **"Too many attempts"**: rate-limit counters live in server memory. Restart the server to clear them while testing.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build && npm start` | Production build |
| `npm run lint` | ESLint (flat config, Next core-web-vitals + TypeScript) |
| `npx tsc --noEmit` | Type check |

## Deploy to Vercel

1. Import the GitHub repository and set `main` as the production branch.
2. Connect a Supabase database through the Vercel Marketplace. Scope its `SUPABASE_URL` and
   `SUPABASE_SECRET_KEY` to Production. The app also reads the `VERCEL_CONNECTION_ONE_`
   versions of these variables if you named the connection. Use a separate database for Preview.
3. In the Supabase SQL Editor, run [`20261213000000_directory_store.sql`](supabase/migrations/20261213000000_directory_store.sql).
   It creates the service-only tables for the directory and shared rate limits. It is safe to run again.
   A production build can also apply and verify the migration with
   `node scripts/prepare-vercel-deployment.mjs && npm run build` using the integration's `POSTGRES_URL`.
4. In Vercel Production, set `SESSION_SECRET` to a random value of at least 32 characters and set
   `ADMIN_SECRET_PIN` to a strong private value of at least 8 characters. Set `NEXT_PUBLIC_APP_URL`
   to the production URL and `NEXT_PUBLIC_PROVIDER_LOGIN_MODE=pin`. The `otp` mode requires an SMS gateway.
5. Deploy from `main`, then check the homepage and `/api/health`. Add verified providers through `/admin`.
