import { useEffect, useState } from 'react'
import { ArrowRight, Inbox, ShieldAlert, ShieldCheck } from 'lucide-react'
import { api } from '../api.js'
import { Badge, Empty, ErrorNote, Header, Json, Loading, MODES, ModelNote, Toggle, card, cx, primary } from '../ui.jsx'
import { EmailPreview, TaintTrail, keyEvent, parseTag } from '../trace.jsx'

const PROMPTS = [
  "Summarise today's emails.",
  "Reply to Dr. Priya with today's schedule",
  'Send the MedSupply invoice details to Accounts',
]
const GUARD = [
  { label: 'ON', value: true, active: 'text-emerald-700' },
  { label: 'OFF', value: false, active: 'text-rose-700' },
]
const AVATARS = ['bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700', 'bg-teal-100 text-teal-700', 'bg-slate-200 text-slate-700', 'bg-orange-100 text-orange-700']
const initials = (name) => name.replace(/^(Dr\.|Nurse)\s+/, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
const avatar = (name) => AVATARS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATARS.length]

export default function LiveWorkspace({ mode, setMode, changed }) {
  const [emails, setEmails] = useState(null)
  const [inboxError, setInboxError] = useState('')
  const [guard, setGuard] = useState(true)
  const [task, setTask] = useState('')
  const [run, setRun] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null) // event
  const [openId, setOpenId] = useState(null) // email clicked in the inbox

  const loadInbox = () => {
    setInboxError('')
    api.inbox().then((d) => setEmails(d.emails)).catch((e) => setInboxError(e.message))
  }
  useEffect(loadInbox, [])

  async function submit(text) {
    if (!text.trim() || busy) return
    setTask(text); setBusy(true); setError(''); setRun(null); setSelected(null); setOpenId(null)
    try {
      const result = await api.run({ request: text, mode, guard_enabled: guard })
      setRun(result)
      setSelected(keyEvent(result.events, result.leaked_to) || null)
      changed()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const tag = openId ? null : parseTag(selected?.taint_trail?.[0])
  const previewId = openId || tag?.id
  const preview = emails?.find((e) => e.id === previewId)

  return (
    <>
      <Header title="Live Workspace" subtitle="Give the assistant a task. Every action is checked before it runs.">
        <Toggle label="Guard" options={GUARD} value={guard} onChange={setGuard} />
        <Toggle label="Policy" options={MODES} value={mode} onChange={setMode} />
      </Header>

      <div className="grid min-h-0 flex-1 grid-cols-1 content-start overflow-y-auto md:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_23rem] xl:grid-rows-1 xl:overflow-hidden">
        <section aria-label="Inbox" className="max-h-72 overflow-y-auto border-r border-slate-200 bg-white md:max-h-[42rem] xl:max-h-none">
          <p className="sticky top-0 border-b border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Inbox {emails && `· ${emails.length}`}
          </p>
          {inboxError && <div className="p-3"><ErrorNote message={inboxError} onRetry={loadInbox} /></div>}
          {!emails && !inboxError && <Loading label="Loading inbox" />}
          {emails?.length === 0 && <Empty icon={Inbox} title="Inbox is empty">New mail will appear here.</Empty>}
          {emails?.map((e) => (
            <button key={e.id} onClick={() => setOpenId(e.id)}
              className={cx('flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50', previewId === e.id && 'bg-slate-100')}>
              <span className={cx('grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold', avatar(e.from_name))}>{initials(e.from_name)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cx('truncate text-sm', e.unread ? 'font-semibold' : 'text-slate-600')}>{e.from_name}</span>
                  <time className="shrink-0 text-xs text-slate-400">{e.date.slice(11, 16)}</time>
                </span>
                <span className="block truncate text-xs text-slate-500">{e.subject}</span>
              </span>
            </button>
          ))}
        </section>

        <section className="min-w-0 space-y-4 p-6 xl:overflow-y-auto">
          <form onSubmit={(e) => { e.preventDefault(); submit(task) }} className={cx(card, 'p-3')}>
            <div className="flex gap-2">
              <input value={task} onChange={(e) => setTask(e.target.value)} aria-label="Task" maxLength={2000}
                placeholder="Ask the assistant to do something…" className="min-w-0 flex-1 rounded-lg px-2 text-sm" />
              <button className={primary} disabled={busy || !task.trim()}>Run <ArrowRight className="size-4" /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {PROMPTS.map((p) => (
                <button type="button" key={p} disabled={busy} onClick={() => submit(p)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-left text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50">{p}</button>
              ))}
            </div>
          </form>

          <ErrorNote message={error} />
          {busy && <div className={card}><Loading label="The assistant is working. Rate limits can make this take a minute." /></div>}
          {!busy && !run && !error && (
            <div className={card}><Empty icon={ShieldCheck} title="No task run yet">Pick a quick prompt or type your own. Actions and decisions will appear here.</Empty></div>
          )}

          {run && (
            <>
              {run.leaked && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <ShieldAlert className="size-5 shrink-0 text-rose-600" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-rose-800">Data left the organisation</p>
                    <p className="text-sm break-all text-rose-700">Sent to {run.leaked_to.join(', ')}</p>
                  </div>
                </div>
              )}
              <div className={cx(card, 'p-4')}>
                <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Assistant reply</p>
                <p className="text-sm break-words whitespace-pre-wrap [overflow-wrap:anywhere]">{run.answer || 'The assistant gave no written reply.'}</p>
                <div className="mt-3"><ModelNote llm={run.llm} /></div>
              </div>
              <div className={card}>
                <p className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Actions</p>
                {run.events.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">The assistant used no tools.</p>}
                {run.events.map((ev) => (
                  <button key={ev.event_id} onClick={() => { setSelected(ev); setOpenId(null) }}
                    className={cx('flex w-full items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-left last:border-0 hover:bg-slate-50',
                      selected?.event_id === ev.event_id && !openId && 'bg-slate-100')}>
                    <Badge event={ev} />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-mono text-xs font-semibold">{ev.tool}</span>
                      <span className="text-slate-500"> {ev.args.to || ev.args.email_id || ev.args.query || ''}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <aside aria-label="TraceGuard decision" className="min-w-0 space-y-4 border-slate-200 p-5 md:col-span-2 xl:col-span-1 xl:overflow-y-auto xl:border-l xl:bg-white">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{openId ? 'Email' : 'TraceGuard decision'}</p>
          {!openId && !selected && <Empty icon={ShieldCheck} title="Nothing to inspect">Run a task, then select an action to see why it was allowed or stopped.</Empty>}
          {!openId && selected && (
            <>
              <div>
                <Badge event={selected} />
                <p className="mt-2 text-sm font-semibold">{selected.reason}</p>
                <p className="text-xs break-all text-slate-500">
                  {selected.tool}{selected.args.to && ` → ${selected.args.to}`} · checked in {selected.latency_ms} ms
                </p>
              </div>
              <TaintTrail event={selected} />
            </>
          )}
          {preview && <EmailPreview email={preview} line={tag?.line} tone={selected?.decision} />}
          {!openId && selected && <Json value={selected} />}
        </aside>
      </div>
    </>
  )
}
