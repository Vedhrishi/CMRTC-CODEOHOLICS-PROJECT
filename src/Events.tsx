import { useEffect, useRef } from 'react'
import { UI, Row, nameOf, eventLabel } from './ui'
import { date, when } from './model'
import { foyer, hall } from './world/map'
import { CalendarDays, Footprints, Ticket } from 'lucide-react'
import { View } from './access'
type Event = View['events'][number]
function QR({ token }: { token: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const Code = require('qrcode-terminal/vendor/QRCode')
    const code = new Code(-1, 1)
    code.addData(token)
    code.make()
    const c = canvas.current!,
      ctx = c.getContext('2d')!
    c.width = c.height = (code.getModuleCount() + 8) * 6
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#000'
    code.modules.forEach((row: boolean[], y: number) =>
      row.forEach((black, x) => {
        if (black) ctx.fillRect(24 + x * 6, 24 + y * 6, 6, 6)
      }),
    )
  }, [token])
  return <canvas aria-label="Private check-in QR" ref={canvas} className="mx-auto" />
}
function calendar(e: Event, loc: string) {
  const utc = (n: number) => new Date(n).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const esc = (s: string) => s.replace(/[\\,;]/g, '\\$&').replace(/[\r\n]+/g, '\\n')
  return (
    'data:text/calendar;charset=utf-8,' +
    encodeURIComponent(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//CMRTC//People//EN',
        'BEGIN:VEVENT',
        'UID:' + e.id + '@campus',
        'DTSTAMP:' + utc(Date.now()),
        'DTSTART:' + utc(e.start),
        'DTEND:' + utc(e.end),
        'SUMMARY:' + esc(e.title),
        'LOCATION:' + esc(loc),
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n'),
    )
  )
}
export default function Events({
  v,
  section,
  slug,
  select,
  scene,
  go,
  run,
  travel,
}: UI & { section: string }) {
  const e = v.events.find((e) => e.id === slug && e.state === 'published')
  const events = v.events.filter((x) => x.state === 'published' && (section !== 'My Events' || x.mine))
  if (section === 'Notices')
    return (
      <>
        {!v.notices.length && <p>No active notices.</p>}
        {v.notices.map((n) =>
          n.event ? (
            <Row
              key={n.id}
              title={eventLabel(v, n.event)}
              sub={n.featured ? 'On the campus drone' : 'Campus event'}
              onClick={() => go('Events/' + n.event)}
            />
          ) : (
            <article key={n.id}>{n.text}</article>
          ),
        )}
        <button onClick={() => go('Events')}>All events</button>
      </>
    )
  if (!e)
    return (
      <>
        {slug && <p>This event is unavailable.</p>}
        <button className="primary" onClick={() => go(section === 'My Events' ? 'Events' : 'My Events')}>
          {section === 'My Events' ? 'Browse events' : 'My Events'}
        </button>
        {['Live', 'Upcoming', 'Past'].map((status) => (
          <div key={status}>
            <h3>{status}</h3>
            {!events.some((x) => when(x) === status) && <p>No {status.toLowerCase()} events.</p>}
            {events
              .filter((x) => when(x) === status)
              .sort((a, b) => a.start - b.start)
              .map((x) => (
                <Row
                  key={x.id}
                  icon={<CalendarDays />}
                  title={x.title}
                  sub={date(x.start) + (x.mine ? (x.mine.wait ? ' · Waitlisted' : ' · Registered') : '')}
                  onClick={() => go('Events/' + x.id)}
                />
              ))}
          </div>
        ))}
      </>
    )
  const venue = e.mode === 'Virtual' ? 'Online' : v.venues.find((x) => x.id === e.venue)?.name || ''
  const desk = scene === foyer
  const open = Date.now() >= e.opens && Date.now() < e.deadline
  const auth = () => {
    sessionStorage.setItem('return', 'Events/' + e.id)
    go('Account')
  }
  return (
    <>
      <div className="poster">
        <small>
          {when(e)} · {e.category}
        </small>
        <h2>{e.title}</h2>
        <button onClick={() => go('Clubs/' + e.club)}>{nameOf(v, e.club)}</button>
      </div>
      {e.poster && (
        <a
          href={
            e.poster.startsWith('storage:')
              ? '/api/poster?path=' + encodeURIComponent(e.poster.slice(8))
              : e.poster
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          View poster ↗
        </a>
      )}
      <h2>
        {venue} · {e.mode}
      </h2>
      <b>
        {date(e.start)} – {date(e.end)}
      </b>
      <p>{e.description}</p>
      {e.collaborators && <p>With {e.collaborators}</p>}
      <article>
        <strong>
          {e.remaining} of {e.capacity} seats left
        </strong>
        <p>
          {e.eligibility || 'All members'} · Register by {date(e.deadline)}
        </p>
        {!e.mine ? (
          <button
            disabled={!open}
            className="primary"
            onClick={() =>
              v.active
                ? void run(
                    { op: 'register', id: e.id },
                    e.remaining ? 'Registration confirmed' : 'Joined waitlist',
                  )
                : auth()
            }
          >
            <Ticket size={19} />
            {!open
              ? 'Registration closed'
              : !v.active
                ? 'Sign in to register'
                : !e.remaining
                  ? 'Join waitlist'
                  : desk
                    ? 'Register at desk'
                    : 'Register now'}
          </button>
        ) : (
          <>
            <h3>{e.mine.wait ? 'Waitlist · #' + e.position : 'Registered · Your pass'}</h3>
            {!e.mine.wait && e.mode !== 'Virtual' && when(e) !== 'Past' && <QR token={e.mine.token} />}
            {e.mine.checked && <b>Checked in at venue</b>}
            {!e.mine.joined && !e.mine.checked && when(e) !== 'Past' && (
              <button
                onClick={() =>
                  confirm('Cancel this registration?') &&
                  void run({ op: 'cancel', id: e.id }, 'Registration cancelled')
                }
              >
                Cancel registration
              </button>
            )}
          </>
        )}
      </article>
      {desk ? (
        <button
          className="primary"
          onClick={() => {
            select(e.id)
            travel(hall, true)
          }}
        >
          Enter auditorium
        </button>
      ) : (
        scene !== hall && (
          <button
            className="primary"
            onClick={() => {
              select(e.id)
              travel(hall)
            }}
          >
            <Footprints size={18} />
            Walk to auditorium
          </button>
        )
      )}
      {e.mine && !e.mine.wait && when(e) === 'Live' && e.mode !== 'Physical' && (
        <>
          <button
            className="primary"
            onClick={async () => {
              if (await run({ op: 'join', id: e.id }, 'Joined virtually')) {
                select(e.id)
                travel(hall, true)
              }
            }}
          >
            Join virtually · no seat required
          </button>
          {e.meeting && (
            <a href={e.meeting} target="_blank" rel="noopener noreferrer">
              Open live session ↗
            </a>
          )}
        </>
      )}
      <a download="campus.ics" href={calendar(e, venue)}>
        Add to calendar
      </a>
      <h3>Programme</h3>
      <p>{e.agenda || 'Programme to be confirmed.'}</p>
      {e.announcement && <article>{e.announcement}</article>}
      {e.contact && <p>Contact · {e.contact}</p>}
      <button onClick={() => go('My Events')}>My Events</button>
    </>
  )
}
