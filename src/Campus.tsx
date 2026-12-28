'use client'
import { useState, useEffect, useRef } from 'react'
import {
  Search,
  MapPin,
  CalendarDays,
  Users,
  Flag,
  Megaphone,
  LocateFixed,
  Plus,
  Minus,
  Map,
  ArrowLeft,
  X,
  Hand,
  Settings2,
  List,
  ChevronsRight,
  LogOut,
  Navigation,
} from 'lucide-react'
import { gateName, foyer, hall, placeFor, interior } from './world/map'
import type { Action, World, Peer } from './world/engine'
import { mount } from './world/mount'
import { local, cloud, request } from './client'
import type { Command } from './model'
import type { View } from './access'
import { makers } from './catalogue'
import { rooms } from './rooms'
import { Portrait, Drone, eventLabel, UI } from './ui'
import Plan from './Plan'
import Directory from './Directory'
import Events from './Events'
import Account from './Account'
import Management from './Management'
const tabs = [
  ['People', Users],
  ['Places', MapPin],
  ['Clubs', Flag],
  ['Events', CalendarDays],
  ['Notices', Megaphone],
] as const
function path() {
  try {
    return decodeURIComponent(
      location.protocol === 'file:' ? location.hash.slice(1) : location.pathname.slice(1),
    )
      .replace(/^admin/, 'Admin')
      .replace(/^manage/, 'Manage')
  } catch {
    return ''
  }
}
const href = (page: string) =>
  (location.protocol === 'file:' ? '#' : '/') +
  page.replace(/^Admin/, 'admin').replace(/^Manage/, 'manage')
