'use client'
import { useEffect, useState } from 'react'
import { leaderboard, type Rank } from './client'
import css from './panel.module.css'

export default function Leaderboard({
  open,
  onClose,
  load = leaderboard,
}: {
  open: boolean
  onClose: () => void
  load?: () => Promise<Rank[]>
}) {
  const [rows, set] = useState<Rank[]>(),
    [error, fail] = useState('')
  useEffect(() => {
    if (!open) return
    let live = true
    const get = () =>
      load().then(
        (r) => {
          if (live) {
            set(r)
            fail('')
          }
        },
        (e: Error) => live && fail(e.message),
      )
    void get()
    const id = setInterval(get, 15000)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => {
      live = false
      clearInterval(id)
      window.removeEventListener('keydown', key)
    }
  }, [open, load, onClose])
  if (!open) return null
  return (
    <div className={css.back} onClick={onClose}>
      <section className={css.panel} role="dialog" aria-label="Leaderboard" onClick={(e) => e.stopPropagation()}>
        <h1>Leaderboard</h1>
        {error && <p className={css.warn}>{error}</p>}
        {!rows && !error && <p className={css.quiet}>Loading…</p>}
        {rows && (
          <table className={css.table}>
            <thead>
              <tr>
                <th className={css.num}>Rank</th>
                <th>Player</th>
                <th className={css.num}>Level</th>
                <th className={css.num}>Points</th>
                <th className={css.num}>Tokens</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.rank} className={r.me ? css.mine : undefined}>
                  <td className={css.num}>{r.rank}</td>
                  <td>
                    {r.name}
                    {r.me && ' (you)'} {r.online && <span className={css.quiet}>playing now</span>}
                  </td>
                  <td className={css.num}>{r.level}</td>
                  <td className={css.num}>{r.points}</td>
                  <td className={css.num}>{r.tokens}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
