// Vite builds the app at dist/index.html and the website at dist/site/index.html.
// Vercel serves a real file before it checks rewrites, so the website must BE dist/index.html:
// move the app to dist/app/index.html and the website to the root. vercel.json then redirects
// app links that hit "/" (?code= invites, ?g= groups) to /app.
import { mkdirSync, renameSync, rmSync } from 'node:fs'
mkdirSync('dist/app', { recursive: true })
renameSync('dist/index.html', 'dist/app/index.html')
renameSync('dist/site/index.html', 'dist/index.html')
rmSync('dist/site', { recursive: true })
