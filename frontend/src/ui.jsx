import { AlertCircle, CheckCircle2, ChevronDown, Hand, Loader2, ShieldOff, ShieldX } from 'lucide-react'

export const cx = (...c) => c.filter(Boolean).join(' ')
export const card = 'rounded-xl border border-slate-200 bg-white shadow-sm'
export const button = 'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50'
export const primary = cx(button, 'bg-slate-900 text-white hover:bg-slate-700')
export const secondary = cx(button, 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50')

export const TONES = {
  ALLOW: { chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  ASK: { chip: 'bg-amber-50 text-amber-700 border-amber-200', icon: Hand },
  BLOCK: { chip: 'bg-rose-50 text-rose-700 border-rose-200', icon: ShieldX },
  OFF: { chip: 'bg-slate-100 text-slate-600 border-slate-200', icon: ShieldOff },
}

export function Badge({ event, decision = event?.decision }) {
  const off = event?.rule === 'OFF'
  const tone = TONES[off ? 'OFF' : decision]
  const Icon = tone.icon
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', tone.chip)}>
      <Icon className="size-3.5" />{off ? 'UNGUARDED' : decision}
    </span>
  )
}

export function Toggle({ label, options, value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <div role="group" aria-label={label} className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
        {options.map((o) => (
          <button key={o.label} aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            className={cx('rounded-md px-2.5 py-1 text-xs font-semibold transition',
              value === o.value ? cx('bg-white shadow-sm', o.active || 'text-slate-900') : 'text-slate-500 hover:text-slate-800')}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export const MODES = [{ label: 'Balanced', value: 'balanced' }, { label: 'Strict', value: 'strict' }]

export function Header({ title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3.5">
      <div className="min-w-0">
        <h1 className="text-base font-semibold">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </header>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <Icon className="size-8 text-slate-300" />
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="max-w-sm text-sm text-slate-500">{children}</p>
    </div>
  )
}

export function Loading({ label }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-slate-500">
      <Loader2 className="size-4 shrink-0 animate-spin" />{label}
    </div>
  )
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && <button onClick={onRetry} className="font-semibold underline">Retry</button>}
    </div>
  )
}

export function ModelNote({ llm }) {
  if (!llm) return null
  return (
    <p className={cx('text-xs break-words', llm.fallback_used ? 'text-amber-700' : 'text-slate-400')}>
      Model: <span className="font-mono">{llm.model}</span>
      {llm.fallback_used && ' (backup model: the hosted API was unavailable)'}
      {llm.cached && ' · cached reply'}
    </p>
  )
}

export function Json({ value }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-slate-500">
        <ChevronDown className="size-3.5 transition group-open:rotate-180" />Raw event (JSON)
      </summary>
      <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-xs whitespace-pre-wrap break-all text-slate-700">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  )
}
