<img src="public/apple-touch-icon.png" width="64" alt="Leap">

# Leap website

The public site for **Leap: your friends pick what you finally do.** Live at https://leap-dares.vercel.app

It explains Leap in one screen: an iPhone mockup cycling through a day of dares from the demo crew, a dashboard of that crew's week, the one rule (you never pick your own), and how it works. Leap is coming soon to iPhone.

The app and its database live in [LeapHQ/leap](https://github.com/LeapHQ/leap). This site has no backend: the demo crew's activity is a saved snapshot (`src/site/showcase-snapshot.json`) whose timestamps move forward with the clock.

## Run it

```sh
pnpm i
pnpm dev     # http://localhost:5173
pnpm build   # typecheck + production build
```

## Where things are

| Part | Where |
|---|---|
| Page sections | `src/site/Site.tsx` |
| iPhone mockup | `src/site/Phone.tsx` |
| Dashboard tiles | `src/site/Bento.tsx` |
| Demo crew snapshot and its types | `src/site/showcase-snapshot.json`, `src/site/showcase.ts` |
| Logo (Step up mark) | `src/site/LeapMark.tsx`; full brand kit in LeapHQ/leap `brand/` |