export default function Campus() {
  const [v, set] = useState<View>(),
    [world, ready] = useState<World>(),
    [page, open] = useState(''),
    [scene, locate] = useState(gateName),
    [target, to] = useState(''),
    [event, select] = useState(''),
    [toast, tell] = useState(''),
    [error, fail] = useState(''),
    [low, quality] = useState(false),
    [overview, fly]=useState(false),
    [mini, toggle] = useState(false),
    [hint, show] = useState(true),
    [tick, clock] = useState(0),
    [peers, online] = useState<Peer[]>([]),
    [reduced, motion] = useState(false),
    [fallback, lost] = useState(false)
  const restored = useRef(false),
    currentRoom = useRef(''),
    host = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLElement>(null),
    dot = useRef<SVGCircleElement>(null)
  const action = useRef<(a: Action) => void>(() => {}),
    here = useRef<(p: Peer, s: string) => void>(() => {}),
    version = useRef(0),
    pending = useRef(false),
    busy = useRef(false),
    previous = useRef<HTMLElement | null>(null)
  const [section, slug = ''] = page.split('/')
  function go(next: string) {
    if (!page) previous.current = document.activeElement as HTMLElement
    history.pushState({ campus: true }, '', href(next))
    open(next)
  }
  function close() {
    history.pushState({}, '', href(''))
    open('')
    previous.current?.focus()
  }
  async function refresh(cmd?: Command) {
    if (busy.current && !cmd) return false
    if (cmd) busy.current = true
    const n = ++version.current
    try {
      const reply = await request({ cmd })
      if (n === version.current && reply.view) {
        set(reply.view)
        fail('')
      }
      return true
    } catch (e) {
      const message = (e as Error).message
      if (cmd) tell(message)
      else fail(message)
      return false
    } finally {
      if (cmd) busy.current = false
    }
  }
  async function run(cmd: Command, msg = 'Saved') {
    let ok = await refresh(cmd)
    if (ok && msg) tell(msg)
    return ok
  }
  const highlights = v?.notices.filter((n) => n.featured && n.end > Date.now()).slice(0, 3) || []
  const current = highlights[Math.floor(tick / 8) % Math.max(highlights.length, 1)]
  const active =
    v?.events.find((e) => e.id === event && e.state === 'published') ||
    v?.events.find((e) => e.id === current?.event) ||
    v?.events.find((e) => e.state === 'published' && e.end > Date.now())
  const room = scene === hall ? 'event:' + active?.id : scene
  currentRoom.current = room
  const seat = v?.seats.find((p) => p.mine && p.room === room)?.seat
  function travel(name: string, instant = false) {
    if (!world || fallback) {
      locate(name)
      go(
        name === hall || name === foyer
          ? 'Events/' + active?.id
          : rooms.includes(name)
            ? 'Batch'
            : placeFor(name)?.board || 'Places',
      )
      return
    }
    close()
    fly(false)
    show(false)
    if (name.endsWith('exterior')) {
      world.walk(name)
      return
    }
    if (instant) void world.enter(name)
    else world.walk(name)
  }
  function sit(value: string) {
    if (!v?.active) {
      go('Account')
      return
    }
    if (!value) {
      void run({ op: 'stand' }, '')
      return
    }
    if (scene === hall && !active?.mine?.joined) {
      go('Events/' + active?.id)
      return
    }
    void run({ op: 'seat', id: scene === hall ? active?.id : scene, value: +value }, 'Seated')
  }
  action.current = ({ type, value }) => {
    if(type==='overview')fly(false)
    if (type === 'route') to(value)
    if (type === 'info') tell(value + ' · Exterior only')
    if (type === 'scene') {
      locate(value)
      online([])
      if (value === gateName) select('')
    }
    if (type === 'seat') sit(value)
    if (type === 'open')
      go(
        value === 'desk'
          ? active
            ? 'Events/' + active.id
            : 'Events'
          : value === 'Booth'
            ? 'Clubs/' + v?.clubs.find((c) => scene.endsWith(c.name))?.id
            : value,
      )
  }
  here.current = (pos, s) => {
    if (dot.current) {
      dot.current.setAttribute('cx', String(pos.x / 4))
      dot.current.setAttribute('cy', String(pos.y / 4))
    }
    if (
      !v?.active ||
      !v.me ||
      ((!v.me.presence || v.me.hidden) && seat === undefined) ||
      pending.current ||
      s !== scene
    )
      return
    pending.current = true
    void request({
      room,
      pos: v.me.presence && !v.me.hidden ? pos : { id: '', x: 0, y: 0, dir: 0, wave: false },
    })
      .then((reply) => {
        if (room === currentRoom.current) online(reply.peers || [])
      })
      .catch(() => online([]))
      .finally(() => (pending.current = false))
  }
  useEffect(() => {
    open(path())
    show(!localStorage.getItem('hint'))
    toggle(window.innerWidth > 760)
    motion(matchMedia('(prefers-reduced-motion: reduce)').matches)
    const pop = () => open(path())
    window.addEventListener('popstate', pop)
    const clean = mount(
      host.current!,
      (a) => action.current(a),
      (p, s) => here.current(p, s),
      ready,
      () => lost(true),
    )
    void refresh()
    const id = setInterval(() => {
      clock((t) => t + 1)
      if (!document.hidden) void refresh()
    }, 1500)
    const sub = cloud?.auth.onAuthStateChange(() => setTimeout(() => void refresh(), 10))
    return () => {
      clearInterval(id)
      sub?.data.subscription.unsubscribe()
      window.removeEventListener('popstate', pop)
      clean()
    }
  }, [])
  useEffect(() => {
    if (!world || !v || restored.current) return
    restored.current = true
    const held = v.seats.find((s) => s.mine)
    if (!held) return
    if (held.room.startsWith('event:')) {
      const id = held.room.slice(6)
      if (!v.events.some((e) => e.id === id && e.mine?.joined && e.end > Date.now())) return
      select(id)
      void world.enter(hall)
    } else void world.enter(held.room)
  }, [world, v])
  useEffect(() => {
    if (!cloud || !v?.active || !v.me?.presence || v.me.hidden) return
    const channel = cloud
      .channel('campus:' + room, { config: { private: true } })
      .on('broadcast', { event: 'refresh' }, () => void refresh())
    const timer = setTimeout(() => channel.subscribe(), 1100)
    return () => {
      clearTimeout(timer)
      if (cloud) void cloud.removeChannel(channel)
    }
  }, [room, v?.active, v?.me?.presence, v?.me?.hidden])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => tell(''), 3700)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    world?.set({
      overview,
      occupied: v?.seats.filter((s) => s.room === room && !s.mine).map((s) => s.seat),
      clubs: v?.clubs.map((c) => c.name),
      me: v?.active ? v.me : undefined,
      people: v?.people || [],
      event: active?.title || 'Campus sessions',
      demo: local,
      paused: !!page,
      selected: section === 'People' ? slug : '',
      reduced,
      low,
      peers: v?.me?.presence ? peers : [],
      seat,
    })
  }, [world, overview, v, active, page, section, slug, reduced, low, peers, seat, room])
  useEffect(() => {
    if (page) {
      panel.current?.focus()
      panel.current?.scrollTo(0, 0)
    }
    const keys = (e: KeyboardEvent) => {
      if(e.key==='Escape'){if(overview&&!page)fly(false);else close()}
      if(!page&&scene===gateName&&e.key.toLowerCase()==='m'&&!e.metaKey&&!e.ctrlKey&&!e.repeat)fly(o=>!o)
      if (e.key === '/' && !page) {
        e.preventDefault()
        previous.current = document.activeElement as HTMLElement
        history.pushState({ campus: true }, '', href('Search'))
        open('Search')
      }
      if (e.key === 'Tab' && page) {
        const all = panel.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input,select,textarea,a[href]',
        )
        if (
          all?.length &&
          ((e.shiftKey &&
            (document.activeElement === all[0] || document.activeElement === panel.current)) ||
            (!e.shiftKey && document.activeElement === all[all.length - 1]))
        ) {
          e.preventDefault()
          all[e.shiftKey ? all.length - 1 : 0].focus()
        }
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [page,overview,scene])
  const ui: UI | undefined = v
    ? { v, go, close, run, tell, travel, world, scene, room, select, slug }
    : undefined
  const indoors = scene !== gateName
  const homeAction = rooms.includes(scene)
    ? 'Batch'
    : scene === foyer || scene === hall
      ? 'Events/' + (active?.id || '')
      : scene.startsWith('Booth')
        ? 'Clubs/' + v?.clubs.find((c) => scene.endsWith(c.name))?.id
        : placeFor(scene)?.board || 'Places'
  const title = slug
    ? section === 'People'
      ? 'Student profile'
      : section === 'Clubs'
        ? 'Club profile'
        : section === 'Events'
          ? 'Event details'
          : section
    : section
  return (
    <main className={(reduced ? 'still ' : '')+(overview?'aerial':'')}>
      <div
        ref={host}
        className="world"
        role="application"
        aria-label="Campus map. Walk with arrows or WASD. Press E near a person or door."
      />
      <button className="skip" onClick={() => go('List')}>
        Open list view
      </button>
      {!world && !fallback && (
        <div className="loading">
          <b>People of CMRTC</b>
          {makers}
        </div>
      )}
      <div className="brand card">
        <span className="crest">
          <svg viewBox="0 0 32 32" width="39" shapeRendering="crispEdges">
            <path fill="#273149" d="M1 10L16 2l15 8v3H1zM3 14h26v14H3zM1 28h30v3H1z" />
            <path stroke="#ffca41" strokeWidth="3" d="M7 15v11m6-11v11m6-11v11m6-11v11" />
            <path fill="#fff6db" d="M14 7h4v4h-4z" />
          </svg>
        </span>
        <span>
          <strong>People of CMRTC</strong>
          <small>
            <MapPin size={14} />
            {scene}
          </small>
        </span>
      </div>
      <div className="tools flex gap-2">
        <button className="card square" aria-label="Search campus" onClick={() => go('Search')}>
          <Search />
        </button>
        <button className="account card" onClick={() => go('Account')}>
          <Portrait a={v?.me?.avatar} size={34} />
          <span>
            <b>{v?.me?.name.split(' ')[0] || 'Guest'}</b>
            <small>{local ? 'DEMO' : v?.user ? 'Account' : 'Sign in'}</small>
          </span>
        </button>
      </div>
      {!indoors && !overview&& v && (
        <Drone
          text={current ? eventLabel(v, current.event) || current.text : ''}
          onClick={() => go(current?.event ? 'Events/' + current.event : 'Notices')}
        />
      )}
      <div className="mapButtons">
        {mini && !indoors && (
          <button aria-label="3D campus overview" className="card mini" onClick={() => fly(true)}>
            <Plan dot={dot} /><strong>M · MAP</strong>
          </button>
        )}
        <div className="flex gap-2">
          {!indoors && (
            <button className="card square" aria-label="Campus map" onClick={() => window.innerWidth<=880?fly(true):toggle(!mini)}>
              <Map />
            </button>
          )}
          <button className="card square" aria-label="List view" onClick={() => go('List')}>
            <List />
          </button>
          <button className="card square" aria-label="Settings" onClick={() => go('Settings')}>
            <Settings2 />
          </button>
        </div>
      </div>
      <div className="zoom">
        <button className="card square" aria-label="Zoom in" onClick={() => world?.change(1.18)}>
          <Plus />
        </button>
        <button className="card square" aria-label="Zoom out" onClick={() => world?.change(0.85)}>
          <Minus />
        </button>
        <button className="card square" aria-label="Recenter" onClick={() => world?.center()}>
          <LocateFixed />
        </button>
      </div>
      <button className="stick" aria-label="Drag to walk"
 onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
 onPointerMove={e=>{
 const el=e.currentTarget
 if(!el.hasPointerCapture(e.pointerId))return
 const box=el.getBoundingClientRect()
 const dx=e.clientX-box.x-box.width/2,dy=e.clientY-box.y-box.height/2
 const distance=Math.hypot(dx,dy)
 const k=Math.max(25,distance)
 el.style.setProperty('--dx',dx*24/k+'px')
 el.style.setProperty('--dy',dy*24/k+'px')
 world?.steer(distance>5?dx/k:0,distance>5?dy/k:0)
 }}
 onLostPointerCapture={e=>{world?.steer(0,0);e.currentTarget.style.removeProperty('--dx');e.currentTarget.style.removeProperty('--dy')}}
 ><span/></button>
 <div className="bottom">
        {overview?<div className="hint"><span>Choose a location</span><button onClick={()=>fly(false)}>Back to street <X size={16}/></button></div>:target ? (
          <div className="hint">
            <Navigation size={17} />
            Walking to {target}
            <button onClick={() => world?.skip()}>
              Go now <ChevronsRight size={16} />
            </button>
          </div>
        ) : indoors ? (
          <div className="hint">
            <button onClick={() => travel(gateName, true)}>
              <LogOut size={16} />
              Exit
            </button>
            <button onClick={() => go(homeAction)}>
              {rooms.includes(scene)
                ? 'Meet my batch'
                : scene === hall
                  ? 'Stage'
                  : scene === foyer
                    ? 'Register'
                    : placeFor(scene)?.action || 'Open'}
            </button>
            {seat !== undefined && <button onClick={() => sit('')}>Stand</button>}
            <button aria-label="Wave" onClick={() => world?.wave()}>
              <Hand size={17} />
            </button>
          </div>
        ) : (
          hint && (
            <div className="hint">
              <span className="desktop">
                <kbd>WASD</kbd> or click to walk · Drag to look around · <kbd>E</kbd> Interact
              </span>
              <span className="phone">Tap to walk · Drag to look around</span>
              <button
                aria-label="Dismiss hint"
                onClick={() => {
                  show(false)
                  localStorage.setItem('hint', '1')
                }}
              >
                <X size={17} />
              </button>
            </div>
          )
        )}
        <nav className="card">
          {tabs.map(([n, Icon]) => (
            <button key={n} onClick={() => go(n)}>
              <Icon size={24} strokeWidth={2.3} />
              {n}
              {n === 'Notices' && !!highlights.length && <i />}
            </button>
          ))}
        </nav>
      </div>
      <button className="credit" onClick={() => go('About')}>
        Built by <b>CodeOHolics</b>
      </button>
      {(error || fallback) && (
        <button className="error" onClick={() => go('List')}>
          {error || 'Map unavailable · Use list view'}
        </button>
      )}
      {page && ui && (
        <>
          <div className="shade" onClick={close} />
          <aside className={section==="People"&&slug?"person-panel":""} role="dialog" aria-modal="true" aria-label={title} ref={panel} tabIndex={-1}>
            <header>
              <button
                aria-label="Back"
                onClick={() => (history.state?.campus ? history.back() : close())}
              >
                <ArrowLeft />
              </button>
              <h1>{title}</h1>
              {local && <mark>Demo</mark>}
              <button aria-label="Close panel" onClick={close}>
                <X />
              </button>
            </header>
            <div className="content">
              {section === 'Settings' ? (
                <>
                  <h2>Map controls</h2>
                  <label>
                    <input type="checkbox" checked={low} onChange={() => quality(!low)} /> Low detail
                  </label>
                  <label>
                    <input type="checkbox" checked={reduced} onChange={() => motion(!reduced)} /> Reduced
                    motion
                  </label>
                  <p>
                    Walk with WASD, arrows or a tap. Drag to look around, pinch or scroll to zoom. Use M for the map, E nearby,
                    / to search and Escape to return.
                  </p>
                  <button onClick={() => go('About')}>About this campus</button>
                </>
              ) : section === 'Account' || section === 'Edit' || section === 'Preview' ? (
                <Account {...ui} section={section} />
              ) : ['Events', 'Notices', 'My Events'].includes(section) ? (
                <Events {...ui} section={section} />
              ) : ['Admin', 'Manage'].includes(section) ? (
                <Management {...ui} admin={section === 'Admin'} />
              ) : (
                <Directory {...ui} section={section} sit={sit} />
              )}
            </div>
          </aside>
        </>
      )}
      <div role="status" className={toast ? 'toast' : ''}>
        {toast}
      </div>
    </main>
  )
}
