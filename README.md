<img src="public/apple-touch-icon.png" width="64" alt="Leap">

# Leap website

The public site for **Leap: your friends pick what you finally do.** Live at https://leap-dares.vercel.app

It explains Leap in one screen: a live iPhone mockup cycling through today's real dares from the demo crew, a dashboard of live activity, the one rule (you never pick your own), and how it works. "Try the demo" opens the real app inside the phone.

The app and its database live in [LeapHQ/leap](https://github.com/LeapHQ/leap). This site only reads the public, read-only `public_showcase()` function from Supabase.

## Run it

```sh
pnpm i
pnpm dev     # http://localhost:5173
pnpm build   # typecheck + production build
```

`.env` holds the Supabase URL and publishable key (public by design). Set `VITE_APP_URL` to point the "Start a group" and demo links at a different app deployment (default `https://leap-play.vercel.app/`).

`vercel.json` redirects old app links on this domain (`/?code=`, `/?g=`, `/app`) to the app.

## Where things are

| Part | Where |
|---|---|
| Page sections | `src/site/Site.tsx` |
| iPhone mockup and in-phone demo | `src/site/Phone.tsx` |
| Live dashboard tiles | `src/site/Bento.tsx` |
| Showcase data (polled every 20s) | `src/site/showcase.ts` |
| Logo (Step up mark) | `src/site/LeapMark.tsx`, brand kit in LeapHQ/leap `brand/` |
