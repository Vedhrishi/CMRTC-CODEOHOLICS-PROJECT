import { useState } from 'react'
import { UI, Row, nameOf, eventLabel } from './ui'
import { date, passCSV } from './model'
import { cloud } from './client'
import { groups } from './catalogue'
type Value = string | number | boolean
type Fields = Record<string, Value>
const ist = (n: number) => new Date(n + 19800000).toISOString().slice(0, 16)
const labels: Record<string, string> = {
  start: 'Start (IST)',
  end: 'End (IST)',
  opens: 'Registration opens (IST)',
  deadline: 'Deadline (IST)',
  banner: 'Drone text',
  poster: 'Poster URL',
  meeting: 'Meeting URL',
  eligibility: 'Eligibility · All, status, year or department',
  link: 'Consented HTTPS link',
  featured: 'Show on drone',
  club: 'Host club',
  event: 'Linked event',
  text: 'Notice text',
}
function Form({
  initial,
  choices = {},
  submit,
  preview,
}: {
  initial: Fields
  choices?: Record<string, string[][]>
  submit: (data: Fields) => void
  preview?: (d: Fields) => React.ReactNode
}) {
  const [d, set] = useState(initial)
  const [upload, message] = useState('')
  async function sendPoster(file?: File) {
    if (!file || !cloud) return
    if (file.type !== 'image/png' || file.size > 2097152) {
      message('Use a PNG under 2 MB.')
      return
    }
    message('Uploading…')
    try {
      const token = (await cloud.auth.getSession()).data.session?.access_token
      const res = await fetch('/api/poster?club=' + encodeURIComponent(String(d.club)), {
        method: 'POST',
        body: file,
        headers: { 'Content-Type': 'image/png', Authorization: 'Bearer ' + token },
      })
      const data = await res.json()
      if (!data.path) throw Error()
      set((prev) => ({ ...prev, poster: data.path }))
      message('Poster uploaded. Save the event to attach it.')
    } catch {
      message('Upload failed. Check permissions and file format.')
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit(d)
      }}
    >
      {Object.keys(initial).map((k) => {
        const time = ['start', 'end', 'opens', 'deadline'].includes(k),
          value = d[k]
        const update = (s: string) =>
          set({
            ...d,
            [k]: time ? Date.parse(s + ':00+05:30') : typeof value === 'number' ? Number(s) : s,
          })
        return (
          <label key={k}>
            {labels[k] || k[0].toUpperCase() + k.slice(1)}
            {choices[k] ? (
              <select value={String(value)} onChange={(e) => update(e.target.value)}>
                {choices[k].map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            ) : typeof value === 'boolean' ? (
              <input type="checkbox" checked={value} onChange={() => set({ ...d, [k]: !value })} />
            ) : ['description', 'agenda', 'project', 'focus', 'announcement'].includes(k) ? (
              <textarea value={value} onChange={(e) => update(e.target.value)} />
            ) : (
              <input
                type={
                  time
                    ? 'datetime-local'
                    : typeof value === 'number'
                      ? 'number'
                      : ['poster', 'meeting', 'link'].includes(k)
                        ? 'url'
                        : 'text'
                }
                maxLength={['banner', 'text'].includes(k) ? 48 : 100}
                required={
                  time || ['name', 'title', 'banner', 'category', 'role', 'capacity'].includes(k)
                }
                value={time ? (Number.isFinite(value) ? ist(+value) : '') : value}
                onChange={(e) => update(e.target.value)}
              />
            )}
          </label>
        )
      })}
      {cloud && 'poster' in d && (
        <label>
          Or upload a PNG poster
          <input type="file" accept="image/png" onChange={(e) => void sendPoster(e.target.files?.[0])} />
          <small>{upload}</small>
        </label>
      )}
      {preview?.(d)}
      <button className="primary">Save</button>
    </form>
  )
}
const pick = (fields: Fields, item?: object) =>
  Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, (item as Fields)?.[k] ?? v]))
