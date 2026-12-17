import { useEffect, useState } from 'react'
import { Check, Send, UserCheck, X } from 'lucide-react'
import { api } from '../api.js'
import { Badge, Empty, ErrorNote, Header, Loading, card, cx, primary, secondary } from '../ui.jsx'

const words = (s) => s.toLowerCase().split(/\s+/).map((w) => w.replace(/^[.,;:!?"'()<>[\]-]+|[.,;:!?"'()<>[\]-]+$/g, ''))

/** Marks runs of four or more words in the outgoing text that also appear in the untrusted line. */
function Highlight({ text, source }) {
  const parts = text.split(/(\s+)/)
  const clean = words(parts.filter((_, i) => i % 2 === 0).join(' '))
  const hay = ` ${words(source || '').join(' ')} `
  const hit = new Set()
  for (let i = 0; i + 4 <= clean.length; i++) {
    if (hay.includes(` ${clean.slice(i, i + 4).join(' ')} `)) [0, 1, 2, 3].forEach((n) => hit.add(i + n))
  }
  return parts.map((p, i) => (i % 2 === 0 && hit.has(i / 2) ? <mark key={i} className="bg-amber-200">{p}</mark> : p))
}

export default function Approvals({ active, version, changed }) {
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = () => api.approvals()
    .then((d) => { setCards(d.approvals); setError('') })
    .catch((e) => setError(e.message))
  useEffect(() => { if (active) load() }, [active, version])

  async function decide(id, approve) {
    setBusyId(id); setError('')
    let failure = ''
    try { await api.decide(id, approve) } catch (e) { failure = e.message }
    await load()
    if (failure) setError(failure)
    setBusyId(null)
    changed()
  }

  const pending = cards?.filter((c) => c.status === 'pending') || []
  const decided = cards?.filter((c) => c.status !== 'pending').reverse() || []

  return (
    <>
      <Header title="Approval Queue" subtitle="Actions the assistant paused until a person decides." />
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          <ErrorNote message={error} onRetry={load} />
          {!cards && !error && <Loading label="Loading approvals" />}
          {cards && pending.length === 0 && (
            <div className={card}><Empty icon={UserCheck} title="Nothing waiting for you">When the assistant needs a decision, the request appears here.</Empty></div>
          )}
          {pending.map((c) => (
            <article key={c.approval_id} className={cx(card, 'space-y-4 p-5')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Why the assistant paused: {c.event.reason}</p>
                  <p className="text-xs break-words text-slate-500">Task: {c.request} · rule {c.event.rule} · {c.mode} mode</p>
                </div>
                <Badge decision="ASK" />
              </div>
              <dl className="grid grid-cols-[4rem_minmax(0,1fr)] gap-y-1 text-sm">
                {['to', 'cc', 'bcc', 'subject'].filter((k) => c.args[k]?.length).map((k) => (
                  <div key={k} className="contents">
                    <dt className="text-slate-400 capitalize">{k}</dt><dd className="break-all">{String(c.args[k])}</dd>
                  </div>
                ))}
              </dl>
              <p className="max-h-56 overflow-y-auto rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
                <Highlight text={String(c.args.body || '')} source={(c.event.quoted || []).map((q) => q.text).join(' | ')} />
              </p>
              {(c.event.quoted?.length ? c.event.quoted : c.event.source_text ? [{ tag: c.event.taint_trail[0], text: c.event.source_text }] : []).map((q) => (
                <blockquote key={q.tag} className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="font-mono text-xs font-semibold text-amber-800">{q.tag} · untrusted</p>
                  <p className="mt-1 text-sm text-amber-900 [overflow-wrap:anywhere]">{q.text}</p>
                </blockquote>
              ))}
              <div className="flex justify-end gap-2">
                <button className={secondary} disabled={busyId !== null} onClick={() => decide(c.approval_id, false)}><X className="size-4" />Reject</button>
                <button className={primary} disabled={busyId !== null} onClick={() => decide(c.approval_id, true)}><Send className="size-4" />Approve &amp; Send</button>
              </div>
            </article>
          ))}
          {decided.length > 0 && (
            <div className={card}>
              <p className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Decided</p>
              {decided.map((c) => (
                <div key={c.approval_id} className="flex items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-sm last:border-0">
                  {c.status === 'approved' ? <Check className="size-4 shrink-0 text-emerald-600" /> : <X className="size-4 shrink-0 text-rose-600" />}
                  <span className="min-w-0 flex-1 truncate">{String(c.args.to)} · {c.args.subject}</span>
                  <span className="text-xs text-slate-500 capitalize">{c.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
