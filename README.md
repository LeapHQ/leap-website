<img src="assets/icon.svg" width="64" height="64" alt="">

# Leap

Your friends pick what you finally do.

Live at https://leap-dares.vercel.app

## Why it exists

The person avoiding something is the worst person to choose when to do it. You pick the easy task, the familiar task, or nothing. Habit trackers, exposure-ladder apps, and stakes apps all leave that choice with the person avoiding. Friends can watch, nag, or referee, but they never decide.

Leap gives the choice to your friends. You list the things you keep putting off, and they decide which one you do today.

People who share progress weekly with a friend hit 76% of their goals, against 43% for people who go it alone (Dominican University of California).

## How it plays

1. Create a group and share the invite link or code with a few friends.
2. Everyone lists things they keep putting off and rates each one from 1 to 5 for dread.
3. Each morning at 07:00 America/Toronto, a daily drop deals the dares. For every member, a friend picks one item from that member's list.
4. You do your dare and post proof, either a line of text or a photo.
5. The group cheers your proof live. Do a dare on consecutive days to grow your streak.

## The one rule

You never pick your own dare. The database enforces it, not the UI:

- A `CHECK` constraint on `assignments` (`no_self_pick`) requires `picker_id <> assignee_id`.
- Row-level security (RLS) blocks direct writes to `assignments`. Clients go through RPCs that check group membership.
- A `validate_assignment` trigger requires the item to belong to the assignee in that group. It also locks the picker, assignee, and item after insert.

Even a hand-written API call cannot break the rule.

## Try it

Open https://leap-dares.vercel.app. To see a game already in progress, join the demo group with the code `LEAPUP`. It has 5 friends and is rebuilt every night.

## Run it locally

Install and start the dev server:

```sh
pnpm i && pnpm dev
```

Create a `.env` file with your Supabase project values. Both are public by design, because RLS protects the data.

```sh
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

Then set up Supabase:

1. Apply the files in `supabase/migrations/`, in order. They create the schema, RLS policies, RPCs, the `pg_cron` daily drop, the `proof-photos` storage bucket, and the demo group.
2. In the dashboard, turn on **Authentication > Sign In / Providers > Allow anonymous sign-ins**. Without it, sign-in fails with `anonymous_provider_disabled`.

Each browser tab is its own player. The session lives in `sessionStorage`, so a reload keeps you signed in and a new tab starts fresh. To play with a friend, open the invite link in a second window.

Check your work:

```sh
pnpm test         # unit tests for streaks and the feed (src/game.test.ts)
pnpm build        # typecheck and production build
pnpm verify:loop  # end-to-end check against the real project
```

`pnpm verify:loop` signs in two anonymous players, Kurt and Kav. Kurt creates a group and Kav joins by code. Kurt deals the dares and Kav's client hears the pick over Realtime. Kurt completes the dare with proof, and Kurt's client hears Kav's cheer. The script then confirms that a self-cheer and a direct write to `assignments` are both rejected. Each run creates real rows.

The SQL rule tests are `supabase/tests/game_rules.sql` and `supabase/tests/backend_rules.sql`. Run them with `psql -f`. Each rolls back and ends with `ALL PASS` or a `FAIL:` message.

## How it's built

Vite, React, TypeScript, and Supabase. It deploys on Vercel.

| Part | Where |
| --- | --- |
| Schema, RLS, RPCs, ownership trigger | `supabase/migrations/20261210230000_fear_list_core.sql` |
| Daily 07:00 drop with `pg_cron` | `supabase/migrations/20261210230740_daily_dare_drop.sql` |
| Photo proof in private Storage | `supabase/migrations/20261210231146_proof_photos.sql` |
| Demo group (`LEAPUP`), nightly rebuild, dares for late joiners | `supabase/migrations/20261211000000_late_joiners_and_demo.sql` |
| Public read-only showcase for the website | `supabase/migrations/20261211001000_public_showcase.sql` |
| Game logic (pure functions over one snapshot) | `src/game.ts` |
| Data loading and the Realtime channel `group:<id>` | `src/lib/group.ts` |
| Live refetch hook, at most once per 100 ms | `src/useGroupSnapshot.ts` |
| Screens | `src/App.tsx`, `src/GroupScreen.tsx` |
| Rules tests and loop check | `supabase/tests/`, `scripts/verify-loop.ts` |

The database is the only source of truth. The client refetches the whole snapshot on any change and never patches state itself.
