import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { GroupScreen } from './GroupScreen'
import { useAction } from './useAction'

type Screen = { kind: 'name' } | { kind: 'choose-group'; inviteCode?: string } | { kind: 'group'; groupId: string }

function screenFor(session: Session | null, params: URLSearchParams): Screen {
  if (!session) return { kind: 'name' }
  const groupId = params.get('g')
  if (groupId) return { kind: 'group', groupId }
  return { kind: 'choose-group', inviteCode: params.get('code') ?? undefined }
}

type Go = (params: Record<string, string>, opts?: { replace?: boolean }) => void

function useUrlParams(): [URLSearchParams, Go] {
  const [search, setSearch] = useState(window.location.search)
  useEffect(() => {
    const sync = () => setSearch(window.location.search)
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  const go = useCallback<Go>((params, opts) => {
    const query = new URLSearchParams(params).toString()
    const url = query ? `?${query}` : window.location.pathname
    if (opts?.replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    setSearch(window.location.search)
  }, [])
  return [new URLSearchParams(search), go]
}

export function App() {
  // undefined = still restoring the session from storage
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [params, go] = useUrlParams()

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <main className="shell center" aria-busy="true" />

  const screen = screenFor(session, params)
  switch (screen.kind) {
    case 'name':
      return <NameScreen invited={params.has('code')} />
    case 'choose-group':
      return <ChooseGroupScreen inviteCode={screen.inviteCode} go={go} />
    case 'group':
      return <GroupScreen key={screen.groupId} groupId={screen.groupId} me={session!.user.id} onLeave={() => go({})} />
  }
}

function NameScreen({ invited }: { invited: boolean }) {
  const [name, setName] = useState('')
  const { run, busy, error } = useAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void run(() => supabase.auth.signInAnonymously({ options: { data: { display_name: name.trim() } } }))
  }

  return (
    <main className="shell center">
      <h1 className="logo">Fear List</h1>
      <p className="tagline">
        {invited ? "You've been invited. " : ''}You list what you're avoiding. Your friends pick which one you do today.
      </p>
      <form className="card stack" onSubmit={submit}>
        <label className="field">
          <span>Your name</span>
          <input autoFocus required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Kurt" />
        </label>
        <button className="btn primary" disabled={busy || !name.trim()}>
          {busy ? 'Joining…' : "Let's go"}
        </button>
        {error && <p className="error">{error}</p>}
      </form>
    </main>
  )
}

function ChooseGroupScreen({ inviteCode, go }: { inviteCode?: string; go: Go }) {
  const [groupName, setGroupName] = useState('')
  const [code, setCode] = useState(inviteCode ?? '')
  const [mine, setMine] = useState<{ id: string; name: string }[]>([])
  const create = useAction()
  const join = useAction()

  const joinWith = useCallback(
    (value: string) =>
      join.run(async () => {
        const res = await supabase.rpc('join_group', { p_code: value })
        if (!res.error) go({ g: res.data }, { replace: true })
        return res
      }),
    [join.run, go],
  )

  // An invite link joins on arrival, once.
  const autoJoined = useRef(false)
  useEffect(() => {
    if (!inviteCode || autoJoined.current) return
    autoJoined.current = true
    void joinWith(inviteCode)
  }, [inviteCode, joinWith])

  useEffect(() => {
    void supabase
      .from('groups')
      .select('id, name')
      .order('created_at', { ascending: false })
      .then(({ data }) => setMine(data ?? []))
  }, [])

  const submitCreate = (e: FormEvent) => {
    e.preventDefault()
    void create.run(async () => {
      const res = await supabase.rpc('create_group', { p_name: groupName.trim() })
      if (!res.error) go({ g: res.data.id })
      return res
    })
  }

  const submitJoin = (e: FormEvent) => {
    e.preventDefault()
    void joinWith(code)
  }

  return (
    <main className="shell center">
      <h1 className="logo">Fear List</h1>
      {inviteCode && join.busy && <p className="tagline">Joining {inviteCode.toUpperCase()}…</p>}

      {mine.length > 0 && (
        <section className="card stack">
          <h2>Your groups</h2>
          {mine.map((g) => (
            <button key={g.id} className="btn ghost" onClick={() => go({ g: g.id })}>
              {g.name}
            </button>
          ))}
        </section>
      )}

      <form className="card stack" onSubmit={submitJoin}>
        <h2>Join with code</h2>
        <input
          aria-label="Invite code"
          className="code-input"
          required
          maxLength={12}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ABC234"
        />
        <button className="btn primary" disabled={join.busy || !code.trim()}>
          {join.busy ? 'Joining…' : 'Join'}
        </button>
        {join.error && <p className="error">{join.error}</p>}
      </form>

      <form className="card stack" onSubmit={submitCreate}>
        <h2>Create a group</h2>
        <input
          aria-label="Group name"
          required
          maxLength={60}
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="Grindset"
        />
        <button className="btn" disabled={create.busy || !groupName.trim()}>
          {create.busy ? 'Creating…' : 'Create'}
        </button>
        {create.error && <p className="error">{create.error}</p>}
      </form>
    </main>
  )
}
