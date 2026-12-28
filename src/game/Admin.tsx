'use client'
import { useCallback, useEffect, useState } from 'react'
import { call, configured, signedOut, type Art } from './client'
import SignIn from './SignIn'
import css from './panel.module.css'

type Painted = { id: string; wall: string; art: Art; hidden: boolean; by: string; reports: string[] }
const walls = { 'wall-gate': 'Main gate', 'wall-east': 'East wall', 'wall-court': 'Basketball court', 'wall-block-a': 'Block A' }
export type AdminData = {
  owner: boolean
  approval: boolean
  players: {
    id: string
    name: string
    email: string
    google?: string | null
    level: number
    points: number
    tokens: number
    status: 'active' | 'pending' | 'kicked' | 'banned'
    reason: string
    online: boolean
    admin: boolean
    self: boolean
    mismatch: boolean
  }[]
  graffiti: Painted[]
  log: { at: string; action: string; target: string; reason: string; by: string }[]
}
type Ask = 'kick' | 'ban' | 'rename' | 'erase'
const asks: Record<Ask, [title: string, label: string, button: string]> = {
  kick: ['Kick', 'Reason, shown to the player', 'Kick for 15 minutes'],
  ban: ['Ban', 'Reason, shown to the player', 'Ban'],
  rename: ['Correct the name of', 'Real name', 'Save name'],
  erase: ['Erase', 'This deletes their account and everything they did, and cannot be undone. Type their name to confirm.', 'Erase for good'],
}
const words = { pending: 'Waiting for approval', kicked: 'Kicked', banned: 'Banned' }
const time = (s: string) =>
  new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** inside: shown as a tab of the dashboard, which brings the page frame and heading. */
