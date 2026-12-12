import { useState } from 'react'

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

import snapshot from './showcase-snapshot.json'

// A snapshot of the demo crew's activity, taken 2026-12-12 when the game database was retired.
// Timestamps move forward with the clock so "2 hr ago" stays true on any day.
const TAKEN_AT = Date.parse('2026-12-12T03:52:14Z')

/** The demo crew's showcase, from the saved snapshot. */
export function useShowcase(): ShowcaseState {
  const [data] = useState<Showcase>(() => {
    const shift = Date.now() - TAKEN_AT
    const raw = snapshot as Showcase
    return { ...raw, recent: raw.recent.map((r) => ({ ...r, at: new Date(Date.parse(r.at) + shift).toISOString() })) }
  })
  return { status: 'ready', data, stale: false }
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
