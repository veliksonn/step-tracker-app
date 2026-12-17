# Step Tracker

See your friends' daily steps and compete on a leaderboard, whatever phone or watch they use.

## How it works
- **Steps come from the phone's health store**, not from each watch brand:
  - Android: Health Connect (Garmin Connect, Samsung Health, Fitbit and others sync into it)
  - iPhone: Apple Health (coming in a later step)
- **Backend:** Supabase (free tier) stores profiles, friendships and one step total per person per day.
  Row-level security means you only ever see your own data and your friends'.
- **Friends:** each person has an invite code; entering a friend's code links you both.
- **Leaderboard:** the `leaderboard(start_day, end_day)` database function totals steps for you and your friends.

## Project layout
- `src/app/` – screens (Expo Router)
- `src/lib/health.ts` – reading steps from Health Connect
- `src/lib/supabase.ts` – backend client
- `supabase/migrations/` – database schema

## Plan
1. Foundation: app skeleton, health reading, database schema ✓
2. Core app: sign-in, friends via invite code, friends' steps, daily/weekly leaderboard ✓
3. Background sync: upload steps when the watch syncs, without opening the app ✓ (Android; iPhone later)
4. Install on phones and gather feedback before a store launch

## Running it (developer notes)
Health Connect needs a development build (it does not work in Expo Go):
```
npm install
npx expo run:android   # or build an APK with EAS
```
Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key
(both are public values). `npm run check:supabase` tests the connection.

Database changes live in `supabase/migrations/`; auth settings and email templates in `supabase/config.jsonc`
and `supabase/templates/`. Sign-in uses a 6-digit code sent by email.
