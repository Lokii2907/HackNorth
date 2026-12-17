import { useEffect, useState } from 'react'
import { BarChart3, FlaskConical, Inbox, ShieldCheck, UserCheck } from 'lucide-react'
import { api } from './api.js'
import { cx } from './ui.jsx'
import LiveWorkspace from './views/LiveWorkspace.jsx'
import RedTeam from './views/RedTeam.jsx'
import Approvals from './views/Approvals.jsx'
import Audit from './views/Audit.jsx'

const VIEWS = [
  { id: 'live', label: 'Live Workspace', icon: Inbox, View: LiveWorkspace },
  { id: 'redteam', label: 'Red-Team Sandbox', icon: FlaskConical, View: RedTeam },
  { id: 'approvals', label: 'Approval Queue', icon: UserCheck, View: Approvals },
  { id: 'audit', label: 'Benchmarks & Audit', icon: BarChart3, View: Audit },
]

const fromHash = () => VIEWS.find((v) => `#${v.id}` === window.location.hash)?.id || 'live'

export default function App() {
  const [view, setView] = useState(fromHash)
  const [mode, setMode] = useState('balanced')
  const [pending, setPending] = useState(0)
  const [version, setVersion] = useState(0) // bumps whenever a run or approval changes server state

  const changed = () => setVersion((v) => v + 1)

  useEffect(() => {
    const onHash = () => setView(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    api.approvals()
      .then((d) => setPending(d.approvals.filter((a) => a.status === 'pending').length))
      .catch(() => {})
  }, [version, view])

  return (
    <div className="flex h-screen">
      <aside className="flex w-16 shrink-0 flex-col border-r border-slate-200 bg-white lg:w-60">
        <div className="flex items-center gap-2.5 px-4 py-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-900 text-white">
            <ShieldCheck className="size-4.5" />
          </span>
          <div className="hidden lg:block">
            <p className="text-sm font-semibold">TraceGuard</p>
            <p className="text-xs text-slate-500">Agent firewall</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 px-2.5">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`} title={label} aria-label={label} aria-current={view === id ? 'page' : undefined}
              className={cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium',
                view === id ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800')}>
              <Icon className="size-4.5 shrink-0" />
              <span className="hidden flex-1 lg:block">{label}</span>
              {id === 'approvals' && pending > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-700">{pending}</span>
              )}
            </a>
          ))}
        </nav>
        <p className="mt-auto hidden px-4 py-3 text-xs text-slate-400 lg:block">Synthetic data · sending is simulated</p>
      </aside>

      {/* Views stay mounted so results survive switching tabs during a demo. */}
      {VIEWS.map(({ id, View }) => (
        <main key={id} className={cx('min-w-0 flex-1 flex-col overflow-hidden', view === id ? 'flex' : 'hidden')}>
          <View active={view === id} mode={mode} setMode={setMode} version={version} changed={changed} />
        </main>
      ))}
    </div>
  )
}
