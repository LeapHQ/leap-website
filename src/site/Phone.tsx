import { useEffect, useState, type ReactNode } from 'react'
import { LeapMark } from './LeapMark'
import { streakFor, type Showcase, type ShowcaseState, type TodayDare } from './showcase'

const CYCLE_MS = 5000
const EMOJI = ['🌱', '🌤️', '⚡', '🔥', '🌋']

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

import { DEMO_APP_URL as DEMO_APP } from './links'

/**
 * A pure-CSS iPhone showing the Leap "Today" screen, cycling through the demo crew's dares.
 * With `live`, the screen becomes the real app (joined to the demo group) in an iframe, drawn at the
 * 375px width the app is designed for and scaled to fit the screen.
 */
export function Phone({ state, live = false, onExit }: { state: ShowcaseState; live?: boolean; onExit?: () => void }) {
  const today = state.status === 'ready' ? state.data.today : []
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const current = today.length ? index % today.length : 0

  useEffect(() => {
    if (live || today.length < 2 || paused || reducedMotion()) return
    const id = window.setInterval(() => setIndex((i) => i + 1), CYCLE_MS)
    return () => window.clearInterval(id)
  }, [today.length, paused, live])

  return (
    <div className="phone-wrap" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div
        className={live ? 'phone phone-live' : 'phone'}
        {...(live ? {} : { role: 'img', 'aria-label': "The Leap app on an iPhone, showing today's dare" })}
      >
        <span className="phone-btn phone-btn-action" />
        <span className="phone-btn phone-btn-up" />
        <span className="phone-btn phone-btn-down" />
        <span className="phone-btn phone-btn-power" />
        <div className="screen">
          <StatusBar />
          <div className="island" />
          {live ? (
            <iframe className="screen-app" src={DEMO_APP} title="Leap demo: the real app, joined to the demo crew" />
          ) : state.status === 'ready' && today.length ? (
            <AppScreen data={state.data} dare={today[current]} />
          ) : (
            <ScreenPlaceholder>
              {state.status === 'error' ? 'The demo crew is offline right now.' : 'Waking the demo crew…'}
            </ScreenPlaceholder>
          )}
          {!live && <TabBar />}
          <span className="home-indicator" />
        </div>
      </div>
      {live ? (
        <button className="btn btn-ghost demo-exit" onClick={onExit}>
          Exit demo
        </button>
      ) : today.length > 1 && (
        <div className="phone-people" role="tablist" aria-label="Whose dare the phone shows">
          {today.map((d, i) => (
            <button
              key={d.assignee}
              role="tab"
              aria-selected={i === current}
              className={i === current ? 'person on' : 'person'}
              onClick={() => setIndex(i)}
            >
              <span className="person-dot">{d.assignee[0]}</span>
              <span className="person-name">{d.assignee}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AppScreen({ data, dare }: { data: Showcase; dare: TodayDare }) {
  const others = data.today.filter((d) => d !== dare)
  return (
    <div className="app">
      <header className="app-top">
        <span className="app-group">
          <span className="app-group-mark">
            <LeapMark />
          </span>
          Leap Demo Crew
        </span>
        <span className="app-me" aria-label={`Viewing as ${dare.assignee}`}>
          {dare.assignee[0]}
        </span>
      </header>
      <div className="app-heading">
        <h3>Today</h3>
        <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
      </div>
      {/* Keyed by assignee so each new dare remounts and replays the entrance. */}
      <DareCard key={dare.assignee} dare={dare} data={data} />
      <p className="app-section">Everyone's dares</p>
      <ul className="app-rows">
        {others.map((d) => (
          <li key={d.assignee} className="app-row">
            <span className="app-avatar">{d.assignee[0]}</span>
            <span className="app-row-text">
              <b>
                {d.assignee}
                <em> · picked by {d.picker ?? 'the universe'}</em>
              </b>
              <span>{d.title}</span>
            </span>
            <span className={d.done ? 'app-status done' : 'app-status'}>{d.done ? '✓ Done' : 'Pending'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DareCard({ dare, data }: { dare: TodayDare; data: Showcase }) {
  const level = Math.min(Math.max(dare.difficulty, 1), 5)
  const picker = dare.picker ?? 'Universe'
  const proof = data.recent.find((r) => r.name === dare.assignee && r.title === dare.title)?.proof
  return (
    <article className={dare.done ? 'dare-card done' : 'dare-card'}>
      <div className="dare-visual" style={{ ['--heat' as string]: level / 5 }}>
        <span className="dare-badge">
          ✦ {dare.picker ? `${dare.picker} picked for you` : 'The universe picked'}
        </span>
        {dare.done && <span className="dare-badge good">✓ Done</span>}
        <span className="dare-emoji" aria-hidden="true">
          {EMOJI[level - 1]}
        </span>
      </div>
      <div className="dare-body">
        <p className="dare-title">{dare.title}</p>
        <p className="dare-sub">From {dare.assignee}'s list</p>
        <div className="dare-stats">
          <Stat value={`${dare.difficulty}/5`} label="Difficulty" />
          <Stat value={`🔥 ${streakFor(dare.assignee, data.recent)}`} label="Streak" />
          <Stat value={picker} label="Picked by" />
        </div>
        <div className="dare-why">
          <p className="dare-why-title">✦ {dare.done ? 'The proof' : 'Why this one'}</p>
          <p>
            {dare.done
              ? `“${proof ?? 'Done, no words needed.'}”`
              : `Rated ${dare.difficulty}/5 dread. ${picker === 'Universe' ? 'The universe' : picker} thinks today's the day.`}
          </p>
        </div>
        <span className={dare.done ? 'dare-cta done' : 'dare-cta'}>
          {dare.done ? 'Proof posted ✓' : 'Done — prove it →'}
        </span>
      </div>
    </article>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="dare-stat">
      <b>{value}</b>
      <span>{label}</span>
    </span>
  )
}

function ScreenPlaceholder({ children }: { children: ReactNode }) {
  return (
    <div className="app app-placeholder">
      <div className="skeleton sk-top" />
      <div className="skeleton sk-title" />
      <div className="skeleton sk-card" />
      <p>{children}</p>
    </div>
  )
}

function StatusBar() {
  return (
    <div className="status-bar">
      <span className="status-time">9:41</span>
      <span className="status-icons" aria-hidden="true">
        <svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="6" rx="1" />
          <rect x="10" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="15" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.2 10.2 0 0 0 8 .4 10.2 10.2 0 0 0 .8 3.3L2 4.6a8.4 8.4 0 0 1 6-2.4Zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 3.8a7 7 0 0 0-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c.5 0 1 .2 1.3.5L8 11 6.7 9.4c.3-.3.8-.5 1.3-.5Z" />
        </svg>
        <span className="battery">
          <span />
        </span>
      </span>
    </div>
  )
}

const TABS: { label: string; icon: ReactNode }[] = [
  { label: 'Today', icon: <path d="M4 10.5 12 4l8 6.5V20h-5v-5H9v5H4z" /> },
  { label: 'Feed', icon: <path d="M5 5h14v3H5zm0 5.5h14v3H5zM5 16h9v3H5z" /> },
  { label: 'Lists', icon: <path d="M4 5h3v3H4zm5 0h11v3H9zM4 10.5h3v3H4zm5 0h11v3H9zM4 16h3v3H4zm5 0h11v3H9z" /> },
  { label: 'Group', icon: <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.5 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5zm14 0a8 8 0 0 0-2.2-5.5 5.5 5.5 0 0 1 7.2 5.5z" /> },
]

function TabBar() {
  return (
    <nav className="tab-bar" aria-hidden="true">
      {TABS.map((t, i) => (
        <span key={t.label} className={i === 0 ? 'tab on' : 'tab'}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            {t.icon}
          </svg>
          {t.label}
        </span>
      ))}
    </nav>
  )
}
