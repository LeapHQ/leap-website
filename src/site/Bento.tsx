import { useEffect, useRef, useState } from 'react'
import { timeAgo, type ShowcaseState } from './showcase'

/** Eases a number from its previous value to `target` once the element is on screen. */
function useCountUp(target: number, ms = 1100) {
  const [value, setValue] = useState(0)
  const [seen, setSeen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const from = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return
    }
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min((t - start) / ms, 1)
      const v = Math.round(begin + (target - begin) * (1 - Math.pow(1 - p, 3)))
      setValue(v)
      from.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, target, ms])

  return { ref, value }
}

function Count({ n }: { n: number }) {
  const { ref, value } = useCountUp(n)
  return (
    <span className="tile-number" ref={ref}>
      {value}
    </span>
  )
}

export function Bento({ state }: { state: ShowcaseState }) {
  if (state.status === 'loading') {
    return (
      <div className="bento" aria-busy="true">
        {['feed', 'done', 'cheers', 'today', 'crew'].map((a) => (
          <div key={a} className={`tile tile-${a} tile-loading`} />
        ))}
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="bento-error" role="status">
        <p>The demo crew isn't answering right now.</p>
        <span>{state.message}. We'll try again in a few seconds.</span>
      </div>
    )
  }

  const { today, recent, totals } = state.data
  const doneToday = today.filter((d) => d.done).length
  const pct = today.length ? Math.round((doneToday / today.length) * 100) : 0

  return (
    <div className="bento">
      <section className="tile tile-feed" aria-label="Latest proof">
        <header className="tile-head">
          <span>Latest proof</span>
          <span className="live-dot">Live</span>
        </header>
        <ol className="feed">
          {recent.slice(0, 5).map((r) => (
            <li key={r.at} className="feed-item">
              <span className="feed-avatar">{r.name[0]}</span>
              <div>
                <p className="feed-line">
                  <b>{r.name}</b> did {r.title}
                  {r.cheers > 0 && <span className="feed-cheers"> · 🔥{r.cheers}</span>}
                </p>
                {r.proof && <p className="feed-proof">“{r.proof}”</p>}
                <time className="feed-time" dateTime={r.at}>
                  {timeAgo(r.at)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="tile tile-done">
        <span className="tile-label">Dares done</span>
        <Count n={totals.dares_done} />
        <span className="tile-note">since the crew started</span>
      </section>

      <section className="tile tile-cheers">
        <span className="tile-label">Cheers sent</span>
        <Count n={totals.cheers} />
        <span className="tile-note">🔥 tapped on someone's proof</span>
      </section>

      <section className="tile tile-today">
        <div className="tile-row">
          <span className="tile-label">Today</span>
          <span className="tile-fraction">
            <b>{doneToday}</b>/{today.length} done
          </span>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={today.length}
          aria-valuenow={doneToday}
          aria-label="Dares done today"
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        <ul className="today-list">
          {today.map((d) => (
            <li key={d.assignee} className={d.done ? 'done' : ''}>
              <span>{d.done ? '✓' : '○'}</span> <b>{d.assignee}</b> {d.title}
              <em> · picked by {d.picker ?? 'the universe'}</em>
            </li>
          ))}
        </ul>
      </section>

      <section className="tile tile-crew">
        <span className="tile-label">Friends playing</span>
        <div className="crew-row">
          <Count n={totals.players} />
          <span className="crew-faces" aria-label={today.map((d) => d.assignee).join(', ')}>
            {today.map((d) => (
              <span key={d.assignee} title={d.assignee}>
                {d.assignee[0]}
              </span>
            ))}
          </span>
        </div>
      </section>

      {state.stale && <p className="bento-stale">Showing the last update. Reconnecting…</p>}
    </div>
  )
}