export default function Admin({ inside = false }: { inside?: boolean }) {
  const [data, set] = useState<AdminData>(),
    [search, find] = useState(''),
    [error, fail] = useState(''),
    [ask, choose] = useState<{ id: string; name: string; action: Ask; wrong?: string }>(),
    [reason, write] = useState(''),
    [wall, pick] = useState(''),
    [drawings, show] = useState<Painted[]>([])
  const load = useCallback(async () => {
    try {
      set(await call<AdminData>('admin', { search }))
      fail('')
    } catch (e) {
      fail((e as Error).message)
    }
  }, [search])
  useEffect(() => {
    const first = setTimeout(load, 250),
      id = setInterval(load, 15000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [load])
  async function act(name: string, args: Record<string, unknown>) {
    try {
      await call(name, args)
      await load()
      return ''
    } catch (e) {
      fail((e as Error).message)
      return (e as Error).message
    }
  }
  async function look(id: string) {
    pick(id)
    show([])
    if (!id) return
    try {
      show(await call<Painted[]>('admin_wall', { wall: id }))
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const drawing = (g: Painted) => (
    <div key={g.id} className={css.row} style={{ marginBottom: 14 }}>
      <svg className={css.art} viewBox="0 0 200 100" preserveAspectRatio="none">
        {g.art.strokes.map((s, i) => (
          <polyline
            key={i}
            points={s.points.map(([u, v]) => u * 200 + ',' + (1 - v) * 100).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth={s.size * 100}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div>
        By {g.by}
        {g.hidden && ', hidden for now'}
        <div className={css.quiet}>{g.reports.filter(Boolean).join('; ')}</div>
      </div>
      {[false, true].slice(0, g.reports.length ? 2 : 1).map((keep) => (
        <button
          key={String(keep)}
          onClick={async () => {
            await act('admin_graffiti', { id: g.id, keep })
            if (wall) await look(wall)
          }}
        >
          {keep ? 'Keep it' : 'Clean it'}
        </button>
      ))}
    </div>
  )
  const player = (id: string, action: string, why = '') =>
    act('admin_player', { player: id, action, reason: why })
  const Frame = inside ? 'div' : 'main'
  const frame = inside ? undefined : css.page
  if (!configured) return <Frame className={frame}>Player accounts are not set up yet.</Frame>
  if (error === signedOut) return <SignIn onDone={load} />
  return (
    <Frame className={frame}>
      {!inside && <h1>Game admin</h1>}
      {error && <p className={css.warn}>{error}</p>}
      {data && (
        <>
          <label className={css.row}>
            <input
              type="checkbox"
              checked={data.approval}
              onChange={(e) => act('admin_approval', { needed: e.target.checked })}
            />
            New players need an admin&apos;s approval before they can play
          </label>
          <h2>Players</h2>
          <input
            className={css.field}
            type="search"
            aria-label="Search players"
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          <div className={css.scroll}>
            <table className={css.table + ' ' + css.wide}>
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Status</th>
                  <th className={css.num}>Level</th>
                  <th className={css.num}>Points</th>
                  <th className={css.num}>Tokens</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.players.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.name}
                      {p.admin && ' (admin)'}
                      <div className={css.quiet}>{p.email}</div>
                      {p.google && p.google !== p.name && <div className={css.quiet}>Google name: {p.google}</div>}
                      {p.mismatch && (
                        <div className={css.warn}>Balance was changed by hand in the database</div>
                      )}
                    </td>
                    <td>
                      {p.status === 'active' ? (p.online ? 'Playing now' : 'Allowed') : words[p.status]}
                      {p.reason && <div className={css.quiet}>{p.reason}</div>}
                    </td>
                    <td className={css.num}>{p.level}</td>
                    <td className={css.num}>{p.points}</td>
                    <td className={css.num}>{p.tokens}</td>
                    <td>
                      <div className={css.row}>
                        {!p.admin && p.status !== 'active' && (
                          <button onClick={() => player(p.id, 'allow')}>Let in</button>
                        )}
                        {!p.admin &&
                          (['kick', 'ban'] as const)
                            .filter((a) => (a === 'kick' ? p.status === 'active' : p.status !== 'banned'))
                            .map((action) => (
                              <button
                                key={action}
                                onClick={() => {
                                  write('')
                                  choose({ id: p.id, name: p.name, action })
                                }}
                              >
                                {action === 'kick' ? 'Kick for 15 min' : 'Ban'}
                              </button>
                            ))}
                        <button
                          onClick={() => {
                            write(p.name)
                            choose({ id: p.id, name: p.name, action: 'rename' })
                          }}
                        >
                          Correct name
                        </button>
                        {data.owner && !p.self && !p.admin && (
                          <button
                            onClick={() => {
                              write('')
                              choose({ id: p.id, name: p.name, action: 'erase' })
                            }}
                          >
                            Erase
                          </button>
                        )}
                        {data.owner && !p.self && p.status === 'active' && (
                          <button onClick={() => player(p.id, p.admin ? 'remove admin' : 'make admin')}>
                            {p.admin ? 'Remove admin' : 'Make admin'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.players.length && <p className={css.quiet}>No players found.</p>}
          <h2>Reported graffiti</h2>
          {!data.graffiti.length && <p className={css.quiet}>Nothing reported.</p>}
          {data.graffiti.map(drawing)}
          <h2>All graffiti</h2>
          <select className={css.field} aria-label="Wall" value={wall} onChange={(e) => look(e.target.value)}>
            <option value="">Choose a wall</option>
            {Object.entries(walls).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          {wall && !drawings.length && <p className={css.quiet}>This wall is clean.</p>}
          {drawings.map(drawing)}
          <h2>Admin history</h2>
          {data.log.map((l) => (
            <p key={l.at + l.action}>
              {l.by}: {l.action} {l.target} {l.reason && '(' + l.reason + ')'}{' '}
              <span className={css.quiet}>{time(l.at)}</span>
            </p>
          ))}
        </>
      )}
      {ask && (
        <div className={css.back}>
          <form
            className={css.panel}
            style={{ maxWidth: 420 }}
            onSubmit={async (e) => {
              e.preventDefault()
              let wrong = ''
              if (ask.action === 'rename' || ask.action === 'erase')
                wrong = await act('admin_' + ask.action, { player: ask.id, name: reason })
              else wrong = await player(ask.id, ask.action, reason)
              choose(wrong ? { ...ask, wrong } : undefined)
            }}
          >
            <h1>
              {asks[ask.action][0]} {ask.name}
            </h1>
            <label>
              {asks[ask.action][1]}
              <input className={css.field} required maxLength={300} autoFocus value={reason} onChange={(e) => write(e.target.value)} />
            </label>
            {ask.wrong && <p className={css.warn}>{ask.wrong}</p>}
            <div className={css.row}>
              <button className={css.main}>{asks[ask.action][2]}</button>
              <button type="button" onClick={() => choose(undefined)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </Frame>
  )
}
