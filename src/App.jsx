import React, { useState, useEffect } from 'react'
import Module1 from './components/Module1'
import Module2 from './components/Module2'
import Module3 from './components/Module3'
import Module4 from './components/Module4'
import { formatDate, getCurrentSession } from './utils/storage'

const TABS = [
  { id: 0, label: 'Analisis', icon: '◎' },
  { id: 1, label: 'Sinyal', icon: '⚡' },
  { id: 2, label: 'Eksekusi', icon: '▶' },
  { id: 3, label: 'Jurnal', icon: '📊' },
]

const GLOBAL_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0e17;
    --bg2: #111827;
    --bg3: #1a2236;
    --bg4: #243049;
    --text: #e2e8f0;
    --text2: #94a3b8;
    --green: #00c878;
    --red: #ef4444;
    --blue: #3b82f6;
    --yellow: #fbbf24;
    --purple: #a78bfa;
    --cyan: #22d3ee;
    --orange: #f97316;
    --border: #1e293b;
    --radius: 10px;
  }
  html, body, #root {
    height: 100%; width: 100%;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    -webkit-tap-highlight-color: transparent;
    overflow: hidden;
  }
  input, select, textarea, button {
    font-family: inherit; font-size: inherit; color: inherit;
    border: none; outline: none; background: none;
  }
  input[type="number"]::-webkit-inner-spin-button,
  input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
  }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--bg4); border-radius: 4px; }
`

export default function App() {
  const [tab, setTab] = useState(0)
  const [session, setSession] = useState(null)

  useEffect(() => {
    const s = document.createElement('style')
    s.textContent = GLOBAL_CSS
    document.head.appendChild(s)
    const iv = setInterval(() => setSession(getCurrentSession()), 30000)
    setSession(getCurrentSession())
    return () => clearInterval(iv)
  }, [])

  const modules = [<Module1 key={0}/>, <Module2 key={1}/>, <Module3 key={2}/>, <Module4 key={3}/>]

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        padding: '10px 16px',
        background: 'var(--bg2)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.5px' }}>
            SMC <span style={{ color: 'var(--green)' }}>Dashboard</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text2)' }}>{formatDate()}</div>
        </div>
        {session && (
          <div style={{
            fontSize: 11, padding: '3px 10px',
            background: session.color + '22',
            color: session.color,
            borderRadius: 20, fontWeight: 600
          }}>
            {session.name}
          </div>
        )}
      </header>

      {/* Content */}
      <main style={{ flex: 1, overflow: 'auto', padding: '12px 12px 80px' }}>
        {modules[tab]}
      </main>

      {/* Bottom Nav */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: 'var(--bg2)',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        zIndex: 100
      }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            flex: 1, padding: '8px 0 6px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            color: tab === t.id ? 'var(--green)' : 'var(--text2)',
            cursor: 'pointer', transition: 'color .15s',
            borderTop: tab === t.id ? '2px solid var(--green)' : '2px solid transparent'
          }}>
            <span style={{ fontSize: 18 }}>{t.icon}</span>
            <span style={{ fontSize: 10, fontWeight: 600 }}>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
