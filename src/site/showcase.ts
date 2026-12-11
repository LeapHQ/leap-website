import { useEffect, useState } from 'react'

export type TodayDare = {
  assignee: string
  /** null means the universe picked (no eligible friend). */
  picker: string | null
  title: string
  difficulty: number
  done: boolean
}

export type RecentCompletion = {
  name: string
  title: string
  proof: string | null
  at: string
  cheers: number
}

export type Showcase = {
  today: TodayDare[]
  recent: RecentCompletion[]
  totals: { dares_done: number; cheers: number; players: number }
}

export type ShowcaseState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  /** `stale` is true when the latest poll failed and we are showing the last good data. */
  | { status: 'ready'; data: Showcase; stale: boolean }

const POLL_MS = 20_000

async function fetchShowcase(signal: AbortSignal): Promise<Showcase> {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/public_showcase`, {
    method: 'POST',
    headers: {
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
    },
    body: '{}',
    signal,
  })
  if (!res.ok) throw new Error(`Showcase request failed (${res.status})`)
  const data = (await res.json()) as Showcase
  if (!Array.isArray(data?.today) || !Array.isArray(data?.recent) || !data?.totals) {
    throw new Error('Showcase returned an unexpected shape')
  }
  return data
}

/** Polls the demo group's public showcase. Keeps the last good data when a poll fails. */
export function useShowcase(): ShowcaseState {
  const [state, setState] = useState<ShowcaseState>({ status: 'loading' })

  useEffect(() => {
    let ctrl = new AbortController()
    const load = () => {
      ctrl.abort()
      const mine = (ctrl = new AbortController())
      fetchShowcase(mine.signal)
        .then((data) => setState({ status: 'ready', data, stale: false }))
        .catch((err: unknown) => {
          if (mine.signal.aborted) return
          const message = err instanceof Error ? err.message : 'Could not reach the demo crew'
          setState((prev) => (prev.status === 'ready' ? { ...prev, stale: true } : { status: 'error', message }))
        })
    }
    load()
    const id = window.setInterval(load, POLL_MS)
    return () => {
      window.clearInterval(id)
      ctrl.abort()
    }
  }, [])

  return state
}

const torontoDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' })

/** Consecutive days (ending today or yesterday) on which `name` shows up in the recent completions. */
export function streakFor(name: string, recent: RecentCompletion[], now = new Date()): number {
  const days = new Set(recent.filter((r) => r.name === name).map((r) => torontoDay(new Date(r.at))))
  const cursor = new Date(now)
  if (!days.has(torontoDay(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(torontoDay(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' })

export function timeAgo(iso: string, now = Date.now()): string {
  const mins = Math.round((new Date(iso).getTime() - now) / 60_000)
  if (Math.abs(mins) < 60) return mins === 0 ? 'just now' : rtf.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}
