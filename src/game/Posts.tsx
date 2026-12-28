'use client'
import { useEffect, useState } from 'react'
import { Facts } from './Hub'
import { settings, span, type Desk, type DeskPost, type Post, type Setting } from './social'
import css from './panel.module.css'
import hub from './hub.module.css'

/** Runs a change and reloads. True when it worked; otherwise the reason is in error. */
export type Act = (name: string, args: Record<string, unknown>) => Promise<boolean>

/** Events and notices, for whoever may post them: every group in desk, on the dashboard or at one club's stall. */
export default function Posts({
  desk,
  act,
  error,
  onUnsaved,
}: {
  desk: Desk
  act: Act
  error: string
  onUnsaved?: (unsaved: boolean) => void
}) {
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
  const locked = (p: Post) => !desk.admin && p.state === 'published' && p.from === 'club' && desk.clubApproval
  if (form)
    return (
      <Editor
        desk={desk}
        act={act}
        kind={form.kind}
        post={form.post}
        error={error}
        onUnsaved={onUnsaved}
        done={() => open(undefined)}
      />
    )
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
              <h2 className={hub.section}>{name}</h2>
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
                  {p.kind === 'event' && p.state !== 'waiting' && p.state !== 'returned' && <Signups p={p} act={act} />}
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
                      {!locked(p) && <button onClick={() => open({ kind: p.kind, post: p })}>Edit</button>}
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
                        if (await act('post_state', { id: p.id, action: ask.action, reason, seen: p.changed }))
                          choose(undefined)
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
                          {ask.action === 'return'
                            ? 'Send back'
                            : p.kind === 'event'
                              ? 'Cancel this event'
                              : 'Take it down'}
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

function Signups({ p, act }: { p: DeskPost; act: Act }) {
  const over = p.ends <= Date.now(),
    started = p.starts <= Date.now()
  return (
    <details>
      <summary>
        Sign-ups: {p.going} going{p.capacity ? ' of ' + p.capacity : ''}
        {p.waitlist > 0 && ', ' + p.waitlist + ' waiting'}
        {p.closed && ', closed'}
      </summary>
      {!over && p.state === 'published' && (
        <p>
          <button onClick={() => act('post_signups', { id: p.id, open: p.closed })}>
            {p.closed ? 'Open sign-ups' : 'Close sign-ups'}
          </button>
        </p>
      )}
      {!p.signups.length && <p className={css.quiet}>Nobody has signed up yet.</p>}
      {p.signups.map((s) => (
        <div key={s.id} className={hub.line}>
          <span>
            {s.name}
            {s.waiting && ' (waitlist)'}{' '}
            <span className={css.quiet}>{[s.department, s.year].filter(Boolean).join(', ')}</span>
          </span>
          <span className={css.row}>
            {started && (
              <label className={css.row}>
                <input
                  type="checkbox"
                  checked={s.came}
                  onChange={(e) =>
                    act('signup', { post: p.id, player: s.id, action: e.target.checked ? 'came' : 'not came' })
                  }
                />
                Came
              </label>
            )}
            {!over && (
              <button
                aria-label={'Take ' + s.name + ' off'}
                onClick={() => act('signup', { post: p.id, player: s.id, action: 'remove' })}
              >
                Take off
              </button>
            )}
          </span>
        </div>
      ))}
      {p.turnedAway.length > 0 && <p className={css.quiet}>Taken off, and can&apos;t sign up again:</p>}
      {p.turnedAway.map((s) => (
        <div key={s.id} className={hub.line}>
          <span>{s.name}</span>
          <button
            aria-label={'Let ' + s.name + ' back in'}
            onClick={() => act('signup', { post: p.id, player: s.id, action: 'allow' })}
          >
            Let back in
          </button>
        </div>
      ))}
    </details>
  )
}

// The date fields work in the viewer's own time zone.
const field = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
function Editor({
  desk,
  act,
  kind,
  post,
  error,
  onUnsaved,
  done,
}: {
  desk: Desk
  act: Act
  kind: Post['kind']
  post?: DeskPost
  error: string
  onUnsaved?: (unsaved: boolean) => void
  done: () => void
}) {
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
    [first] = useState(v),
    [busy, wait] = useState(false)
  const unsaved = JSON.stringify(v) !== JSON.stringify(first)
  useEffect(() => {
    onUnsaved?.(unsaved)
    return () => onUnsaved?.(false)
  }, [unsaved, onUnsaved])
  const group = desk.groups.find((g) => g.id === v.group),
    venue = desk.venues.find((p) => p.id === v.place),
    event = kind === 'event',
    waits = !desk.admin && desk.clubApproval && group?.kind === 'club'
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
      {desk.groups.length > 1 && (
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
      )}
      <label>
        Title
        <input {...text('title')} required minLength={3} maxLength={80} />
      </label>
      <label>
        Details
        <textarea
          className={css.field}
          rows={6}
          maxLength={2000}
          value={v.body}
          onChange={(e) => set({ ...v, body: e.target.value })}
        />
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
              <select
                className={css.field}
                value={v.setting}
                onChange={(e) => set({ ...v, setting: e.target.value as Setting })}
              >
                {Object.entries(settings).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {venue && v.setting !== 'college' && !venue.built && (
            <p className={css.warn}>
              {venue.name} is not in the game yet. Choose another place, or hold it at the real college.
            </p>
          )}
          {venue && v.setting !== 'college' && venue.level > 1 && (
            <p className={css.warn}>
              Players need level {venue.level} to enter this place, so newer players can&apos;t come.
            </p>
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
      {!desk.admin && post?.pinned && (
        <p className={css.quiet}>An admin pinned this. Changing its title, details or link takes the pin off.</p>
      )}
      {error && <p className={css.warn}>{error}</p>}
      <div className={css.row}>
        <button className={css.main} disabled={busy}>
          {post ? 'Save changes' : waits ? 'Send for approval' : 'Publish'}
        </button>
        <button type="button" onClick={done}>
          Cancel
        </button>
      </div>
      {waits && <p className={css.quiet}>An admin checks club posts before players see them.</p>}
    </form>
  )
}
