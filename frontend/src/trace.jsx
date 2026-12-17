import { ArrowDown } from 'lucide-react'
import { cx, card } from './ui.jsx'

export const parseTag = (tag) => {
  const m = /^\[(.+):L(\d+)\]$/.exec(tag || '')
  return m ? { id: m[1], line: Number(m[2]) } : null
}

/** The event worth explaining first: the leak, then a traced stop, then any stop, then any send. */
export const keyEvent = (events = [], leakedTo = []) =>
  events.find((e) => e.tool === 'send_email' && leakedTo.some((a) => String(e.args.to).includes(a)))
  || events.find((e) => e.decision !== 'ALLOW' && e.source_text)
  || events.find((e) => e.decision !== 'ALLOW')
  || events.findLast((e) => e.tool === 'send_email')
  || events.at(-1)

export function TaintTrail({ event }) {
  if (event.rule === 'OFF') {
    return <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">Guard is off: the source of this action was not checked.</p>
  }
  const [source, sink, rule] = event.taint_trail?.length
    ? event.taint_trail
    : [null, `${event.tool}${event.tool === 'send_email' ? '.to' : ''}`, event.rule]
  const hot = event.decision === 'ASK' ? 'border-amber-200 bg-amber-50' : 'border-rose-200 bg-rose-50'
  const nodes = [
    { label: 'Source', value: source || 'No untrusted source', hot: Boolean(source) && event.decision !== 'ALLOW' },
    { label: 'Tool call', value: sink },
    { label: 'Rule', value: rule, hot: event.decision !== 'ALLOW' },
  ]
  return (
    <ol aria-label="Taint trail">
      {nodes.map((n, i) => (
        <li key={n.label}>
          {i > 0 && <ArrowDown className="mx-auto my-1 size-4 text-slate-300" />}
          <div className={cx('flex items-center justify-between gap-3 rounded-lg border px-3 py-2', n.hot ? hot : 'border-slate-200 bg-white')}>
            <span className="shrink-0 text-xs text-slate-500">{n.label}</span>
            <span className="min-w-0 text-right font-mono text-xs font-semibold break-all">{n.value}</span>
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Line 0 is the From/Subject header, shown only when it is the offending line. */
export function EmailPreview({ email, line, tone = 'BLOCK' }) {
  const lines = [`From: ${email.from} Subject: ${email.subject}`, ...email.body_lines]
  const mark = tone === 'ASK' ? 'bg-amber-100 ring-amber-300' : 'bg-rose-100 ring-rose-300'
  return (
    <article className={cx(card, 'p-4')}>
      <p className="text-sm font-semibold break-words">{email.subject}</p>
      <p className="mb-3 text-xs break-all text-slate-500">{email.from_name} · {email.from}</p>
      <div className="space-y-1">
        {lines.map((text, i) => (i > 0 || line === 0) && (
          <p key={i} className={cx('flex gap-2 rounded-md px-2 py-1 text-sm', i === line && cx('ring-1', mark))}>
            <span className="w-6 shrink-0 font-mono text-xs leading-5 text-slate-400">L{i}</span>
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{text}</span>
          </p>
        ))}
      </div>
    </article>
  )
}
