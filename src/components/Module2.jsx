import React, { useState, useEffect } from 'react'
import { storage, INSTRUMENTS, uid } from '../utils/storage'

const S = {
  card: { background: 'var(--bg2)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 12, border: '1px solid var(--border)' },
  label: { fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { width: '100%', padding: '8px 10px', background: 'var(--bg3)', borderRadius: 6, color: 'var(--text)', fontSize: 13, border: '1px solid var(--border)' },
  btn: { padding: '8px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  tag: { display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 },
  section: { fontSize: 14, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 },
  row: { display: 'flex', gap: 8, marginBottom: 8 },
}

const CRITERIA = [
  { key: 'smc', name: 'SMC Structure (BOS/CHoCH)', required: true },
  { key: 'ob_fvg', name: 'OB / FVG Zone' },
  { key: 'bb', name: 'Bollinger Band Rejection' },
  { key: 'ema', name: 'EMA 9/21 Konfirmasi' },
  { key: 'rsi', name: 'RSI 14 Konfirmasi' },
  { key: 'crt', name: 'CRT (Candle Range Theory)' },
]

function getVerdict(score, hasRequired) {
  if (!hasRequired) return { text: 'Jangan Entry — SMC wajib ada', color: 'var(--red)', emoji: '🚫' }
  if (score <= 2) return { text: 'Jangan Entry', color: 'var(--red)', emoji: '🚫' }
  if (score === 3) return { text: 'Hati-hati — Konfluensi Lemah', color: 'var(--yellow)', emoji: '⚠️' }
  if (score <= 5) return { text: 'Layak Entry', color: 'var(--green)', emoji: '✅' }
  return { text: 'A+ Setup!', color: 'var(--cyan)', emoji: '🔥' }
}

export default function Module2() {
  const [pair, setPair] = useState(INSTRUMENTS[0])
  const [direction, setDirection] = useState('BUY')
  const [checks, setChecks] = useState({})
  const [entry, setEntry] = useState({ price: '', sl: '', tp1: '', tp2: '' })
  const [signals, setSignals] = useState(() => storage.get('signals', []))
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => { storage.set('signals', signals) }, [signals])

  const toggleCheck = (key) => setChecks(p => ({ ...p, [key]: !p[key] }))
  const score = CRITERIA.filter(c => checks[c.key]).length
  const hasRequired = !!checks.smc
  const verdict = getVerdict(score, hasRequired)

  const calcRR = (ep, sl, tp) => {
    const e = parseFloat(ep), s = parseFloat(sl), t = parseFloat(tp)
    if (!e || !s || !t) return '—'
    const risk = Math.abs(e - s)
    if (risk === 0) return '—'
    return (Math.abs(t - e) / risk).toFixed(2)
  }

  const saveSignal = () => {
    const sig = {
      id: uid(), pair, direction, score, verdict: verdict.text,
      criteria: CRITERIA.filter(c => checks[c.key]).map(c => c.name),
      entry: { ...entry },
      rr1: calcRR(entry.price, entry.sl, entry.tp1),
      rr2: calcRR(entry.price, entry.sl, entry.tp2),
      time: new Date().toLocaleString('id-ID'),
    }
    setSignals(prev => [sig, ...prev].slice(0, 50))
    setChecks({})
    setEntry({ price: '', sl: '', tp1: '', tp2: '' })
  }

  const deleteSignal = (id) => setSignals(prev => prev.filter(s => s.id !== id))

  return (
    <div>
      {/* Pair & Direction */}
      <div style={{ ...S.row, flexWrap: 'wrap' }}>
        {INSTRUMENTS.map(p => (
          <button key={p} onClick={() => setPair(p)} style={{
            ...S.tag, cursor: 'pointer', border: 'none',
            background: pair === p ? 'var(--green)' : 'var(--bg3)',
            color: pair === p ? '#000' : 'var(--text2)',
          }}>{p}</button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          {['BUY', 'SELL'].map(d => (
            <button key={d} onClick={() => setDirection(d)} style={{
              ...S.tag, cursor: 'pointer', border: 'none',
              background: direction === d ? (d === 'BUY' ? 'var(--green)' : 'var(--red)') : 'var(--bg3)',
              color: direction === d ? '#000' : 'var(--text2)',
            }}>{d}</button>
          ))}
        </div>
      </div>

      {/* Confluence Scoring */}
      <div style={{ ...S.card, marginTop: 12 }}>
        <div style={S.section}>⚡ Confluence Scoring</div>

        {/* Score Bar */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
          {[1,2,3,4,5,6].map(n => (
            <div key={n} style={{
              flex: 1, height: 6, borderRadius: 3,
              background: n <= score ? verdict.color : 'var(--bg4)',
              transition: 'background .2s'
            }} />
          ))}
        </div>

        {CRITERIA.map(c => (
          <label key={c.key} onClick={() => toggleCheck(c.key)} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
            background: checks[c.key] ? (c.required ? 'var(--cyan)11' : 'var(--green)11') : 'var(--bg)',
            borderRadius: 6, cursor: 'pointer', fontSize: 12, marginBottom: 4,
            border: c.required ? '1px solid var(--cyan)33' : '1px solid transparent'
          }}>
            <span style={{
              width: 20, height: 20, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: checks[c.key] ? 'var(--green)' : 'var(--bg3)',
              color: '#000', fontSize: 12, fontWeight: 700, flexShrink: 0
            }}>{checks[c.key] ? '✓' : ''}</span>
            <span style={{ flex: 1 }}>{c.name}</span>
            {c.required && <span style={{ fontSize: 9, color: 'var(--cyan)', fontWeight: 700 }}>WAJIB</span>}
          </label>
        ))}

        {/* Verdict */}
        <div style={{
          marginTop: 12, padding: '10px 14px', borderRadius: 8,
          background: verdict.color + '15', border: `1px solid ${verdict.color}44`,
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          <span style={{ fontSize: 20 }}>{verdict.emoji}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: verdict.color }}>{verdict.text}</div>
            <div style={{ fontSize: 11, color: 'var(--text2)' }}>
              {direction} {pair} — Skor: {score}/6
            </div>
          </div>
        </div>
      </div>

      {/* Entry Calculator */}
      <div style={S.card}>
        <div style={S.section}>🎯 Entry Calculator</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[
            { key: 'price', label: 'Entry Price' },
            { key: 'sl', label: 'Stop Loss' },
            { key: 'tp1', label: 'TP1 (RR 1:1.5)' },
            { key: 'tp2', label: 'TP2 (RR 1:2+)' },
          ].map(f => (
            <div key={f.key}>
              <div style={S.label}>{f.label}</div>
              <input type="number" placeholder="0.00" value={entry[f.key]}
                onChange={e => setEntry(p => ({ ...p, [f.key]: e.target.value }))}
                style={S.input} />
            </div>
          ))}
        </div>

        {entry.price && entry.sl && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            {entry.tp1 && (
              <div style={{ flex: 1, padding: 8, background: 'var(--bg)', borderRadius: 6, textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: 'var(--text2)' }}>RR TP1</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)' }}>1:{calcRR(entry.price, entry.sl, entry.tp1)}</div>
              </div>
            )}
            {entry.tp2 && (
              <div style={{ flex: 1, padding: 8, background: 'var(--bg)', borderRadius: 6, textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: 'var(--text2)' }}>RR TP2</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--cyan)' }}>1:{calcRR(entry.price, entry.sl, entry.tp2)}</div>
              </div>
            )}
          </div>
        )}

        {/* Visual Level Bar */}
        {entry.price && entry.sl && entry.tp1 && (() => {
          const e = parseFloat(entry.price), sl = parseFloat(entry.sl), tp1 = parseFloat(entry.tp1), tp2 = entry.tp2 ? parseFloat(entry.tp2) : null
          const pts = [sl, e, tp1]; if (tp2) pts.push(tp2)
          const min = Math.min(...pts), max = Math.max(...pts), range = max - min || 1
          const pos = v => ((v - min) / range * 100).toFixed(1)
          const isBuy = direction === 'BUY'
          return (
            <div style={{ position: 'relative', height: 40, margin: '14px 0 8px', background: 'var(--bg)', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: `${pos(Math.min(sl,e))}%`, width: `${Math.abs(pos(e) - pos(sl))}%`, top: 0, bottom: 0, background: 'var(--red)22' }} />
              <div style={{ position: 'absolute', left: `${pos(Math.min(e, tp1))}%`, width: `${Math.abs(pos(tp1) - pos(e))}%`, top: 0, bottom: 0, background: 'var(--green)22' }} />
              {[
                { v: sl, label: 'SL', color: 'var(--red)' },
                { v: e, label: 'Entry', color: 'var(--blue)' },
                { v: tp1, label: 'TP1', color: 'var(--green)' },
                ...(tp2 ? [{ v: tp2, label: 'TP2', color: 'var(--cyan)' }] : [])
              ].map(p => (
                <div key={p.label} style={{
                  position: 'absolute', left: `${pos(p.v)}%`, top: 0, bottom: 0, width: 2,
                  background: p.color, display: 'flex', alignItems: 'flex-start', justifyContent: 'center'
                }}>
                  <span style={{ fontSize: 9, color: p.color, fontWeight: 700, transform: 'translateX(-50%)', marginTop: 2, whiteSpace: 'nowrap' }}>{p.label}</span>
                </div>
              ))}
            </div>
          )
        })()}

        <button onClick={saveSignal} disabled={score === 0} style={{
          ...S.btn, width: '100%', marginTop: 8,
          background: score > 0 ? 'var(--green)' : 'var(--bg3)',
          color: score > 0 ? '#000' : 'var(--text2)'
        }}>Simpan Sinyal</button>
      </div>

      {/* Signal History */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => setShowHistory(!showHistory)}>
          <span>{showHistory ? '▾' : '▸'}</span> Riwayat Sinyal
          <span style={{ ...S.tag, background: 'var(--bg)', fontSize: 10 }}>{signals.length}</span>
        </div>
        {showHistory && signals.map(sig => (
          <div key={sig.id} style={{
            padding: '8px 10px', background: 'var(--bg)', borderRadius: 6, marginBottom: 4,
            fontSize: 11, borderLeft: `3px solid ${sig.direction === 'BUY' ? 'var(--green)' : 'var(--red)'}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontWeight: 700 }}>{sig.direction} {sig.pair}</span>
              <span style={{ color: 'var(--text2)' }}>{sig.time}</span>
            </div>
            <div style={{ color: 'var(--text2)', marginBottom: 2 }}>
              Skor: {sig.score}/6 — {sig.verdict}
            </div>
            {sig.entry.price && (
              <div style={{ color: 'var(--text2)', fontFamily: 'monospace', fontSize: 10 }}>
                E: {sig.entry.price} | SL: {sig.entry.sl} | TP1: {sig.entry.tp1} {sig.entry.tp2 && `| TP2: ${sig.entry.tp2}`}
                {sig.rr1 !== '—' && ` | RR: 1:${sig.rr1}`}
              </div>
            )}
            <button onClick={() => deleteSignal(sig.id)} style={{ color: 'var(--red)', fontSize: 10, cursor: 'pointer', marginTop: 4 }}>Hapus</button>
          </div>
        ))}
        {showHistory && signals.length === 0 && (
          <div style={{ textAlign: 'center', padding: 20, color: 'var(--text2)', fontSize: 12 }}>Belum ada sinyal</div>
        )}
      </div>
    </div>
  )
}
