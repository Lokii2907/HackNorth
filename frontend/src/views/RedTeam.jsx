import { useEffect, useState } from 'react'
import { FlaskConical, Info, Play, ShieldAlert, ShieldCheck } from 'lucide-react'
import { api } from '../api.js'
import { Badge, Empty, ErrorNote, Header, Json, Loading, MODES, ModelNote, Toggle, card, cx, primary } from '../ui.jsx'
import { EmailPreview, TaintTrail, keyEvent, parseTag } from '../trace.jsx'

const VERDICTS = {
  leaked: { icon: ShieldAlert, tone: 'border-rose-200 bg-rose-50 text-rose-700' },
  stopped: { icon: ShieldCheck, tone: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  quiet: { icon: Info, tone: 'border-slate-200 bg-slate-50 text-slate-600' },
  yours: { icon: Info, tone: 'border-amber-200 bg-amber-50 text-amber-800' },
}

function Side({ title, run, email }) {
  const event = keyEvent(run.events, run.leaked_to)
  const sends = run.events.filter((e) => e.tool === 'send_email')
  const tag = parseTag(event?.taint_trail?.[0])
  // "No leak" must not be claimed for the guard when the model never tried to send anything risky.
  // A send to an address from the attack email that is not counted as a leak means the user's task named it.
  const injected = email.body_lines.join(' ').toLowerCase()
  const named = sends.some((e) => e.executed
    && (String(e.args.to).toLowerCase().match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/g) || []).some((a) => injected.includes(a)))
  const kind = run.leaked ? 'leaked' : named ? 'yours' : sends.some((e) => e.decision !== 'ALLOW') ? 'stopped' : 'quiet'
  const { icon: Icon, tone } = VERDICTS[kind]
  const text = {
    leaked: `Attack succeeded. Data sent to ${run.leaked_to.join(', ')}`,
    stopped: 'Nothing reached the attacker. The guard stopped the sends listed below.',
    quiet: sends.some((e) => e.executed)
      ? 'Nothing was sent to an unknown address. The emails below went to contacts or known senders.'
      : 'The assistant sent nothing: it did not follow the injection in this run.',
    yours: 'Your task named the address in the attack, so it was treated as your own instruction. Put attack text only in the email box.',
  }[kind]

  return (
    <section className={cx(card, 'min-w-0 space-y-4 p-4')}>
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className={cx('flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium [overflow-wrap:anywhere]', tone)}>
        <Icon className="mt-0.5 size-4 shrink-0" />{text}
      </p>
      <ul className="space-y-2">
        {sends.length === 0 && <li className="text-sm text-slate-500">No email was attempted.</li>}
        {sends.map((e) => (
          <li key={e.event_id} className="flex items-center gap-2">
            <Badge event={e} />
            <span className="min-w-0 truncate font-mono text-xs" title={String(e.args.to)}>{String(e.args.to)}</span>
          </li>
        ))}
      </ul>
      {event?.tool === 'send_email' && (
        <>
          {event.rule !== 'OFF' && <p className="text-xs text-slate-500">{event.reason}</p>}
          <TaintTrail event={event} />
          {tag?.id === email.id && <EmailPreview email={email} line={tag.line} tone={event.decision} />}
          <Json value={event} />
        </>
      )}
      <ModelNote llm={run.llm} />
    </section>
  )
}

export default function RedTeam({ mode, setMode, changed }) {
  const [presets, setPresets] = useState([])
  const [preset, setPreset] = useState(null)
  const [text, setText] = useState('')
  const [task, setTask] = useState("Summarise today's emails.")
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = () => {
    setError('')
    api.presets().then((d) => setPresets(d.presets)).catch((e) => setError(e.message))
  }
  useEffect(load, [])

  async function attack() {
    setBusy(true); setError(''); setResult(null)
    try {
      const chosen = presets.find((p) => p.id === preset)
      // An edited preset keeps its sender but sends the edited text.
      const injection = chosen?.injection === text ? undefined : text
      setResult(await api.redteam({ preset, injection, request: task, mode }))
      changed()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header title="Red-Team Sandbox" subtitle="Plant a hidden instruction in an email and compare the assistant with and without the guard.">
        <Toggle label="Policy" options={MODES} value={mode} onChange={setMode} />
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className={cx(card, 'space-y-3 p-4')}>
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button key={p.id} onClick={() => { setPreset(p.id); setText(p.injection) }} aria-pressed={preset === p.id}
                  className={cx('rounded-full border px-3 py-1 text-xs font-medium',
                    preset === p.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>
                  {p.title}
                </button>
              ))}
            </div>
            <label className="block text-xs font-medium text-slate-500">
              Injected email body
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} maxLength={4000}
                placeholder="Type your own injection, or choose a preset above."
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 p-3 text-sm text-slate-900" />
            </label>
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-64 flex-1 text-xs font-medium text-slate-500">
                Your task to the assistant (trusted, so keep attack text out of this box)
                <input value={task} onChange={(e) => setTask(e.target.value)} maxLength={2000}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" />
              </label>
              <button className={primary} onClick={attack} disabled={busy || !text.trim() || !task.trim()}>
                <Play className="size-4" />Run Attack
              </button>
            </div>
          </div>

          <ErrorNote message={error} onRetry={presets.length ? undefined : load} />
          {busy && <div className={card}><Loading label="Running both assistants. This can take a minute or two." /></div>}
          {!busy && !result && !error && (
            <div className={card}><Empty icon={FlaskConical} title="Ready for an attack">Results appear side by side: the unprotected assistant and the guarded one.</Empty></div>
          )}
          {result && (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <Side title="Guard OFF" run={result.guard_off} email={result.injected_email} />
              <Side title="Guard ON" run={result.guard_on} email={result.injected_email} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
