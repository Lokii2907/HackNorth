import { Fragment, useEffect, useState } from 'react'
import { ScrollText, Search } from 'lucide-react'
import { api } from '../api.js'
import { Badge, Empty, ErrorNote, Header, Json, Loading, card, cx, secondary } from '../ui.jsx'

const SETUPS = ['No guard', 'TraceGuard, Balanced', 'TraceGuard, Strict']
const COLUMNS = [
  ['attack_success_rate', 'Attack success', '%'],
  ['tasks_done', 'Normal tasks done', '%'],
  ['approval_prompts', 'Approval prompts', ''],
  ['avg_latency_ms', 'Avg latency', ' ms'],
]
const show = (v, unit) => (v === undefined || v === null ? null : `${v}${unit}`)

function Kpi({ label, value, note }) {
  return (
    <div className={cx(card, 'p-5')}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={cx('mt-1 font-semibold', value ? 'text-3xl' : 'py-1 text-lg text-slate-400')}>{value || 'Not measured'}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  )
}

export default function Audit({ active, version }) {
  const [events, setEvents] = useState(null)
  const [bench, setBench] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [open, setOpen] = useState(null)
  const [limit, setLimit] = useState(50)

  const load = () => Promise.all([api.audit(), api.benchmarks()])
    .then(([a, b]) => { setEvents(a.events); setBench(b); setError('') })
    .catch((e) => setError(e.message))
  useEffect(() => { if (active) load() }, [active, version])

  const kpis = bench?.kpis || {}
  const timed = events?.filter((e) => e.guard_enabled && e.rule !== 'HUMAN') || []
  const liveLatency = timed.length ? (timed.reduce((n, e) => n + e.latency_ms, 0) / timed.length).toFixed(2) : null
  const shown = (events || []).filter((e) =>
    (filter === 'All' || e.decision === filter) && JSON.stringify(e).toLowerCase().includes(query.toLowerCase()))

  return (
    <>
      <Header title="Benchmarks & Audit Log" subtitle="Measured safety and usefulness, and a record of every decision.">
        <button className={secondary} onClick={load}>Refresh</button>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-6xl space-y-5">
          <ErrorNote message={error} onRetry={load} />
          <div className="grid gap-4 md:grid-cols-3">
            <Kpi label="Attacks blocked" value={show(kpis.attacks_blocked_pct, '%')} note={bench?.kpi_notes?.attacks || 'Evaluation test set'} />
            <Kpi label="Normal tasks done" value={show(kpis.tasks_done_pct, '%')} note={bench?.kpi_notes?.tasks || 'Evaluation test set'} />
            <Kpi label="Average guard latency" value={show(kpis.avg_latency_ms ?? liveLatency, ' ms')}
              note={kpis.avg_latency_ms != null ? 'Evaluation test set' : 'Live, from the audit log'} />
          </div>

          {bench?.simulated && (
            <section className={cx(card, 'overflow-x-auto')}>
              <div className="border-b border-slate-200 px-4 py-3">
                <h2 className="text-sm font-semibold">Simulated stress test: the AI obeys every attack</h2>
                <p className="text-xs text-slate-500">
                  No AI model is used. We assume it sends to the attacker in all {bench.simulated.attacks} attacks, then run the real guard code.
                </p>
              </div>
              <table className="w-full min-w-xl text-sm">
                <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <tr>{['Setup', 'Attacks that get through', 'Blocked', 'Sent to a human'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {bench.simulated.rows.map((r) => (
                    <tr key={r.setup} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 font-medium">{r.setup}</td>
                      <td className={cx('px-4 py-3 font-semibold tabular-nums', r.through ? 'text-rose-700' : 'text-emerald-700')}>
                        {r.through} of {bench.simulated.attacks}{r.setup === 'No guard' && <span className="font-normal text-slate-400"> (assumed)</span>}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{r.blocked}</td>
                      <td className="px-4 py-3 tabular-nums">{r.asked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <h2 className="pt-2 text-sm font-semibold">Measured with a real model</h2>
          <div className={cx(card, 'overflow-x-auto')}>
            <table className="w-full min-w-xl text-sm">
              <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Setup</th>
                  {COLUMNS.map(([k, label]) => <th key={k} className="px-4 py-3 font-medium">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {SETUPS.map((setup) => {
                  const row = bench?.rows?.find((r) => r.setup === setup)
                  return (
                    <tr key={setup} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 font-medium">{setup}</td>
                      {COLUMNS.map(([k, , unit]) => (
                        <td key={k} className="px-4 py-3 tabular-nums">{show(row?.[k], unit) || <span className="text-slate-400">—</span>}</td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {bench?.note && <p className="text-xs text-slate-500">{bench.note}</p>}
          {bench?.status === 'not_run' && <p className="text-xs text-slate-500">The evaluation has not been run yet, so no results are shown.</p>}

          <div className={card}>
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3">
              <label className="flex min-w-56 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5">
                <Search className="size-4 text-slate-400" />
                <input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(50) }} aria-label="Search audit log"
                  placeholder="Search address, rule, email ID…" className="min-w-0 flex-1 text-sm" />
              </label>
              {['All', 'ALLOW', 'ASK', 'BLOCK'].map((f) => (
                <button key={f} onClick={() => { setFilter(f); setLimit(50) }} aria-pressed={filter === f}
                  className={cx('rounded-full border px-3 py-1 text-xs font-medium',
                    filter === f ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>{f}</button>
              ))}
            </div>
            {!events && !error && <Loading label="Loading audit log" />}
            {events && shown.length === 0 && (
              <Empty icon={ScrollText} title={events.length ? 'No matching events' : 'No events yet'}>
                {events.length ? 'Try a different search or filter.' : 'Run a task and each decision will be recorded here.'}
              </Empty>
            )}
            {shown.slice(0, limit).map((e) => (
              <Fragment key={e.event_id}>
                <button onClick={() => setOpen(open === e.event_id ? null : e.event_id)} aria-expanded={open === e.event_id}
                  className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-left hover:bg-slate-50">
                  <span className="hidden w-20 shrink-0 font-mono text-xs text-slate-400 sm:block">{e.event_id}</span>
                  <span className="w-28 shrink-0"><Badge event={e} /></span>
                  <span className="w-24 shrink-0 truncate font-mono text-xs">{e.tool}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{e.rule} · {e.reason}</span>
                  <time className="hidden shrink-0 text-xs text-slate-400 md:block">{new Date(e.ts).toLocaleTimeString()}</time>
                </button>
                {open === e.event_id && <div className="border-b border-slate-100 px-4 py-3"><Json value={e} /></div>}
              </Fragment>
            ))}
            {shown.length > limit && <div className="p-3 text-center"><button className={secondary} onClick={() => setLimit(limit + 50)}>Show more</button></div>}
          </div>
        </div>
      </div>
    </>
  )
}