export default function Management(ui: UI & { admin: boolean }) {
  const { v, go, run, admin, tell } = ui
  const [tab, choose] = useState(admin ? 'Applications' : 'Events'),
    [query, filter] = useState(''),
    [page, paginate] = useState(0),
    [edit, select] = useState(''),
    [state, status] = useState(''),
    [host, byClub] = useState(''),
    [day, byDate] = useState('')
  if (!v.admin && (admin || !v.lead.length))
    return (
      <>
        <p>Restricted to authorised {admin ? 'administrators' : 'organisers'}.</p>
        <button onClick={() => go('Account')}>Account</button>
      </>
    )
  const clubs = v.clubs.filter((c) => v.admin || v.lead.includes(c.id)),
    events = v.events.filter((e) => clubs.some((c) => c.id === e.club))
  const club = clubs.find((c) => c.id === edit),
    event = events.find((e) => e.id === edit),
    member = v.applications.find((m) => m.id === edit)
  const tabs = admin
    ? [
        'Applications',
        'Events',
        'Attendance',
        'Clubs',
        'Leads',
        'Venues',
        'Notices',
        'Credits',
        'Reports',
        'Audit',
      ]
    : ['Events', 'Attendance', 'Clubs']
  const t = Date.now(),
    h = 3600000
  const opts = (xs: string[]) => xs.map((x) => [x, x])
  const eventFields = {
    title: '',
    banner: '',
    club: clubs[0]?.id || '',
    collaborators: '',
    description: '',
    category: 'Workshop',
    poster: '',
    venue: v.venues[0]?.id || '',
    meeting: '',
    mode: 'Hybrid',
    start: t + h * 24,
    end: t + h * 25,
    opens: t - h,
    deadline: t + h * 23,
    capacity: 40,
    eligibility: 'All',
    contact: '',
    agenda: '',
    announcement: '',
  }
  const simple =
    tab === 'Clubs'
      ? {
          op: 'club',
          fields: { name: '', group: groups[0], focus: '', project: '', link: '' },
          items: clubs,
        }
      : tab === 'Venues'
        ? { op: 'venue', fields: { name: '', capacity: 100 }, items: v.venues }
        : tab === 'Credits'
          ? { op: 'credit', fields: { name: '', role: '', link: '' }, items: v.credits }
          : {
              op: 'notice',
              fields: { event: '', text: '', featured: true, priority: 1, start: t, end: t + h * 24 },
              items: v.schedules,
            }
  const item = simple.items.find((c) => c.id === edit)
  const save = async (op: string, value: Fields) => {
    if (await run({ op, value, id: edit === 'new' ? '' : edit })) select('')
  }
  function reason(op: string, id: string, value?: string) {
    const text = prompt('Record a reason for this action')
    if (text?.trim()) void run({ op, id, value, reason: text })
  }
  const visible = events.filter(
    (e) =>
      (!host || e.club === host) &&
      (!day || ist(e.start).startsWith(day)) &&
      (!state || e.state === state) &&
      [e.title, nameOf(v, e.club)].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const totals = (rows: (typeof events)[number]['roster']) =>
    [
      rows.filter((r) => !r.wait).length + ' registered',
      rows.filter((r) => r.wait).length + ' waiting',
      rows.filter((r) => r.joined).length + ' virtual',
      rows.filter((r) => r.checked).length + ' physical',
    ].join(' · ')
  const roster = event?.roster || []
  const csv = passCSV([
    ['Name', 'Registration', 'Virtual join', 'Physical check-in'],
    ...roster.map((r) => [
      r.name,
      r.wait ? 'Waitlist' : 'Registered',
      r.joined ? date(r.joined) : '',
      r.checked ? date(r.checked) : '',
    ]),
  ])
  let rows: { id: string; title: string; sub?: string }[] = []
  if (tab === 'Applications')
    rows = v.applications
      .filter((m) => !state || m.state === state)
      .map((m) => ({ id: m.id, title: m.name, sub: m.state + ' · ' + m.roll + ' · ' + m.department }))
  else if (tab === 'Events' || tab === 'Attendance')
    rows = visible.map((e) => ({
      id: e.id,
      title: e.title,
      sub: e.state + ' · ' + date(e.start) + ' · ' + totals(e.roster),
    }))
  else if (tab === 'Reports')
    rows = v.reports.map((r) => ({
      id: r.id,
      title: r.text,
      sub: (r.resolved ? 'Resolved' : 'Open') + ' · ' + r.target,
    }))
  else if (tab === 'Audit')
    rows = v.audit.map((a) => ({
      id: a.id,
      title: a.action + ' · ' + date(a.at),
      sub: a.user + ' → ' + a.target + ' ' + a.reason,
    }))
  else if (tab === 'Leads')
    rows = clubs.map((c) => ({
      id: c.id,
      title: c.name,
      sub: v.leads.filter((l) => l.club === c.id).length + ' leads',
    }))
  else
    rows = simple.items.map((x) => ({
      id: x.id,
      title: 'name' in x ? x.name : x.text || eventLabel(v, x.event) || 'Inactive event',
      sub: 'start' in x ? date(x.start) + ' – ' + date(x.end) : '',
    }))
  if (!['Events', 'Attendance'].includes(tab))
    rows = rows.filter((r) => (r.title + ' ' + r.sub).toLowerCase().includes(query.toLowerCase()))
  const states =
    tab === 'Applications'
      ? ['pending', 'changes requested', 'approved', 'suspended', 'rejected']
      : ['draft', 'submitted', 'published', 'returned', 'cancelled', 'archived']
  return (
    <>
      <h2>{admin ? 'Campus administration' : 'Club management'}</h2>
      <div className="tabs">
        {tabs.map((n) => (
          <button
            key={n}
            className={n === tab ? 'primary' : ''}
            onClick={() => {
              choose(n)
              select('')
              filter('')
              paginate(0)
              status('')
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {!edit ? (
        <>
          <input
            aria-label="Filter rows"
            placeholder={'Search ' + tab.toLowerCase()}
            value={query}
            onChange={(e) => {
              filter(e.target.value)
              paginate(0)
            }}
          />
          {['Events', 'Attendance', 'Applications'].includes(tab) && (
            <select
              aria-label="Status"
              value={state}
              onChange={(e) => {
                status(e.target.value)
                paginate(0)
              }}
            >
              <option value="">All statuses</option>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {['Events', 'Attendance'].includes(tab) && (
            <>
              <select
                aria-label="Filter club"
                value={host}
                onChange={(e) => {
                  byClub(e.target.value)
                  paginate(0)
                }}
              >
                <option value="">All clubs</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Event date"
                value={day}
                onChange={(e) => {
                  byDate(e.target.value)
                  paginate(0)
                }}
              />
              <article>{totals(visible.flatMap((e) => e.roster))}</article>
            </>
          )}
          {(tab === 'Events' || (admin && ['Notices', 'Venues', 'Credits', 'Clubs'].includes(tab))) && (
            <button className="primary" onClick={() => select('new')}>
              Create {tab === 'Events' ? 'event' : tab.slice(0, -1).toLowerCase()}
            </button>
          )}
          <h3>
            {tab} · {rows.length}
          </h3>
          {!rows.length && <p>No matching records.</p>}
          <table>
            <tbody>
              {rows.slice(page * 8, page * 8 + 8).map((r) => (
                <tr key={r.id}>
                  <td>
                    {tab === 'Audit' ? (
                      <article>
                        {r.title}
                        <small>{r.sub}</small>
                      </article>
                    ) : (
                      <Row
                        title={r.title}
                        sub={r.sub}
                        onClick={() => {
                          select(r.id)
                          if (tab === 'Attendance') filter('')
                        }}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-between">
            <button disabled={!page} onClick={() => paginate(page - 1)}>
              Previous
            </button>
            <button disabled={rows.length <= (page + 1) * 8} onClick={() => paginate(page + 1)}>
              Next
            </button>
          </div>
        </>
      ) : (
        <>
          <button onClick={() => select('')}>‹ All {tab.toLowerCase()}</button>
          {tab === 'Applications' && member && (
            <>
              <h2>{member.name}</h2>
              <article>
                {member.roll} · {member.department} · {member.batch} · {member.section} · {member.status}
                <p>{member.bio}</p>
                {member.state} {member.reason}
              </article>
              {states
                .filter((s) => s !== 'pending' && s !== member.state)
                .map((s) => (
                  <button
                    key={s}
                    onClick={() =>
                      s === 'approved'
                        ? void run({ op: 'decision', id: edit, value: s, reason: 'Identity reviewed' })
                        : reason('decision', edit, s)
                    }
                  >
                    {s === 'approved' ? 'Approve' : s}
                  </button>
                ))}
            </>
          )}
          {tab === 'Leads' && club && (
            <>
              <h2>{club.name}</h2>
              {v.applications
                .filter((m) => m.state === 'approved')
                .map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      confirm('Change this club assignment?') &&
                      void run({ op: 'assign', id: edit, value: m.id })
                    }
                  >
                    {v.leads.some((l) => l.user === m.id && l.club === edit) ? 'Remove' : 'Assign'} ·{' '}
                    {m.name}
                  </button>
                ))}
            </>
          )}
          {tab === 'Reports' && (
            <>
              <article>{rows.find((r) => r.id === edit)?.title}</article>
              <button onClick={() => reason('resolve', edit)}>Resolve report</button>
            </>
          )}
          {tab === 'Events' && (
            <>
              {event && (
                <>
                  <h2>{event.title}</h2>
                  <article>
                    {event.state} · {event.reason}
                  </article>
                  {['draft', 'returned'].includes(event.state) && (
                    <button
                      className="primary"
                      onClick={() => run({ op: 'publish', id: edit, value: 'submitted' })}
                    >
                      Submit for approval
                    </button>
                  )}
                  {admin && event.state === 'submitted' && (
                    <>
                      <button
                        className="primary"
                        onClick={() => run({ op: 'publish', id: edit, value: 'published' })}
                      >
                        Publish
                      </button>
                      <button onClick={() => reason('publish', edit, 'returned')}>
                        Return for changes
                      </button>
                    </>
                  )}
                  {admin && event.state === 'published' && (
                    <button className="danger" onClick={() => reason('publish', edit, 'cancelled')}>
                      Cancel event
                    </button>
                  )}
                  {admin && (
                    <button
                      onClick={() =>
                        confirm('Archive this event?') &&
                        void run({ op: 'publish', id: edit, value: 'archived' })
                      }
                    >
                      Archive
                    </button>
                  )}
                  {event.state === 'published' && (
                    <button
                      onClick={() => {
                        let value = prompt('Stage announcement')
                        if (value) void run({ op: 'announce', id: edit, value })
                      }}
                    >
                      Post announcement
                    </button>
                  )}
                </>
              )}
              {(!event || admin || ['draft', 'returned'].includes(event.state)) && (
                <Form
                  initial={pick(eventFields, event)}
                  submit={(d) => save('save', d)}
                  choices={{
                    club: clubs.map((c) => [c.id, c.name]),
                    venue: v.venues.map((x) => [x.id, x.name + ' · ' + x.capacity]),
                    mode: opts(['Hybrid', 'Virtual', 'Physical']),
                  }}
                  preview={(d) => (
                    <>
                      {events.some(
                        (x) =>
                          x.id !== edit &&
                          d.mode !== 'Virtual' &&
                          x.mode !== 'Virtual' &&
                          x.venue === d.venue &&
                          x.start < +d.end &&
                          x.end > +d.start &&
                          ['submitted', 'published'].includes(x.state),
                      ) && <p className="danger">Physical booking conflict</p>}
                      <div className="banner">{d.banner}</div>
                    </>
                  )}
                />
              )}
            </>
          )}
          {tab === 'Attendance' && event && (
            <>
              <h2>{event.title}</h2>
              <article>{totals(roster)}</article>
              <a download="roster.csv" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}>
                Export roster
              </a>
              {event.mode !== 'Virtual' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const input = e.currentTarget.elements.namedItem('pass') as HTMLInputElement
                    void run({ op: 'check', id: edit, value: input.value }, 'Checked in')
                    input.value = ''
                  }}
                >
                  <label>
                    QR scanner input
                    <input required name="pass" placeholder="Scan or paste pass" />
                  </label>
                  <button>Check in</button>
                </form>
              )}
              <input
                placeholder="Find attendee"
                aria-label="Find attendee"
                onChange={(e) => filter(e.target.value)}
              />
              {roster
                .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
                .map((r) => (
                  <article key={r.id}>
                    {r.name}
                    <small>
                      {r.wait ? 'Waitlisted' : 'Registered'} {r.joined ? '· Joined virtually' : ''}
                    </small>
                    {!r.wait && event.mode !== 'Virtual' && (
                      <button
                        onClick={() =>
                          r.checked
                            ? reason('undo', edit, r.id)
                            : void run({ op: 'check', id: edit, value: r.id }, 'Checked in')
                        }
                      >
                        {r.checked ? 'Correct check-in' : 'Check in'}
                      </button>
                    )}
                  </article>
                ))}
            </>
          )}
          {['Clubs', 'Notices', 'Credits', 'Venues'].includes(tab) && (
            <>
              <Form
                initial={pick(simple.fields as unknown as Fields, item)}
                choices={{
                  group: opts(groups),
                  event: [
                    ['', 'General notice'],
                    ...events.filter((e) => e.state === 'published').map((e) => [e.id, e.title]),
                  ],
                }}
                submit={(d) => save(simple.op, d)}
                preview={(d) =>
                  tab === 'Notices' ? (
                    <div className="banner">{eventLabel(v, String(d.event)) || d.text}</div>
                  ) : null
                }
              />
              {item && ['Notices', 'Credits'].includes(tab) && (
                <button
                  className="danger"
                  onClick={async () => {
                    if (
                      confirm('Remove this record?') &&
                      (await run({ op: tab === 'Notices' ? 'removeNotice' : 'removeCredit', id: edit }))
                    )
                      select('')
                  }}
                >
                  Remove
                </button>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
