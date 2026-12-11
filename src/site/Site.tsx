import { useState } from 'react'
import { Bento } from './Bento'
import { LeapMark } from './LeapMark'
import { Phone } from './Phone'
import { APP_URL, DEMO_APP_URL as DEMO_APP } from './links'
import { useShowcase } from './showcase'

const APP = APP_URL
// Below this width the phone mockup is too small to play in, so the demo opens full screen.
const INLINE_DEMO_MIN = 900

const STEPS = [
  { n: '01', title: 'List', body: "Everyone writes down the things they've been putting off. Rate the dread, 1 to 5." },
  { n: '02', title: 'Get picked', body: 'Every morning a friend picks one thing from your list. You find out when you open the app.' },
  { n: '03', title: 'Prove it', body: 'Do it, post a line of proof, and your friends cheer. Miss a day and the streak resets.' },
]

const WHY: { big: number; bars: [string, number][]; caption: string; cite: string }[] = [
  {
    big: 76,
    bars: [
      ['Share progress weekly with a friend', 76],
      ['Alone', 43],
    ],
    caption: 'People who share progress weekly with a friend hit 76% of goals vs 43% alone.',
    cite: 'Dominican University of California study',
  },
  {
    big: 95,
    bars: [
      ['Commit to someone, plus a regular check-in', 95],
      ['Commit to someone', 65],
    ],
    caption: 'Commit to someone and completion jumps to 65%. Add a regular check-in and it reaches 95%.',
    cite: 'ASTD',
  },
]

export function Site() {
  const showcase = useShowcase()
  const [demo, setDemo] = useState<'off' | 'phone' | 'full'>('off')
  const tryDemo = () => {
    if (window.innerWidth < INLINE_DEMO_MIN) return setDemo('full')
    setDemo('phone')
    document.querySelector('.hero-phone')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  return (
    <>
      <nav className="nav wrap">
        <a className="brand" href="/" aria-label="Leap home">
          <LeapMark className="brand-mark" />
          Leap
        </a>
        <a className="nav-link" href={APP}>
          Open the app <span aria-hidden="true">→</span>
        </a>
      </nav>

      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="live-dot">Live</span>{' '}
              {showcase.status === 'ready'
                ? `${showcase.data.totals.players} friends playing in the demo crew`
                : 'The demo crew is playing now'}
            </p>
            <h1>
              Your friends pick what you <span className="hl">finally</span> do.
            </h1>
            <p className="lede">
              List what you've been putting off. Each morning a friend picks one for you. Do it, prove it, keep the
              streak.
            </p>
            <div className="ctas">
              <a className="btn btn-primary" href={APP}>
                Start a group
              </a>
              <button className="btn btn-ghost" onClick={tryDemo}>
                Try the demo
              </button>
            </div>
          </div>
          <div className="hero-phone">
            <LeapMark className="hero-arc" />
            <Phone state={showcase} live={demo === 'phone'} onExit={() => setDemo('off')} />
          </div>
        </section>

        <section className="live wrap" aria-labelledby="live-title">
          <div className="section-head">
            <h2 id="live-title">Live from the demo crew</h2>
            <p>
              Real data from Leap's demo group, refreshed every 20 seconds.{' '}
              <button className="link-btn" onClick={tryDemo}>
                Try it yourself →
              </button>
            </p>
          </div>
          <Bento state={showcase} />
        </section>

        <section className="rule wrap" aria-labelledby="rule-title">
          <p className="kicker">The one rule</p>
          <h2 id="rule-title">You never pick your own.</h2>
          <div className="rule-grid">
            <p>
              Left alone, you'd pick the easy one. So a friend picks for you, and the database makes sure of it. Not
              the UI, the database.
            </p>
            <pre className="code" aria-label="The constraint in Leap's database">
              <span className="c-dim">-- assignments</span>
              {'\n'}
              <span className="c-key">CHECK</span> (picker_id <span className="c-hl">&lt;&gt;</span> assignee_id)
            </pre>
          </div>
        </section>

        <section className="how wrap" aria-labelledby="how-title">
          <p className="kicker">How it works</p>
          <h2 id="how-title" className="sr-only">
            How it works
          </h2>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.n} className="step">
                <span className="step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="why wrap" aria-labelledby="why-title">
          <p className="kicker">Why it works</p>
          <h2 id="why-title">Telling a friend changes the odds.</h2>
          <div className="why-grid">
            {WHY.map((w) => (
              <figure key={w.big} className="why-stat">
                <p className="why-big">
                  {w.big}
                  <span>%</span>
                </p>
                <div className="why-bars" aria-hidden="true">
                  {w.bars.map(([label, pct], i) => (
                    <div key={label} className={i === 0 ? 'why-bar on' : 'why-bar'}>
                      <span className="why-bar-label">
                        {label}
                        <b>{pct}%</b>
                      </span>
                      <span className="why-bar-track">
                        <span style={{ width: `${pct}%` }} />
                      </span>
                    </div>
                  ))}
                </div>
                <figcaption>
                  {w.caption}
                  <cite>{w.cite}</cite>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="final wrap">
          <LeapMark className="final-mark" />
          <h2>Pick a friend. Let them pick for you.</h2>
          <div className="ctas center">
            <a className="btn btn-primary" href={APP}>
              Start a group
            </a>
            <button className="btn btn-ghost" onClick={tryDemo}>
              Try the demo
            </button>
          </div>
        </section>
      </main>

      {demo === 'full' && (
        <div className="demo-full" role="dialog" aria-modal="true" aria-label="Leap demo">
          <div className="demo-full-bar">
            <span>Leap demo · the real app</span>
            <button className="btn btn-primary demo-full-close" onClick={() => setDemo('off')}>
              Close
            </button>
          </div>
          <iframe src={DEMO_APP} title="Leap demo: the real app, joined to the demo crew" />
        </div>
      )}

      <footer className="footer wrap">
        <a className="brand" href="/">
          <LeapMark className="brand-mark" />
          Leap
        </a>
        <span>Built on Supabase</span>
        <a href={APP}>Open the app →</a>
      </footer>
    </>
  )
}
