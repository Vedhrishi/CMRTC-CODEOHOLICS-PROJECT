import Plan from './Plan'
import { useState } from 'react'
import { UI, Row, Emblem, Portrait, nameOf } from './ui'
import { places, gateName, hall, interior } from './world/map'
import { rooms } from './rooms'
import { makers } from './catalogue'
import { when } from './model'
import { local } from './client'
import { MapPin, BadgeCheck } from 'lucide-react'
export function Links({ links }: { links: Partial<Record<string, string>> }) {
  return (
    <div className="flex flex-wrap gap-3">
      {Object.entries(links).map(([name, url]) =>
        url ? (
          <a target="_blank" rel="noopener noreferrer" key={name} href={url}>
            {name} ↗
          </a>
        ) : null,
      )}
    </div>
  )
}
export default function Directory({
  v,
  section,
  slug,
  go,
  scene,
  room,
  travel,
  run,
  tell,
  sit,
  world,
}: UI & { section: string; sit: (s: string) => void }) {
  const [filters, update] = useState<Record<string, string>>(() =>
    JSON.parse(sessionStorage.getItem('filters') || '{}'),
  )
  function filter(name: string, hint: string, choices?: string[]) {
    const key = section + name,
      value = filters[key] || ''
    const change = (x: string) => {
      let f = { ...filters, [key]: x }
      update(f)
      sessionStorage.setItem('filters', JSON.stringify(f))
    }
    return choices ? (
      <select aria-label={hint} value={value} onChange={(e) => change(e.target.value)}>
        <option value="">{hint}</option>
        {choices.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    ) : (
      <input
        aria-label={hint}
        placeholder={hint}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    )
  }
  const query = (filters[section + 'q'] || '').toLowerCase().trim(),
    match = (s: string) => s.toLowerCase().includes(query)
  const person = v.people.find((p) => p.id === slug),
    club = v.clubs.find((c) => c.id === slug)
  const all = section === 'Search',
    batch = section === 'Batch'
  if (section === 'List')
    return (
      <>
        <h2>{scene}</h2>
        {[
          'Search',
          'People',
          'Places',
          'Clubs',
          'Events',
          'Notices',
          'My Events',
          'Account',
          'About',
          'Settings',
        ].map((n) => (
          <Row key={n} title={n} onClick={() => go(n)} />
        ))}
        {rooms.includes(scene) && <button onClick={() => go('Batch')}>Meet my batch</button>}
        {scene !== gateName && (
          <>
            <button onClick={() => travel(gateName, true)}>Return outside</button>
            <button onClick={() => sit('')}>Stand</button>
            <button onClick={() => world?.wave()}>Wave</button>
            <h3>Choose a seat</h3>
            <div className="grid grid-cols-5 gap-2">
              {interior(scene)
                .filter((p) => p.index !== undefined)
                .map((p) => (
                  <button
                    key={p.index}
                    disabled={v.seats.some((s) => s.room === room && !s.mine && s.seat === p.index)}
                    className={
                      v.seats.some((s) => s.room === room && s.mine && s.seat === p.index)
                        ? 'primary'
                        : ''
                    }
                    aria-label={'Seat ' + (p.index! + 1)}
                    onClick={() => sit(String(p.index))}
                  >
                    {p.index! + 1}
                  </button>
                ))}
            </div>
          </>
        )}
      </>
    )
  if (section === 'About')
    return (
      <>
        <h2>{makers}</h2>
        <p>
          Explore a 3D interpretation of CMR Technical Campus, Hyderabad. The layout follows a labelled satellite view. Rooms, entrances and distances are approximate.
        </p>
        {local && (
          <article>
            Local demo · People, profiles, presence and events are fictional. Use sample details only.
          </article>
        )}
        <button className="primary" onClick={() => go('Clubs/codeoholics')}>
          Visit CodeOHolics
        </button>
        <h3>Contributors</h3>
        {!v.credits.length && <p>CodeOHolics Community</p>}
        {v.credits.map((c) => (
          <article key={c.id}>
            {c.name} · {c.role}
            <Links links={{ Profile: c.link }} />
          </article>
        ))}
      </>
    )
  if (section === 'People' && slug) {
    if (!person) return <p>This profile is private or unavailable.</p>
    return (
      <>
        <div className="profile">
          <Portrait size={96} a={person.avatar} />
          <h2>{person.name}</h2>
          <b className="flex items-center gap-1">
            <BadgeCheck size={18} /> Verified member
          </b>
        </div>
        <h2>
          {person.department} · Batch {person.batch}
        </h2>
        <p>
          {person.status} {person.section && '· Section ' + person.section}
        </p>
        {person.company && (
          <article>
            <b>{person.company}</b> {person.job}
            <small>Self-reported</small>
          </article>
        )}
        <p>{person.bio}</p>
        <h3>Interests</h3>
        <p>{person.interests || 'No interests shared'}</p>
        <Links links={person.links} />
        {person.clubs.map((id) => (
          <Row
            key={id}
            title={nameOf(v, id)}
            icon={<Emblem id={id} />}
            onClick={() => go('Clubs/' + id)}
          />
        ))}
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(location.href)
              .then(() => tell('Profile link copied'))
              .catch(() => tell(location.href))
          }
        >
          Copy profile link
        </button>
        {v.active && v.user !== slug && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                let reason = prompt('What should the moderator review?')
                if (reason) void run({ op: 'report', id: slug, reason }, 'Report submitted')
              }}
            >
              Report
            </button>
            <button
              onClick={() =>
                confirm('Block this member?') && void run({ op: 'block', id: slug }, 'Blocked')
              }
            >
              Block
            </button>
          </div>
        )}
      </>
    )
  }
  if (section === 'Clubs' && club) {
    const sessions = v.events.filter((e) => e.club === slug && e.state === 'published')
    return (
      <>
        <Emblem id={slug} />
        <h2>{club.name}</h2>
        <small>{club.group}</small>
        <p>{club.focus}</p>
        <button className="primary" onClick={() => travel('Booth · ' + club.name)}>
          Visit virtual booth
        </button>
        <button onClick={() => (v.active ? void run({ op: 'follow', id: slug }) : go('Account'))}>
          {v.me?.clubs.includes(slug) ? 'Unfollow' : 'Follow club'}
        </button>
        <Links links={{ Community: club.link }} />
        <h3>Club leads</h3>
        {v.leads
          .filter((l) => l.club === slug)
          .map((l) => (
            <Row
              title={v.people.find((p) => p.id === l.user)?.name || 'Club lead'}
              key={l.id}
              onClick={() => go('People/' + l.user)}
            />
          ))}
        {!v.leads.some((l) => l.club === slug) && <p>No public leads listed.</p>}
        <h3>Project showcase</h3>
        <article>{club.project || 'Projects coming soon'}</article>
        {slug === 'codeoholics' && (
          <>
            <h3>Challenge board</h3>
            <article>
              Find the shortest walk between two campus doors. How many tiles can you skip with diagonal
              steps?
            </article>
            <button onClick={() => go('About')}>Contributor wall</button>
          </>
        )}
        {['Upcoming', 'Past'].map((s) => (
          <div key={s}>
            <h3>{s === 'Past' ? 'Event history' : 'Upcoming & live'}</h3>
            {sessions
              .filter((e) => (when(e) === 'Past') === (s === 'Past'))
              .map((e) => (
                <Row key={e.id} title={e.title} onClick={() => go('Events/' + e.id)} />
              ))}
            {!sessions.some((e) => (when(e) === 'Past') === (s === 'Past')) && (
              <p>No sessions listed.</p>
            )}
          </div>
        ))}
      </>
    )
  }
  if (section === 'Resources')
    return (
      <>
        <h2>Study together</h2>
        <p>Choose a table to sit. Visit the library resource board for catalogues and journals.</p>
        <Links links={{ 'Central library': 'https://cmrtc.ac.in/central-library/' }} />
      </>
    )
  if (section === 'Projects')
    return (
      <>
        {v.clubs.map((c) => (
          <Row
            key={c.id}
            title={c.name}
            sub={c.project || c.focus}
            onClick={() => go('Clubs/' + c.id)}
          />
        ))}
      </>
    )
  if (section === 'Sports')
    return (
      <button className="primary" onClick={() => go('Clubs/sports')}>
        Fixtures & signups
      </button>
    )
  const people = v.people.filter(
    (p) =>
      match(
        [p.name, p.company, p.department, p.batch, ...p.clubs.map((id) => nameOf(v, id))].join(' '),
      ) &&
      (section !== 'Placement' || (p.status === 'Alumni' && p.company)) &&
      (!batch ||
        (['batch', 'department', 'section'] as const).every(
          (k) => !filters[section + k] || String(p[k]) === filters[section + k],
        )),
  )
  const floor = filters[section + 'floor']
  const list = [gateName,...places.map((p) => p.name), ...rooms].filter(
    (n) =>
      match(n+' '+(n.startsWith('Block ')?n.slice(-1)+' Block':n==='Cafeteria'?'Canteen':n==='Main gate'?'Main entrance':'')) &&
      (!floor || (rooms.includes(n) && (n.length === 3 ? '0' : n[1]) === floor)) &&
      (section !== 'Rooms' || (rooms.includes(n) && n[0] === scene.slice(-1))),
  )
  return (
    <>
      {batch && (
        <>
          <h2>Meet my batch</h2>
          <p>Virtual gathering · No timetable or class attendance.</p>
          {(['batch', 'department', 'section'] as const).map((k, i) => (
            <div key={k}>
              {filter(
                k,
                ['Graduation year', 'Department', 'Section (optional)'][i],
                Array.from(new Set(v.people.map((p) => String(p[k])).filter(Boolean))).sort(),
              )}
            </div>
          ))}
        </>
      )}
      {filter(
        'q',
        section === 'Places' ? 'Search places or room number' : 'Search ' + section.toLowerCase(),
      )}
      {(all || section === 'Places' || section === 'Rooms') && (
        <>
          {section==='Places'&&!query&&!floor&&<details className="site-plan"><summary>Explore the campus map</summary><Plan travel={travel}/><p>Choose a block to walk there. Estimated layout for virtual visits.</p></details>}
          {filter('floor', 'All floors', ['0', '1', '2', '3'])}
          <h3>Places · {list.length}</h3>
          {list.map((n) => (
            <Row
              key={n}
              title={n}
              icon={<MapPin size={18} />}
              sub={
                rooms.includes(n)
                  ? 'Block ' + n[0] + ' · Classroom'
                  : places.find((p) => p.name === n)?.action
              }
              onClick={() => travel(n)}
            />
          ))}
        </>
      )}
      {(all || batch || section === 'People' || section === 'Placement') && (
        <>
          <h3>People · {people.length}</h3>
          {!v.active && <small>Public profiles only</small>}
          {people.map((p) => (
            <Row
              key={p.id}
              title={p.name}
              sub={[p.company, 'Batch ' + p.batch, p.department].filter(Boolean).join(' · ')}
              icon={<Portrait a={p.avatar} />}
              onClick={() => go('People/' + p.id)}
            />
          ))}
        </>
      )}
      {(all || section === 'Clubs') &&
        Array.from(new Set(v.clubs.map((c) => c.group))).map((g) => (
          <div key={g}>
            <h3>{g}</h3>
            {v.clubs
              .filter((c) => c.group === g && match(c.name + ' ' + c.focus))
              .map((c) => (
                <Row
                  key={c.id}
                  title={c.name}
                  sub={c.focus}
                  icon={<Emblem id={c.id} />}
                  onClick={() => go('Clubs/' + c.id)}
                />
              ))}
          </div>
        ))}
      {all &&
        v.events
          .filter((e) => e.state === 'published' && match(e.title))
          .map((e) => (
            <Row key={e.id} title={e.title} sub={when(e)} onClick={() => go('Events/' + e.id)} />
          ))}
    </>
  )
}
