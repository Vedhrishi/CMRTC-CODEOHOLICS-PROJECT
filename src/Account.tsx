import { useState } from 'react'
import { UI, Portrait, Row } from './ui'
import { Links } from './Directory'
import { platforms, application, date } from './model'
import { cloud, local } from './client'
import { look, shirts, skins } from './world/avatar'
import { z } from 'zod'
function Edit({ v, run, go, tell }: UI) {
  const [draft, change] = useState<z.infer<typeof application>>(
    () =>
      v.me || {
        name: '',
        roll: '',
        department: '',
        batch: 2027,
        status: 'Student',
        section: '',
        bio: '',
        interests: '',
        company: '',
        job: '',
        public: false,
        social: false,
        showCompany: false,
        hidden: false,
        presence: false,
        links: {},
        avatar: look(),
      },
  )
  const [preview, show] = useState(false)
  const fields = {
    name: 'Full name',
    roll: 'Roll number (private)',
    department: 'Department',
    batch: 'Graduation year',
    section: 'Section (optional)',
    bio: 'Bio',
    interests: 'Interests',
    company: 'Company (optional)',
    job: 'Role (optional)',
  }
  const options = {
    public: 'List my profile publicly',
    showCompany: 'Show my company and role',
    social: 'Display social links',
    presence: 'Share live virtual presence',
    hidden: 'Hide my profile and presence',
  }
  const a = draft.avatar
  if (preview)
    return (
      <>
        <Portrait size={96} a={a} />
        <h2>{draft.name}</h2>
        <p>
          {draft.showCompany && draft.company ? draft.company + ' · ' : ''}Batch {draft.batch} ·{' '}
          {draft.department}
        </p>
        <p>{draft.bio}</p>
        <p>{draft.interests}</p>
        {draft.social && <Links links={application.safeParse(draft).success ? draft.links : {}} />}
        <button onClick={() => show(false)}>Back to editing</button>
      </>
    )
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        let parsed = application.safeParse(draft)
        if (!parsed.success) {
          let issue = parsed.error.issues[0]
          tell(issue.path.join(' ') + ' · ' + issue.message)
          return
        }
        if (
          await run({ op: 'apply', value: parsed.data }, 'Profile saved. Check your verification inbox.')
        )
          go('Account')
      }}
    >
      <Portrait a={a} size={96} />
      {(['skin', 'hair', 'shirt'] as const).map((k, i) => (
        <div key={k}>
          <h3>{['Skin tone', 'Hair', 'Outfit'][i]}</h3>
          <div className="flex gap-1 flex-wrap">
            {[skins, ['Short', 'Bun', 'Curls', 'Cap'], shirts][i].map((s, j) => (
              <button
                key={s}
                type="button"
                className={'swatch ' + (a[k] === j ? 'chosen' : '')}
                aria-label={k + ' ' + j}
                aria-pressed={a[k] === j}
                style={{ background: k === 'hair' ? '#fff' : s }}
                onClick={() => change({ ...draft, avatar: { ...a, [k]: j } })}
              >
                {k === 'hair' ? s : k === 'shirt' && j === 7 ? 'C' : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      {(['bag', 'glasses'] as const).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={a[k]}
            onChange={() => change({ ...draft, avatar: { ...a, [k]: !a[k] } })}
          />
          {k === 'bag' ? 'Backpack' : 'Glasses'}
        </label>
      ))}
      <p>Identity changes require a new review. Use sample details in demo mode.</p>
      <label>
        Membership
        <select
          value={draft.status}
          onChange={(e) => change({ ...draft, status: e.target.value as 'Student' | 'Alumni' })}
        >
          <option>Student</option>
          <option>Alumni</option>
        </select>
      </label>
      {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
        <label key={k}>
          {fields[k]}
          <input
            required={['name', 'roll', 'department', 'batch'].includes(k)}
            type={k === 'batch' ? 'number' : 'text'}
            value={draft[k]}
            onChange={(e) =>
              change({ ...draft, [k]: k === 'batch' ? Number(e.target.value) : e.target.value })
            }
          />
        </label>
      ))}
      {platforms.map((k) => (
        <label key={k}>
          {k}
          <input
            type="url"
            placeholder="https://"
            value={draft.links[k] || ''}
            onChange={(e) => change({ ...draft, links: { ...draft.links, [k]: e.target.value } })}
          />
        </label>
      ))}
      <h3>Privacy</h3>
      {(Object.keys(options) as (keyof typeof options)[]).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={draft[k]}
            onChange={() => change({ ...draft, [k]: !draft[k] })}
          />
          {options[k]}
        </label>
      ))}
      <button type="button" onClick={() => show(true)}>
        Preview profile
      </button>
      <button className="primary">Save & submit</button>
    </form>
  )
}
export default function Account(ui: UI & { section: string }) {
  const { v, go, run, tell } = ui,
    m = v.me
  if (ui.section === 'Edit') return <Edit {...ui} />
  function redirect() {
    const next = sessionStorage.getItem('return')
    sessionStorage.removeItem('return')
    if (next) history.replaceState({}, '', location.protocol === 'file:' ? '#' + next : '/' + next)
    location.reload()
  }
  return (
    <>
      {local && (
        <article>
          <h2>Local demo</h2>
          <p>Fictional profiles and events. Switch roles in this tab.</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries({
              guest: 'Guest',
              member: 'Member',
              lead: 'Club lead',
              admin: 'Admin',
              pending: 'Applicant',
              second: 'Member 2',
              visitor: 'New applicant',
            }).map(([id, label]) => (
              <button
                key={id}
                className={(v.user || 'guest') === id ? 'primary' : ''}
                onClick={() => {
                  sessionStorage.setItem('role', id)
                  redirect()
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </article>
      )}
      {m && (
        <>
          <Portrait a={m.avatar} size={76} />
          <h2>{m.name}</h2>
          <article>
            Verification · <b>{m.state}</b>
            <p>{m.reason}</p>
          </article>
        </>
      )}
      {v.user && (!v.admin || m) && m?.state !== 'suspended' && (
        <button onClick={() => go('Edit')}>
          {!m ? 'Apply for membership' : v.active ? 'Edit profile & privacy' : 'Edit and resubmit'}
        </button>
      )}
      {v.active && <Row title="My Events" sub="Passes & waitlists" onClick={() => go('My Events')} />}
      {v.admin && <Row title="Admin dashboard" onClick={() => go('Admin')} />}
      {(v.lead.length > 0 || v.admin) && <Row title="Club management" onClick={() => go('Manage')} />}
      {v.user && (
        <>
          <h3>Verification inbox & updates</h3>
          {v.messages.length === 0 && <p>No messages yet.</p>}
          {v.messages.map((n) => (
            <article key={n.id}>
              {n.text}
              <small>{date(n.at)}</small>
            </article>
          ))}
          {m?.blocks.map((id) => (
            <button key={id} onClick={() => void run({ op: 'block', id })}>
              Unblock member · {id.slice(-6)}
            </button>
          ))}
        </>
      )}
      {!local && !v.user && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const email = String(new FormData(e.currentTarget).get('email'))
            if (cloud) {
              const next = sessionStorage.getItem('return') || 'Account'
              const { error } = await cloud.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: location.origin + '/' + next },
              })
              tell(error?.message || 'Check your email for the verification link.')
            }
          }}
        >
          <h2>Join or sign in</h2>
          <p>
            Verify your email first. Alumni can use a personal email. Campus admins review applications
            separately.
          </p>
          <label>
            Email
            <input type="email" required name="email" />
          </label>
          <button className="primary">Email me a sign-in link</button>
        </form>
      )}
      {cloud && v.user && (
        <button
          onClick={async () => {
            await cloud?.auth.signOut()
            location.assign('/')
          }}
        >
          Sign out
        </button>
      )}
      {v.user && (
        <button
          className="danger"
          onClick={async () => {
            if (
              confirm('Permanently delete your account and reservations?') &&
              (await run({ op: 'delete' }))
            ) {
              sessionStorage.removeItem('role')
              await cloud?.auth.signOut()
              redirect()
            }
          }}
        >
          Delete account
        </button>
      )}
      {local && v.admin && (
        <button
          className="danger"
          onClick={async () => {
            if (
              confirm('Reset all fictional people, event dates and reservations?') &&
              (await run({ op: 'resetDemo' }))
            )
              location.reload()
          }}
        >
          Reset demo data
        </button>
      )}
      <button onClick={() => go('About')}>About & credits</button>
    </>
  )
}
