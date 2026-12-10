import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import {
  CHEER,
  assignmentsOn,
  feed,
  localDate,
  myDare,
  myPick,
  nameOf,
  streakFor,
  todayPrompt,
  type Assignment,
  type FeedEntry,
  type GroupSnapshot,
} from './game'
import { supabase } from './lib/supabase'
import { useAction } from './useAction'
import { useGroupSnapshot } from './useGroupSnapshot'

type Props = { groupId: string; me: string; onLeave: () => void }
type Ctx = { snap: GroupSnapshot; me: string; reload: () => Promise<void> }

export function GroupScreen({ groupId, me, onLeave }: Props) {
  const { state, reload } = useGroupSnapshot(groupId)
  const burst = useNewCompletionBurst(state.status === 'ready' ? state.snap : null)

  if (state.status === 'loading') return <main className="shell center" aria-busy="true" />
  if (state.status === 'error')
    return (
      <main className="shell center">
        <p className="error">{state.message}</p>
        <button className="btn" onClick={onLeave}>
          Back to my groups
        </button>
      </main>
    )

  const ctx = { snap: state.snap, me, reload }
  return (
    <main className="shell">
      <Header {...ctx} onLeave={onLeave} />
      <Today {...ctx} />
      <Feed {...ctx} />
      <Lists {...ctx} />
      {burst > 0 && <Burst key={burst} />}
    </main>
  )
}

/** Counts completions that arrived after the first load, so each one can fire a burst. */
function useNewCompletionBurst(snap: GroupSnapshot | null): number {
  const seen = useRef<Set<string> | null>(null)
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    if (!snap) return
    const ids = snap.completions.map((c) => c.id)
    if (seen.current && ids.some((id) => !seen.current!.has(id))) setBurst((n) => n + 1)
    seen.current = new Set(ids)
  }, [snap])
  return burst
}

function Header({ snap, me, onLeave }: Ctx & { onLeave: () => void }) {
  const [copied, setCopied] = useState(false)
  const today = localDate()
  const code = snap.group.invite_code

  const copy = async () => {
    const link = `${window.location.origin}${window.location.pathname}?code=${code}`
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      window.prompt('Copy this invite link', link)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <header className="header">
      <div className="header-row">
        <button className="link" onClick={onLeave} aria-label="All groups">
          ←
        </button>
        <h1>{snap.group.name}</h1>
        <button className="btn small" onClick={copy}>
          {copied ? 'Copied!' : `Copy invite link · ${code}`}
        </button>
      </div>
      <ul className="chips">
        {snap.members.map((m) => (
          <li key={m.user_id} className={m.user_id === me ? 'chip me' : 'chip'}>
            {m.display_name} <span className="streak">🔥 {streakFor(snap, m.user_id, today)}</span>
          </li>
        ))}
      </ul>
    </header>
  )
}

