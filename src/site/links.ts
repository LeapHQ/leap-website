// The Leap app lives in its own repo (LeapHQ/leap) and its own deployment.
export const APP_URL: string = import.meta.env.VITE_APP_URL ?? 'https://leap-play.vercel.app/'
export const DEMO_APP_URL = `${APP_URL}?code=LEAPUP`
