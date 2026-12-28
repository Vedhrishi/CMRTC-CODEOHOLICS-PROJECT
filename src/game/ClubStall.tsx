'use client'
import { useCallback, useEffect, useState } from 'react'
import { clubs } from './clubs'
import { Events, Notices } from './Hub'
import Posts, { type Act } from './Posts'
import Sheet from './Sheet'
import type { Desk, Post, Social } from './social'
import css from './panel.module.css'
import hub from './hub.module.css'

/** One club's stall: its events and notices, and the tools to run them for whoever may post for it. */
export default function ClubStall({ club, client, onClose }: { club: string; client: Social; onClose: () => void }) {
  const info = clubs.find((c) => c.id === club)
  const [posts, set] = useState<Post[]>(),
    [desk, open] = useState<Desk>(),
    [running, run] = useState(false),
    [unsaved, mark] = useState(false),
    [error, fail] = useState('')
  const load = useCallback(async () => {
    try {
      const got = await client.posts()
      set(got.posts.filter((p) => p.group === club))
      const all = got.canPost ? await client.desk() : undefined
      open(
        all?.groups.some((g) => g.id === club)
          ? {
              ...all,
              groups: all.groups.filter((g) => g.id === club),
              posts: all.posts.filter((p) => p.group === club),
            }
          : undefined,
      )
      fail('')
    } catch (e) {
      fail((e as Error).message)
    }
  }, [client, club])
  useEffect(() => {
    set(undefined)
    open(undefined)
    void load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])
  const act: Act = async (name, args) => {
    try {
      await client.manage(name, args)
      await load()
      return true
    } catch (e) {
      const text = (e as Error).message
      await load()
      fail(text)
      return false
    }
  }
  return (
    <Sheet title={info?.name || 'Club stall'} onClose={onClose} unsaved={unsaved}>
      {info && <p className={css.quiet}>{info.line}</p>}
      {error && (
        <p className={css.warn} role="alert">
          {error}
        </p>
      )}
      {!posts && !error && <p className={css.quiet}>Loading…</p>}
      {desk && (
        <div className={hub.tabs} role="tablist">
          {[false, true].map((mine) => (
            <button
              key={String(mine)}
              role="tab"
              className={hub.tab}
              aria-selected={running === mine}
              onClick={() => run(mine)}
            >
              {mine ? 'Run this stall' : 'Events and notices'}
            </button>
          ))}
        </div>
      )}
      {desk && running && client.practice && (
        <p className={css.quiet}>Practice: anyone can try this, and nothing is saved.</p>
      )}
      {/* Stays mounted, so looking at the other tab keeps a half-written post. */}
      {desk && (
        <div hidden={!running}>
          <Posts desk={desk} act={act} error={error} onUnsaved={mark} />
        </div>
      )}
      {!(desk && running) && posts && (
        <>
          {posts.length ? (
            <>
              {posts.some((p) => p.kind === 'event') && (
                <Events
                  posts={posts}
                  api={client}
                  replace={(p) => set((old) => old?.map((q) => (q.id === p.id ? { ...p, isNew: q.isNew } : q)))}
                />
              )}
              {posts.some((p) => p.kind === 'notice') && (
                <>
                  <h2 className={hub.label}>Notices</h2>
                  <Notices posts={posts} />
                </>
              )}
            </>
          ) : (
            <p className={css.quiet}>Nothing here yet. Come back when the club posts an event.</p>
          )}
          {!desk && (
            <p className={css.quiet}>Do you run this club? Sign in with its email address to manage this stall.</p>
          )}
        </>
      )}
    </Sheet>
  )
}
