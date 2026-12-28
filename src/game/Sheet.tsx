'use client'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import css from './panel.module.css'
import hub from './hub.module.css'

/** A panel over the game. Escape, Close and a click outside all close it, after asking if something is unsaved. */
export default function Sheet({
  title,
  onClose,
  unsaved = false,
  children,
}: {
  title: string
  onClose: () => void
  unsaved?: boolean
  children: ReactNode
}) {
  const panel = useRef<HTMLElement>(null)
  const [asking, ask] = useState(false)
  const leave = useCallback(() => (unsaved ? ask(true) : onClose()), [unsaved, onClose])
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panel.current?.focus()
    return () => before?.focus?.()
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && leave()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [leave])
  return (
    <div className={css.back} onClick={leave}>
      <section
        ref={panel}
        tabIndex={-1}
        style={{ outline: 'none' }}
        className={css.panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={hub.head}>
          <h1>{title}</h1>
          <button onClick={leave}>Close</button>
        </div>
        {asking && unsaved && (
          <div className={hub.actions} role="alert">
            <span className={css.warn}>You have not saved what you wrote.</span>
            <button autoFocus className={css.main} onClick={() => ask(false)}>
              Keep writing
            </button>
            <button onClick={onClose}>Close without saving</button>
          </div>
        )}
        {children}
      </section>
    </div>
  )
}
