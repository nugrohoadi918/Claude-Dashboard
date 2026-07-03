import React, { useState, useEffect } from 'react'
import { storage, INSTRUMENTS, TIMEFRAMES, SESSIONS, getCurrentSession, EXEC_TF } from '../utils/storage'

const S = {
  card: { background: 'var(--bg2)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 12, border: '1px solid var(--border)' },
  label: { fontSize: 11, color: 'var(--text2)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { width: '100%', padding: '8px 10px', background: 'var(--bg3)', borderRadius: 6, color: 'var(--text)', fontSize: 13, border: '1px solid var(--border)' },
  btn: { padding: '8px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  tag: { display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, marginRight: 6, marginBottom: 4 },
  section: { fontSize: 14, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 },
}

const BIAS_OPTIONS = ['Bullish', 'Bearish', 'Ranging']
const BIAS_COLORS = { Bullish: 'var(--green)', Bearish: 'var(--red)', Ranging: 'var(--yellow)' }
const SMC_ITEMS = ['Order Block (OB)', 'Fair Value Gap (FVG)', 'Break of Structure (BOS/CHoCH)', 'Liquidity Sweep', 'Premium/Discount Zone', 'Inducement']
const CHECKLIST = [
  'Tidak trading saat news besar (≤15 menit)',
  'Sudah cek spread (wajar untuk instrumen ini)',
  'Tidak dalam keadaan emosional',
  'Tidak revenge trading',
  'Sudah tentukan max loss hari ini',
  'Koneksi internet stabil'
]

export default function Module1() {
  const [pair, setPair] = useState(INSTRUMENTS[0])
  const [biases, setBiases] = useState(() => storage.get('biases', {}))
  const [levels, setLevels] = useState(() => storage.get('levels', {}))
  const [smcZones, setSmcZones] = useState(() => storage.get('smcZones', {}))
  const [preCheck, setPreCheck] = useState(() => storage.get('preCheck', {}))
  const [newLevel, setNewLevel] = useState({ price: '', type: 'Support', note: '' })
  const [expanded, setExpanded] = useState({ bias: true, levels: false, smc: false, check: false, session: false })

  useEffect(() => { storage.set('biases', biases) }, [biases])
  useEffect(() => { storage.set('levels', levels) }, [levels])
  useEffect(() => { storage.set('smcZones', smcZones) }, [smcZones])
  useEffect(() => { storage.set('preCheck', preCheck) }, [preCheck])

  const setBias = (tf, val) => {
    setBiases(prev => ({ ...prev, [pair]: { ...(prev[pair] || {}), [tf]: val } }))
  }
  const pairBias = biases[pair] || {}

  const addLevel = () => {
    if (!newLevel.price) return
    const key = pair
    const cur = levels[key] || []
    setLevels(prev => ({ ...prev, [key]: [...cur, { ...newLevel, id: Date.now() }] }))
    setNewLevel({ price: '', type: 'Support', note: '' })
  }
  const removeLevel = (id) => {
    setLevels(prev => ({ ...prev, [pair]: (prev[pair] || []).filter(l => l.id !== id) }))
  }
  const pairLevels = levels[pair] || []

  const toggleSmc = (item) => {
    const key = pair
    const cur = smcZones[key] || []
    const next = cur.includes(item) ? cur.filter(i => i !== item) : [...cur, item]
    setSmcZones(prev => ({ ...prev, [key]: next }))
  }
  const pairSmc = smcZones[pair] || []

  const toggleCheck = (idx) => {
    setPreCheck(prev => ({ ...prev, [idx]: !prev[idx] }))
  }
  const checkCount = CHECKLIST.filter((_, i) => preCheck[i]).length

  const toggle = (sec) => setExpanded(p => ({ ...p, [sec]: !p[sec] }))

  const currentSession = getCurrentSession()
  const biasAlign = pairBias.D1 && pairBias.H4 && pairBias.H1 && pairBias.D1 === pairBias.H4 && pairBias.H4 === pairBias.H1

  return (
    <div>
      {/* Instrument selector */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {INSTRUMENTS.map(p => (
          <button key={p} onClick={() => setPair(p)} style={{
            ...S.tag,
            background: pair === p ? 'var(--green)' : 'var(--bg3)',
            color: pair === p ? '#000' : 'var(--text2)',
            cursor: 'pointer', border: 'none'
          }}>{p}</button>
        ))}
        <span style={{ ...S.tag, background: 'var(--bg3)', color: 'var(--text2)' }}>
          TF: {EXEC_TF[pair]}
        </span>
      </div>

      {/* Summary Bar */}
      <div style={{ ...S.card, display: 'flex', gap: 8, flexWrap: 'wrap', padding: 10 }}>
        {INSTRUMENTS.map(inst => {
          const b = biases[inst] || {}
          const aligned = b.D1 && b.D1 === b.H4 && b.H4 === b.H1
          const dir = aligned ? b.D1 : (b.D1 || '—')
          return (
            <div key={inst} style={{
              flex: '1 1 70px', textAlign: 'center', padding: '4px 6px',
              background: 'var(--bg)', borderRadius: 6, fontSize: 11
            }}>
              <div style={{ fontWeight: 700, marginBottom: 2 }}>{inst}</div>
              <div style={{ color: aligned ? BIAS_COLORS[dir] : 'var(--text2)', fontWeight: 600 }}>
                {aligned ? dir : 'Mixed'}
              </div>
            </div>
          )
        })}
      </div>

      {/* Bias Checker */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('bias')}>
          <span>{expanded.bias ? '▾' : '▸'}</span> Multi-TF Bias — {pair}
          {biasAlign && <span style={{ ...S.tag, background: 'var(--green)22', color: 'var(--green)' }}>Aligned</span>}
        </div>
        {expanded.bias && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TIMEFRAMES.map(tf => (
              <div key={tf} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 30, fontSize: 12, fontWeight: 700, color: 'var(--text2)' }}>{tf}</span>
                {BIAS_OPTIONS.map(opt => (
                  <button key={opt} onClick={() => setBias(tf, opt)} style={{
                    ...S.tag, cursor: 'pointer', border: 'none',
                    background: pairBias[tf] === opt ? BIAS_COLORS[opt] + '33' : 'var(--bg)',
                    color: pairBias[tf] === opt ? BIAS_COLORS[opt] : 'var(--text2)',
                    border: pairBias[tf] === opt ? `1px solid ${BIAS_COLORS[opt]}` : '1px solid var(--border)'
                  }}>{opt}</button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Key Levels */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('levels')}>
          <span>{expanded.levels ? '▾' : '▸'}</span> Key Levels — {pair}
          <span style={{ ...S.tag, background: 'var(--bg)', fontSize: 10 }}>{pairLevels.length}</span>
        </div>
        {expanded.levels && (
          <div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input placeholder="Harga" type="number" value={newLevel.price}
                onChange={e => setNewLevel(p => ({ ...p, price: e.target.value }))}
                style={{ ...S.input, flex: '0 0 90px' }} />
              <select value={newLevel.type} onChange={e => setNewLevel(p => ({ ...p, type: e.target.value }))}
                style={{ ...S.input, flex: '0 0 90px' }}>
                <option>Support</option><option>Resistance</option>
              </select>
              <input placeholder="Catatan" value={newLevel.note}
                onChange={e => setNewLevel(p => ({ ...p, note: e.target.value }))}
                style={{ ...S.input, flex: 1 }} />
              <button onClick={addLevel} style={{ ...S.btn, background: 'var(--green)', color: '#000' }}>+</button>
            </div>
            {pairLevels.map(l => (
              <div key={l.id} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                background: 'var(--bg)', borderRadius: 6, marginBottom: 4, fontSize: 12
              }}>
                <span style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: l.type === 'Support' ? 'var(--green)' : 'var(--red)', flexShrink: 0
                }} />
                <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>{l.price}</span>
                <span style={{ color: 'var(--text2)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.note}</span>
                <button onClick={() => removeLevel(l.id)} style={{ color: 'var(--red)', cursor: 'pointer', fontSize: 14 }}>×</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SMC Zones */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('smc')}>
          <span>{expanded.smc ? '▾' : '▸'}</span> SMC Zones — {pair}
          <span style={{ ...S.tag, background: 'var(--bg)', fontSize: 10 }}>{pairSmc.length}/{SMC_ITEMS.length}</span>
        </div>
        {expanded.smc && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {SMC_ITEMS.map(item => (
              <label key={item} onClick={() => toggleSmc(item)} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                background: pairSmc.includes(item) ? 'var(--green)11' : 'var(--bg)',
                borderRadius: 6, cursor: 'pointer', fontSize: 12
              }}>
                <span style={{
                  width: 18, height: 18, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: pairSmc.includes(item) ? 'var(--green)' : 'var(--bg3)',
                  color: '#000', fontSize: 12, fontWeight: 700, flexShrink: 0
                }}>{pairSmc.includes(item) ? '✓' : ''}</span>
                {item}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Pre-Trade Checklist */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('check')}>
          <span>{expanded.check ? '▾' : '▸'}</span> Pre-Trade Checklist
          <span style={{
            ...S.tag, fontSize: 10,
            background: checkCount === CHECKLIST.length ? 'var(--green)22' : 'var(--yellow)22',
            color: checkCount === CHECKLIST.length ? 'var(--green)' : 'var(--yellow)'
          }}>{checkCount}/{CHECKLIST.length}</span>
        </div>
        {expanded.check && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {CHECKLIST.map((item, i) => (
              <label key={i} onClick={() => toggleCheck(i)} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                background: preCheck[i] ? 'var(--green)11' : 'var(--bg)',
                borderRadius: 6, cursor: 'pointer', fontSize: 12
              }}>
                <span style={{
                  width: 18, height: 18, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: preCheck[i] ? 'var(--green)' : 'var(--bg3)',
                  color: '#000', fontSize: 12, fontWeight: 700, flexShrink: 0
                }}>{preCheck[i] ? '✓' : ''}</span>
                {item}
              </label>
            ))}
            <button onClick={() => setPreCheck({})} style={{
              ...S.btn, background: 'var(--bg3)', color: 'var(--text2)', marginTop: 4, alignSelf: 'flex-start'
            }}>Reset Checklist</button>
          </div>
        )}
      </div>

      {/* Session Info */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('session')}>
          <span>{expanded.session ? '▾' : '▸'}</span> Session (Waktu WIB)
        </div>
        {expanded.session && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {SESSIONS.map(s => {
              const active = currentSession && currentSession.name === s.name
              return (
                <div key={s.name} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                  background: active ? s.color + '18' : 'var(--bg)',
                  border: active ? `1px solid ${s.color}44` : '1px solid transparent',
                  borderRadius: 6, fontSize: 12
                }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, flex: 1 }}>{s.name}</span>
                  <span style={{ color: 'var(--text2)', fontFamily: 'monospace' }}>{s.start} – {s.end}</span>
                  {active && <span style={{ color: s.color, fontSize: 10, fontWeight: 700 }}>AKTIF</span>}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
