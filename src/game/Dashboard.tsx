'use client'
import { useCallback, useEffect, useState } from 'react'
import Admin, { type AdminData } from './Admin'
import { call, configured, signedOut } from './client'
import SignIn from './SignIn'
import { Facts } from './Hub'
import { settings, span, type Post, type Setting } from './social'
import css from './panel.module.css'
import hub from './hub.module.css'

type DeskPost = Post & { author: string; people: string[] }
type Desk = {
  admin: boolean
  groups: { id: string; name: string; kind: Post['from'] }[]
  venues: { id: string; name: string; level: number; built: boolean }[]
  posts: DeskPost[]
  posters: { player: string; name: string; group: string; groupName: string }[]
  reports: { player: string; name: string; status: string; reports: { by: string; reason: string; at: number }[] }[]
}
type Act = (name: string, args: Record<string, unknown>) => Promise<boolean>
type Tab = 'posts' | 'posters' | 'reports' | 'players'

/** The one page for running the game: admins get every tab, club and department posters get the first. */
export default function Dashboard() {
  const [desk, set] = useState<Desk>(),
    [error, fail] = useState(''),
    [tab, turn] = useState<Tab>('posts')
  const load = useCallback(async () => {
    try {
      set(await call<Desk>('desk'))
      fail('')
    } catch (e) {
      const text = (e as Error).message
      // Keep what is on screen through a dropped connection, but not after losing access.
      if (!text.startsWith('Could not reach')) set(undefined)
      fail(text)
    }
  }, [])
  useEffect(() => {
    void load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])
  const act: Act = async (name, args) => {
    try {
      await call(name, args)
      await load()
      return true
    } catch (e) {
      const text = (e as Error).message
      await load()
      fail(text)
      return false
    }
  }
  if (!configured) return <main className={css.page}>Player accounts are not set up yet.</main>
  if (error === signedOut) return <SignIn onDone={load} />
  const waiting = desk?.posts.filter((p) => p.state === 'waiting' && p.ends > Date.now()).length || 0
  const tabs: [Tab, string][] = [
    ['posts', 'Events and notices' + (desk?.admin && waiting ? ' (' + waiting + ' to approve)' : '')],
    ['posters', 'Who can post'],
    ['reports', 'Reported people' + (desk?.reports.length ? ' (' + desk.reports.length + ')' : '')],
    ['players', 'Players and graffiti'],
  ]
  return (
    <main className={css.page}>
      <h1>Campus dashboard</h1>
      {error && <p className={css.warn} role="alert">{error}</p>}
      {!desk && !error && <p className={css.quiet}>Loading…</p>}
      {desk?.admin && (
        <div className={hub.tabs} role="tablist">
          {tabs.map(([id, name]) => (
            <button key={id} role="tab" className={hub.tab} aria-selected={tab === id} onClick={() => turn(id)}>
              {name}
            </button>
          ))}
        </div>
      )}
      {desk && (tab === 'posts' || !desk.admin) && <Posts desk={desk} act={act} />}
      {desk?.admin && tab === 'posters' && <Posters desk={desk} act={act} />}
      {desk?.admin && tab === 'reports' && <Reports desk={desk} act={act} />}
      {desk?.admin && tab === 'players' && <Admin inside />}
    </main>
  )
}