function Today({ snap, me, reload }: Ctx) {
  const today = localDate()
  const prompt = todayPrompt(snap, today)
  const todays = assignmentsOn(snap, today)
  const generate = useAction()

  if (!prompt || todays.length === 0) {
    const anyItems = snap.items.some((i) => i.is_active)
    return (
      <section className="today card stack">
        {prompt && <p>Nobody had a list when today's dares went out. Add fears below, then deal again.</p>}
        <button
          className="btn primary huge"
          disabled={generate.busy || !anyItems}
          onClick={() =>
            void generate.run(async () => {
              const res = await supabase.rpc('generate_daily_prompt', { p_group_id: snap.group.id, p_date: today })
              await reload()
              return res
            })
          }
        >
          {generate.busy ? 'Dealing…' : "🎲 Generate today's dare"}
        </button>
        {!anyItems && <p className="muted">Add at least one fear to a list below first.</p>}
        {generate.error && <p className="error">{generate.error}</p>}
      </section>
    )
  }

  const dare = myDare(snap, me, today)
  const pick = myPick(snap, me, today)
  const itemTitle = (a: Assignment) => snap.items.find((i) => i.id === a.fear_item_id)?.title ?? 'a dare'

  return (
    <section className="today stack">
      <h2 className="banner">Today's dare — {monthDay(prompt.prompt_date)}</h2>
      {dare ? (
        <DareCard key={dare.id} snap={snap} me={me} reload={reload} dare={dare} />
      ) : (
        <div className="card muted">
          {snap.items.some((i) => i.user_id === me)
            ? "You added your list after today's dares went out. A friend picks for you tomorrow."
            : 'Your list was empty, so nobody could pick for you today. Add a fear below for tomorrow.'}
        </div>
      )}
      {pick && (
        <p className="you-picked">
          You picked for <b>{nameOf(snap, pick.assignee_id)}</b>: {itemTitle(pick)}
        </p>
      )}
      <ul className="picks">
        {todays.map((a) => (
          <li key={a.id}>
            <span>{a.picker_id ? nameOf(snap, a.picker_id) : '🌌 The universe'}</span>
            <span className="arrow">→</span>
            <span>
              <b>{nameOf(snap, a.assignee_id)}</b>: {itemTitle(a)}
            </span>
            <span aria-label={a.status}>{a.status === 'completed' ? '✅' : '⏳'}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function DareCard({ snap, reload, dare }: Ctx & { dare: Assignment }) {
  const [proving, setProving] = useState(false)
  const [proof, setProof] = useState('')
  const complete = useAction()
  const item = snap.items.find((i) => i.id === dare.fear_item_id)
  const done = dare.status === 'completed'
  const myProof = snap.completions.find((c) => c.assignment_id === dare.id)?.proof_text

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void complete.run(async () => {
      const res = await supabase.rpc('complete_assignment', { p_assignment_id: dare.id, p_proof_text: proof.trim() })
      await reload()
      return res
    })
  }

  return (
    <article className={done ? 'dare card flip done' : 'dare card flip'}>
      <p className="picked-by">
        {dare.picker_id ? `${nameOf(snap, dare.picker_id)} picked for you` : 'The universe picked for you'}
      </p>
      <p className="dare-title">{item?.title ?? 'a dare'}</p>
      {item && <Difficulty value={item.difficulty} />}
      {done ? (
        <p className="done-line">Done ✅{myProof ? ` · “${myProof}”` : ''}</p>
      ) : proving ? (
        <form className="stack" onSubmit={submit}>
          <textarea
            autoFocus
            maxLength={500}
            rows={2}
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            placeholder="How did it go? (optional)"
            aria-label="Proof"
          />
          <div className="row">
            <button className="btn primary" disabled={complete.busy}>
              {complete.busy ? 'Posting…' : 'Post it 🎉'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setProving(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button className="btn primary" onClick={() => setProving(true)}>
          Done — prove it
        </button>
      )}
      {complete.error && <p className="error">{complete.error}</p>}
    </article>
  )
}

function Feed({ snap, me, reload }: Ctx) {
  const entries = feed(snap, me)
  return (
    <section className="stack">
      <h2>Feed</h2>
      {entries.length === 0 ? (
        <p className="muted">Nothing yet. Be the first to do your dare.</p>
      ) : (
        <ul className="feed">
          {entries.map((e) => (
            <FeedItem key={e.completion.id} entry={e} snap={snap} me={me} reload={reload} />
          ))}
        </ul>
      )}
    </section>
  )
}

function FeedItem({ entry, snap, me, reload }: Ctx & { entry: FeedEntry }) {
  const cheer = useAction()
  const toggle = () =>
    void cheer.run(async () => {
      const res = entry.cheeredByMe
        ? await supabase
            .from('cheers')
            .delete()
            .match({ completion_id: entry.completion.id, user_id: me, emoji: CHEER })
        : await supabase
            .from('cheers')
            .insert({ completion_id: entry.completion.id, group_id: snap.group.id, user_id: me, emoji: CHEER })
      await reload()
      return res
    })

  return (
    <li className="feed-item card">
      <p>
        <b>{entry.assigneeName}</b> just did <b>{entry.title}</b> 🎉
      </p>
      <p className="muted small">picked by {entry.pickerName ?? 'the universe'}</p>
      {entry.completion.proof_text && <p className="proof">“{entry.completion.proof_text}”</p>}
      <button
        className={entry.cheeredByMe ? 'cheer on' : 'cheer'}
        aria-pressed={entry.cheeredByMe}
        disabled={entry.isMine || cheer.busy}
        title={entry.isMine ? "You can't cheer yourself" : 'Cheer'}
        onClick={toggle}
      >
        {CHEER} <span key={entry.cheerCount} className="count">{entry.cheerCount}</span>
      </button>
      {cheer.error && <p className="error">{cheer.error}</p>}
    </li>
  )
}

function Lists({ snap, me, reload }: Ctx) {
  const members = [...snap.members].sort((a, b) => Number(b.user_id === me) - Number(a.user_id === me))
  return (
    <section className="stack">
      <h2>Lists</h2>
      {members.map((m) => {
        const items = snap.items.filter((i) => i.user_id === m.user_id && i.is_active)
        const mine = m.user_id === me
        return (
          <div key={m.user_id} className="card stack">
            <h3>{mine ? 'Your list' : `${m.display_name}'s list`}</h3>
            {items.length === 0 ? (
              <p className="muted">{mine ? 'Nothing yet. What are you avoiding?' : 'Nothing yet.'}</p>
            ) : (
              <ul className="items">
                {items.map((i) => (
                  <li key={i.id}>
                    <span>{i.title}</span>
                    <Difficulty value={i.difficulty} />
                  </li>
                ))}
              </ul>
            )}
            {mine && <AddItem snap={snap} me={me} reload={reload} />}
          </div>
        )
      })}
    </section>
  )
}

function AddItem({ snap, me, reload }: Ctx) {
  const [title, setTitle] = useState('')
  const [difficulty, setDifficulty] = useState(2)
  const add = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await add.run(async () => {
      const res = await supabase
        .from('fear_items')
        .insert({ group_id: snap.group.id, user_id: me, title: title.trim(), difficulty })
      await reload()
      return res
    })
    if (ok) setTitle('')
  }

  return (
    <form className="add stack" onSubmit={submit}>
      <input
        aria-label="New fear"
        required
        maxLength={120}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Call my dentist"
      />
      <label className="slider">
        <span>Dread {difficulty}</span>
        <input type="range" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} />
      </label>
      <button className="btn" disabled={add.busy || !title.trim()}>
        {add.busy ? 'Adding…' : 'Add to my list'}
      </button>
      {add.error && <p className="error">{add.error}</p>}
    </form>
  )
}

function Difficulty({ value }: { value: number }) {
  return (
    <span className="difficulty" aria-label={`difficulty ${value}`} title={`difficulty ${value}`}>
      {'●'.repeat(value)}
      <span className="off">{'●'.repeat(5 - value)}</span>
      <span className="num">difficulty {value}</span>
    </span>
  )
}

const BURST = ['🔥', '🎉', '💪', '✨', '🔥', '🎊']

function Burst() {
  const [pieces] = useState(() =>
    Array.from({ length: 28 }, (_, i) => ({
      emoji: BURST[i % BURST.length],
      x: Math.round((Math.random() - 0.5) * 320),
      y: Math.round(-160 - Math.random() * 260),
      r: Math.round((Math.random() - 0.5) * 540),
      delay: Math.round(Math.random() * 150),
    })),
  )
  return (
    <div className="burst" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{ '--x': `${p.x}px`, '--y': `${p.y}px`, '--r': `${p.r}deg`, animationDelay: `${p.delay}ms` } as CSSProperties}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  )
}

function monthDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
