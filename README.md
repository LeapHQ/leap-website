<img src="public/icon.svg" width="64" height="64" alt="">

# Leap

Your friends pick what you finally do. Live at https://leap-dares.vercel.app

A multiplayer game for a small group of friends. Everyone lists things they keep putting off and rates each 1 to 5. Each day the group deals the dares: a friend picks one item from your list, never you. You do it, post a line of proof, and the group cheers it live. Do it on consecutive days to grow your streak.

This repo is the 90-minute slice. One loop works end to end, live across two windows: join a group, list a fear, a friend's pick lands on your screen, you complete it, everyone sees it with a 🔥 cheer and a streak.

## Run it

```sh
pnpm i && pnpm dev
```

Open the printed URL, type a name, create a group, and copy the invite link. Open the link in a second window to play as a friend. Each browser tab is its own player: the session lives in `sessionStorage`, so a reload keeps you signed in and a new tab starts fresh.

`.env` holds the project URL and the publishable key. Both are public by design. Row-level security in Postgres is what protects the data.

## Check the live loop

```sh
pnpm verify:loop
```

The script signs in two anonymous players, Kurt and Kav, against the real project. Kurt creates a group and Kav joins by code. Each adds three fears. Both subscribe to the group's realtime channel the same way the app does. Kurt then deals today's dares. The script asserts that Kav's client hears the pick live and that Kurt's dare comes from Kurt's list with Kav as the picker. Kurt completes it with proof, and Kurt's client hears Kav's cheer live. Finally it checks that a self-cheer and a direct write to `assignments` are both rejected. It prints PASS or FAIL per step and exits non-zero on the first failure. Each run creates real rows.

```sh
pnpm test    # unit tests for streaks and the feed (src/game.test.ts)
pnpm build   # typecheck and production build
```

## Supabase setup it needs

The app and the script sign players in with `supabase.auth.signInAnonymously`. Turn on **Authentication → Sign In / Providers → Allow anonymous sign-ins** in the project dashboard. Until then sign-in fails with `anonymous_provider_disabled`.

The schema, RLS policies and RPCs live in `supabase/migrations/`. The rules tests are in `supabase/tests/game_rules.sql`. The game's one rule, that you never pick for yourself, is enforced there and not in the UI.

## How the client is built

- `src/game.ts` holds pure functions over one `GroupSnapshot` (group, members, items, prompts, assignments, completions, cheers): today's dare, my pick, streaks, the feed.
- `src/lib/group.ts` loads the snapshot with parallel selects and subscribes to one channel, `group:<id>`, for changes on the six game tables.
- `src/useGroupSnapshot.ts` refetches the whole snapshot on any change, at most once per 100 ms. The database is the only source of truth, so the client never patches state.
- The screen comes from the session and the URL: `?g=<group id>` for a group and `?code=<CODE>` for an invite link.