function Posts({ desk, act }: { desk: Desk; act: Act }) {
  const [form, open] = useState<{ kind: Post['kind']; post?: DeskPost }>(),
    [ask, choose] = useState<{ id: string; action: 'return' | 'cancel' }>(),
    [reason, write] = useState('')
  const now = Date.now(),
    over = (p: Post) => p.ends <= now || p.state === 'cancelled'
  const sections: [string, DeskPost[]][] = [
    ['Waiting for approval', desk.posts.filter((p) => p.state === 'waiting' && !over(p))],
    ['Sent back for changes', desk.posts.filter((p) => p.state === 'returned' && !over(p))],
    ['Published', desk.posts.filter((p) => p.state === 'published' && !over(p))],
    ['Finished or cancelled', desk.posts.filter(over).reverse()],
  ]
  const club = (p: Post) => p.from === 'club'
  if (form) return <Editor desk={desk} act={act} kind={form.kind} post={form.post} done={() => open(undefined)} />
  return (
    <>
      <div className={css.row}>
        <button className={css.main} onClick={() => open({ kind: 'event' })}>
          New event
        </button>
        <button className={css.main} onClick={() => open({ kind: 'notice' })}>
          New notice
        </button>
      </div>
      {!desk.posts.length && <p className={css.quiet}>Nothing posted yet.</p>}
      {sections.map(
        ([name, list]) =>
          list.length > 0 && (
            <div key={name}>
              <h2>{name}</h2>
              {list.map((p) => (
                <div role="article" key={p.id} className={hub.item}>
                  <h3>{p.title}</h3>
                  <div className={css.quiet}>
                    {p.kind === 'event' ? 'Event' : 'Notice, shown ' + span(p)}
                    {p.pinned && ' · Important'} · Posted by {p.author}
                  </div>
                  <Facts p={p} />
                  {p.reason && (
                    <p className={css.warn}>
                      {p.state === 'cancelled' ? 'Cancelled' : 'To change'}: {p.reason}
                    </p>
                  )}
                  {p.kind === 'event' && p.state !== 'waiting' && p.state !== 'returned' && (
                    <details>
                      <summary>
                        {p.going} going{p.capacity ? ' of ' + p.capacity : ''}
                        {p.waitlist > 0 && ', ' + p.waitlist + ' waiting'}
                      </summary>
                      <ol>
                        {p.people.map((n, i) => (
                          <li key={n}>
                            {n}
                            {p.capacity && i >= p.capacity ? ' (waitlist)' : ''}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                  {!over(p) && (
                    <div className={hub.actions}>
                      {desk.admin && p.state === 'waiting' && (
                        <>
                          <button
                            className={css.main}
                            onClick={() => act('post_state', { id: p.id, action: 'publish', seen: p.changed })}
                          >
                            Publish
                          </button>
                          <button
                            onClick={() => {
                              write('')
                              choose({ id: p.id, action: 'return' })
                            }}
                          >
                            Send back
                          </button>
                        </>
                      )}
                      {(desk.admin || p.state !== 'published' || !club(p)) && (
                        <button onClick={() => open({ kind: p.kind, post: p })}>Edit</button>
                      )}
                      <button
                        onClick={() => {
                          write('')
                          choose({ id: p.id, action: 'cancel' })
                        }}
                      >
                        {p.kind === 'event' ? 'Cancel event' : 'Take down'}
                      </button>
                    </div>
                  )}
                  {ask?.id === p.id && (
                    <form
                      className={hub.form}
                      onSubmit={async (e) => {
                        e.preventDefault()
                        if (await act('post_state', { id: p.id, action: ask.action, reason, seen: p.changed })) choose(undefined)
                      }}
                    >
                      <label>
                        {ask.action === 'return'
                          ? 'What should they change?'
                          : p.kind === 'event'
                            ? 'Reason, shown to everyone who signed up'
                            : 'Reason (optional)'}
                        <input
                          className={css.field}
                          autoFocus
                          maxLength={300}
                          required={ask.action === 'return' || (p.kind === 'event' && p.state === 'published')}
                          value={reason}
                          onChange={(e) => write(e.target.value)}
                        />
                      </label>
                      <div className={css.row}>
                        <button className={css.main}>
                          {ask.action === 'return' ? 'Send back' : p.kind === 'event' ? 'Cancel this event' : 'Take it down'}
                        </button>
                        <button type="button" onClick={() => choose(undefined)}>
                          Keep it as it is
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          ),
      )}
    </>
  )
}

// The date fields work in the viewer's own time zone.
const field = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
function Editor({ desk, act, kind, post, done }: { desk: Desk; act: Act; kind: Post['kind']; post?: DeskPost; done: () => void }) {
  const [v, set] = useState(() => {
      const next = Math.ceil(Date.now() / 3600000) * 3600000
      return {
        group: post?.group || desk.groups[0]?.id || '',
        title: post?.title || '',
        body: post?.body || '',
        link: post?.link || '',
        starts: field(post?.starts ?? (kind === 'event' ? next + 86400000 : Date.now())),
        ends: field(post?.ends ?? (kind === 'event' ? next + 90000000 : Date.now() + 7 * 86400000)),
        place: (post?.place || 'ground') as string,
        setting: post?.setting || ('game' as Setting),
        capacity: post?.capacity ? String(post.capacity) : '',
        pinned: post?.pinned || false,
      }
    }),
    [busy, wait] = useState(false)
  const group = desk.groups.find((g) => g.id === v.group),
    venue = desk.venues.find((p) => p.id === v.place),
    event = kind === 'event'
  const text = (k: 'title' | 'link' | 'starts' | 'ends' | 'capacity') => ({
    className: css.field,
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ ...v, [k]: e.target.value }),
  })
  return (
    <form
      className={hub.form}
      onSubmit={async (e) => {
        e.preventDefault()
        wait(true)
        const ok = await act('post', {
          id: post?.id ?? null,
          post: {
            kind,
            group: v.group,
            title: v.title,
            body: v.body,
            link: v.link,
            // An untouched time keeps its seconds, so editing words does not move it.
            starts: post && v.starts === field(post.starts) ? post.starts : new Date(v.starts).getTime(),
            ends: post && v.ends === field(post.ends) ? post.ends : new Date(v.ends).getTime(),
            pinned: v.pinned,
            ...(event ? { place: v.place, setting: v.setting, capacity: v.capacity ? Number(v.capacity) : null } : {}),
          },
        })
        wait(false)
        if (ok) done()
      }}
    >
      <h2>
        {post ? 'Edit' : 'New'} {kind}
      </h2>
      <label>
        From
        <select className={css.field} value={v.group} onChange={(e) => set({ ...v, group: e.target.value })}>
          {(['college', 'department', 'club'] as const).map((k) => {
            const list = desk.groups.filter((g) => g.kind === k)
            return (
              list.length > 0 && (
                <optgroup key={k} label={{ college: 'College', department: 'Departments', club: 'Clubs' }[k]}>
                  {list.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </optgroup>
              )
            )
          })}
        </select>
      </label>
      <label>
        Title
        <input {...text('title')} required minLength={3} maxLength={80} />
      </label>
      <label>
        Details
        <textarea className={css.field} rows={6} maxLength={2000} value={v.body} onChange={(e) => set({ ...v, body: e.target.value })} />
      </label>
      <div className={hub.two}>
        <label>
          {event ? 'Starts' : 'Show from'}
          <input {...text('starts')} type="datetime-local" required />
        </label>
        <label>
          {event ? 'Ends' : 'Show until'}
          <input {...text('ends')} type="datetime-local" required />
        </label>
      </div>
      {event && (
        <>
          <div className={hub.two}>
            <label>
              Where
              <select className={css.field} value={v.place} onChange={(e) => set({ ...v, place: e.target.value })}>
                {desk.venues.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              It happens
              <select className={css.field} value={v.setting} onChange={(e) => set({ ...v, setting: e.target.value as Setting })}>
                {Object.entries(settings).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {venue && v.setting !== 'college' && !venue.built && (
            <p className={css.warn}>{venue.name} is not in the game yet. Choose another place, or hold it at the real college.</p>
          )}
          {venue && v.setting !== 'college' && venue.level > 1 && (
            <p className={css.warn}>Players need level {venue.level} to enter this place, so newer players can&apos;t come.</p>
          )}
          <label>
            Number of places, or empty for no limit
            <input {...text('capacity')} type="number" min={1} max={5000} step={1} />
          </label>
        </>
      )}
      <label>
        Link (optional)
        <input {...text('link')} type="url" maxLength={300} placeholder="https://" />
      </label>
      {desk.admin && (
        <label className={css.row} style={{ marginBottom: 12 }}>
          <input type="checkbox" checked={v.pinned} onChange={(e) => set({ ...v, pinned: e.target.checked })} />
          Important: keep at the top of the list and the notice boards
        </label>
      )}
      <div className={css.row}>
        <button className={css.main} disabled={busy}>
          {post ? 'Save changes' : desk.admin || group?.kind !== 'club' ? 'Publish' : 'Send for approval'}
        </button>
        <button type="button" onClick={done}>
          Cancel
        </button>
      </div>
      {!desk.admin && group?.kind === 'club' && <p className={css.quiet}>An admin checks club posts before players see them.</p>}
    </form>
  )
}

function Posters({ desk, act }: { desk: Desk; act: Act }) {
  const [search, find] = useState(''),
    [players, set] = useState<AdminData['players']>([]),
    [who, pick] = useState(''),
    [grp, choose] = useState(''),
    [log, tell] = useState<{ at: number; action: string; target: string; reason: string; by: string }[]>([])
  useEffect(() => {
    call<typeof log>('admin_post_log').then(tell, () => {})
  }, [])
  useEffect(() => {
    let live = true
    const id = setTimeout(
      () =>
        call<AdminData>('admin', { search }).then(
          (d) => live && set(d.players.filter((p) => p.status === 'active')),
          () => {},
        ),
      250,
    )
    return () => {
      live = false
      clearTimeout(id)
    }
  }, [search])
  return (
    <>
      <p>
        Club posts wait for an admin. Department and college posts go out at once, so give those only to staff you trust. People have to join
        the game before you can add them.
      </p>
      <form
        className={hub.form}
        onSubmit={async (e) => {
          e.preventDefault()
          if (await act('admin_poster', { player: who, grp, allow: true })) pick('')
        }}
      >
        <label>
          Find a player
          <input
            className={css.field}
            type="search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => {
              find(e.target.value)
              pick('')
            }}
          />
        </label>
        <div className={hub.two}>
          <label>
            Player
            <select className={css.field} required value={who} onChange={(e) => pick(e.target.value)}>
              <option value="">Choose a player</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
          </label>
          <label>
            Can post for
            <select className={css.field} required value={grp} onChange={(e) => choose(e.target.value)}>
              <option value="">Choose a club or department</option>
              {desk.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className={css.main}>Let them post</button>
      </form>
      <h2>People who can post</h2>
      {!desk.posters.length && <p className={css.quiet}>Only admins so far.</p>}
      {desk.posters.map((p) => (
        <div key={p.player + p.group} className={hub.item + ' ' + css.row}>
          <span>
            {p.name}, for {p.groupName}
          </span>
          <button onClick={() => act('admin_poster', { player: p.player, grp: p.group, allow: false })}>Remove</button>
        </div>
      ))}
      <h2>What they posted lately</h2>
      {!log.length && <p className={css.quiet}>Nothing yet.</p>}
      {log.map((l) => (
        <p key={l.by + l.action + l.target}>
          {l.by}: {l.action} {l.target} {l.reason && '(' + l.reason + ')'}{' '}
          <span className={css.quiet}>{new Date(l.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
        </p>
      ))}
    </>
  )
}

function Reports({ desk, act }: { desk: Desk; act: Act }) {
  if (!desk.reports.length) return <p className={css.quiet}>Nobody has been reported.</p>
  return (
    <>
      <p>To kick or ban someone, find them under Players and graffiti.</p>
      {desk.reports.map((p) => (
        <div role="article" key={p.player} className={hub.item}>
          <h3>
            {p.name}
            {p.status === 'banned' && ' (banned)'}
          </h3>
          {p.reports.map((r) => (
            <p key={r.by}>
              {r.reason} <span className={css.quiet}>Reported by {r.by}</span>
            </p>
          ))}
          <button onClick={() => act('admin_reports_done', { player: p.player })}>Close these reports</button>
        </div>
      ))}
    </>
  )
}
