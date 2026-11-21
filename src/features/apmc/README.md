# APMC / Grain Marketplace (not launched)

Everything APMC-related lives in this folder and is hidden from users unless
`NEXT_PUBLIC_FEATURE_APMC=true`. We launch it once the service directory has
earned villagers' trust.

## Planned scope

1. **APMC/trader price posts.** Verified APMC yards and traders post their daily
   prices (market, commodity, variety, min/modal/max, date).
2. **Grain requests from users.** Farmers post what they want to sell or buy
   (commodity, quantity, village, expected price), and traders respond.

## What's here today

| File | Status |
|---|---|
| `types.ts` | Rate type and price validation (min ≤ modal ≤ max) |
| `data.ts` | Sample rates only, not live data |
| `ApmcTicker.tsx` | Public rate card with WhatsApp share. Shows the real rate date and never claims prices are from "today" when they aren't |
| `AdminRatesPanel.tsx` | Admin editor. Browser-only prototype, nothing is saved |
| `../../../supabase/future/apmc.sql` | Draft tables for rates and grain requests |

## Before launch

- Persist rates (and grain requests) through server routes with an admin or trader role.
- Decide where the data comes from: manual posts by traders, an Agmarknet or
  data.gov.in feed, or both.
- Add a role for "trader / APMC poster" and an approval flow.
