import React, { useState, useEffect } from 'react'
import { storage, INSTRUMENTS, uid } from '../utils/storage'

const S = {
  card: { background: 'var(--bg2)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 12, border: '1px solid var(--border)' },
  label: { fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { width: '100%', padding: '8px 10px', background: 'var(--bg3)', borderRadius: 6, color: 'var(--text)', fontSize: 13, border: '1px solid var(--border)' },
  btn: { padding: '8px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  tag: { display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 },
  section: { fontSize: 14, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 },
}

const ENTRY_CHECKLIST = {
  'Pra-Entry': [
    'Multi-TF bias sudah aligned',
    'SMC structure teridentifikasi',
    'Confluence score ≥ 4',
  ],
  'Entry': [
    'Entry di OB/FVG zone',
    'Stop loss sudah ditentukan',
    'TP1 & TP2 sudah ditentukan',
    'Position size sesuai risk 1-2%',
  ],
  'Safety': [
    'Belum 3x loss hari ini',
    'Tidak revenge trading',
    'Spread wajar saat ini',
  ]
}

const RULES = {
  'Saat Entry': [
    'Pasang SL & TP segera setelah entry',
    'Screenshot chart untuk jurnal',
    'Catat waktu entry dan alasan',
  ],
  'Floating Profit': [
    'Di TP1: Close 50%, pindah SL ke entry (BE)',
    'Trail SL untuk sisa 50%',
    'Jangan tambah posisi saat floating profit',
  ],
  'Floating Loss': [
    'JANGAN pindah SL lebih jauh',
    'JANGAN averaging / martingale',
    'Biarkan SL bekerja — accept the loss',
  ]
}

export default function Module3() {
  const [calc, setCalc] = useState({ balance: '', risk: '1', leverage: '100', entry: '', sl: '', tp: '' })
  const [entryCheck, setEntryCheck] = useState({})
  const [dailyLog, setDailyLog] = useState(() => {
    const today = new Date().toISOString().slice(0, 10)
    const saved = storage.get('dailyLog', {})
    return saved.date === today ? saved : { date: today, trades: [] }
  })
  const [expanded, setExpanded] = useState({ calc: true, check: false, rules: false, log: false })

  useEffect(() => { storage.set('dailyLog', dailyLog) }, [dailyLog])

  const toggle = (sec) => setExpanded(p => ({ ...p, [sec]: !p[sec] }))

  // Position size calculation
  const calcResult = () => {
    const bal = parseFloat(calc.balance)
    const riskPct = parseFloat(calc.risk) / 100
    const lev = parseFloat(calc.leverage)
    const ep = parseFloat(calc.entry)
    const sl = parseFloat(calc.sl)
    const tp = parseFloat(calc.tp)
    if (!bal || !riskPct || !ep || !sl) return null

    const riskAmt = bal * riskPct
    const pipDist = Math.abs(ep - sl)
    if (pipDist === 0) return null

    const lotSize = riskAmt / pipDist
    const rr = tp ? (Math.abs(tp - ep) / pipDist).toFixed(2) : '—'
    const potentialProfit = tp ? (lotSize * Math.abs(tp - ep)).toFixed(2) : '—'
    const potentialLoss = riskAmt.toFixed(2)

    return { riskAmt: riskAmt.toFixed(2), lotSize: lotSize.toFixed(4), rr, potentialProfit, potentialLoss, pipDist: pipDist.toFixed(5) }
  }
  const result = calcResult()

  // Entry checklist
  const toggleEntryCheck = (cat, idx) => {
    const key = `${cat}_${idx}`
    setEntryCheck(p => ({ ...p, [key]: !p[key] }))
  }
  const totalChecks = Object.values(ENTRY_CHECKLIST).flat().length
  const checkedCount = Object.keys(entryCheck).filter(k => entryCheck[k]).length

  // Daily loss counter
  const lossCount = dailyLog.trades.filter(t => t === 'Loss').length
  const maxLossReached = lossCount >= 3

  const logTrade = (result) => {
    if (maxLossReached && result === 'Loss') return
    setDailyLog(prev => ({ ...prev, trades: [...prev.trades, result] }))
    // Also save to full trade history
    const history = storage.get('tradeLog', [])
    history.push({ result, time: new Date().toISOString(), date: dailyLog.date })
    storage.set('tradeLog', history)
  }

  const resetDaily = () => {
    const today = new Date().toISOString().slice(0, 10)
    setDailyLog({ date: today, trades: [] })
  }

  return (
    <div>
      {/* Daily Loss Counter */}
      {maxLossReached && (
        <div style={{
          padding: '12px 14px', borderRadius: 'var(--radius)', marginBottom: 12,
          background: 'var(--red)22', border: '1px solid var(--red)44',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: 18 }}>🛑</div>
          <div style={{ fontWeight: 700, color: 'var(--red)', fontSize: 14 }}>STOP TRADING HARI INI</div>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>Sudah 3x loss — istirahat, review besok</div>
        </div>
      )}

      {/* Quick Trade Log */}
      <div style={S.card}>
        <div style={S.section}>📊 Trade Hari Ini</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' }}>
          <div style={{ flex: 1, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {dailyLog.trades.map((t, i) => (
              <span key={i} style={{
                ...S.tag,
                background: t === 'Win' ? 'var(--green)22' : t === 'Loss' ? 'var(--red)22' : 'var(--yellow)22',
                color: t === 'Win' ? 'var(--green)' : t === 'Loss' ? 'var(--red)' : 'var(--yellow)',
              }}>{t}</span>
            ))}
            {dailyLog.trades.length === 0 && <span style={{ fontSize: 11, color: 'var(--text2)' }}>Belum ada trade</span>}
          </div>
          <span style={{
            fontSize: 12, fontWeight: 700,
            color: lossCount >= 2 ? 'var(--red)' : 'var(--text2)'
          }}>Loss: {lossCount}/3</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['Win', 'Loss', 'BE'].map(r => (
            <button key={r} onClick={() => logTrade(r)} disabled={maxLossReached} style={{
              ...S.btn, flex: 1,
              background: r === 'Win' ? 'var(--green)' : r === 'Loss' ? 'var(--red)' : 'var(--yellow)',
              color: '#000', opacity: maxLossReached ? 0.3 : 1
            }}>{r}</button>
          ))}
          <button onClick={resetDaily} style={{ ...S.btn, background: 'var(--bg3)', color: 'var(--text2)' }}>Reset</button>
        </div>
      </div>

      {/* Position Size Calculator */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('calc')}>
          <span>{expanded.calc ? '▾' : '▸'}</span> Position Size Calculator
        </div>
        {expanded.calc && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              {[
                { key: 'balance', label: 'Balance ($)', ph: '1000' },
                { key: 'risk', label: 'Risk (%)', ph: '1' },
                { key: 'leverage', label: 'Leverage', ph: '100' },
                { key: 'entry', label: 'Entry Price', ph: '0.00' },
                { key: 'sl', label: 'Stop Loss', ph: '0.00' },
                { key: 'tp', label: 'Take Profit', ph: '0.00' },
              ].map(f => (
                <div key={f.key}>
                  <div style={S.label}>{f.label}</div>
                  <input type="number" placeholder={f.ph} value={calc[f.key]}
                    onChange={e => setCalc(p => ({ ...p, [f.key]: e.target.value }))}
                    style={S.input} />
                </div>
              ))}
            </div>

            {result && (
              <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 12, marginTop: 8 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    { label: 'Risk Amount', value: `$${result.riskAmt}`, color: 'var(--red)' },
                    { label: 'Lot Size', value: result.lotSize, color: 'var(--cyan)' },
                    { label: 'RR Ratio', value: `1:${result.rr}`, color: 'var(--green)' },
                    { label: 'Pip Distance', value: result.pipDist, color: 'var(--text2)' },
                  ].map(r => (
                    <div key={r.label} style={{ textAlign: 'center', padding: 6 }}>
                      <div style={{ fontSize: 10, color: 'var(--text2)' }}>{r.label}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: r.color, fontFamily: 'monospace' }}>{r.value}</div>
                    </div>
                  ))}
                </div>

                {/* P&L Scenario */}
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <div style={{ flex: 1, padding: 8, background: 'var(--red)11', borderRadius: 6, textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text2)' }}>Jika Loss</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--red)' }}>-${result.potentialLoss}</div>
                  </div>
                  {result.potentialProfit !== '—' && (
                    <div style={{ flex: 1, padding: 8, background: 'var(--green)11', borderRadius: 6, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text2)' }}>Jika TP Hit</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--green)' }}>+${result.potentialProfit}</div>
                    </div>
                  )}
                </div>

                {/* Visual Level Bar */}
                {(() => {
                  const e = parseFloat(calc.entry), sl = parseFloat(calc.sl), tp = parseFloat(calc.tp)
                  if (!e || !sl) return null
                  const pts = [sl, e]; if (tp) pts.push(tp)
                  const min = Math.min(...pts), max = Math.max(...pts), range = max - min || 1
                  const pos = v => ((v - min) / range * 100).toFixed(1)
                  return (
                    <div style={{ position: 'relative', height: 30, marginTop: 10, background: 'var(--bg2)', borderRadius: 6, overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', left: `${pos(Math.min(sl,e))}%`, width: `${Math.abs(parseFloat(pos(e)) - parseFloat(pos(sl)))}%`, top: 0, bottom: 0, background: 'var(--red)22' }} />
                      {tp && <div style={{ position: 'absolute', left: `${pos(Math.min(e,tp))}%`, width: `${Math.abs(parseFloat(pos(tp)) - parseFloat(pos(e)))}%`, top: 0, bottom: 0, background: 'var(--green)22' }} />}
                      {[
                        { v: sl, label: 'SL', color: 'var(--red)' },
                        { v: e, label: 'Entry', color: 'var(--blue)' },
                        ...(tp ? [{ v: tp, label: 'TP', color: 'var(--green)' }] : [])
                      ].map(p => (
                        <div key={p.label} style={{
                          position: 'absolute', left: `${pos(p.v)}%`, top: 0, bottom: 0, width: 2,
                          background: p.color
                        }}>
                          <span style={{ position: 'absolute', top: 2, left: '50%', transform: 'translateX(-50%)', fontSize: 8, color: p.color, fontWeight: 700, whiteSpace: 'nowrap' }}>{p.label}</span>
                        </div>
                      ))}
                    </div>
                  )
                })()}
              </div>
            )}
          </>
        )}
      </div>

      {/* Final Entry Checklist */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('check')}>
          <span>{expanded.check ? '▾' : '▸'}</span> Final Entry Checklist
          <span style={{
            ...S.tag, fontSize: 10,
            background: checkedCount === totalChecks ? 'var(--green)22' : 'var(--yellow)22',
            color: checkedCount === totalChecks ? 'var(--green)' : 'var(--yellow)'
          }}>{checkedCount}/{totalChecks}</span>
        </div>
        {expanded.check && Object.entries(ENTRY_CHECKLIST).map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase' }}>{cat}</div>
            {items.map((item, i) => {
              const key = `${cat}_${i}`
              return (
                <label key={key} onClick={() => toggleEntryCheck(cat, i)} style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px',
                  background: entryCheck[key] ? 'var(--green)11' : 'var(--bg)',
                  borderRadius: 6, cursor: 'pointer', fontSize: 12, marginBottom: 3
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: entryCheck[key] ? 'var(--green)' : 'var(--bg3)',
                    color: '#000', fontSize: 12, fontWeight: 700, flexShrink: 0
                  }}>{entryCheck[key] ? '✓' : ''}</span>
                  {item}
                </label>
              )
            })}
          </div>
        ))}
        {expanded.check && (
          <button onClick={() => setEntryCheck({})} style={{ ...S.btn, background: 'var(--bg3)', color: 'var(--text2)' }}>Reset</button>
        )}
      </div>

      {/* Trade Management Rules */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('rules')}>
          <span>{expanded.rules ? '▾' : '▸'}</span> Trade Management Rules
        </div>
        {expanded.rules && Object.entries(RULES).map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: 10 }}>
            <div style={{
              fontSize: 11, fontWeight: 700, marginBottom: 6, padding: '3px 8px', borderRadius: 4,
              background: cat === 'Floating Loss' ? 'var(--red)15' : cat === 'Floating Profit' ? 'var(--green)15' : 'var(--blue)15',
              color: cat === 'Floating Loss' ? 'var(--red)' : cat === 'Floating Profit' ? 'var(--green)' : 'var(--blue)',
              display: 'inline-block'
            }}>{cat}</div>
            {items.map((item, i) => (
              <div key={i} style={{
                padding: '6px 8px 6px 16px', fontSize: 12, color: 'var(--text)',
                borderLeft: `2px solid ${cat === 'Floating Loss' ? 'var(--red)' : cat === 'Floating Profit' ? 'var(--green)' : 'var(--blue)'}44`,
                marginBottom: 2
              }}>{item}</div>
            ))}
          </div>
        ))}
      </div>

      {/* Partial Close Strategy */}
      <div style={S.card}>
        <div style={S.section}>📐 Partial Close 50/50</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, padding: 10, background: 'var(--green)11', borderRadius: 6, fontSize: 11 }}>
            <div style={{ fontWeight: 700, color: 'var(--green)', marginBottom: 4 }}>TP1 Hit</div>
            <div>Close 50% posisi</div>
            <div>Pindah SL ke Entry (BE)</div>
          </div>
          <div style={{ flex: 1, padding: 10, background: 'var(--cyan)11', borderRadius: 6, fontSize: 11 }}>
            <div style={{ fontWeight: 700, color: 'var(--cyan)', marginBottom: 4 }}>Sisa 50%</div>
            <div>Trail SL di belakang swing</div>
            <div>Target TP2 atau trailing</div>
          </div>
        </div>
      </div>
    </div>
  )
}
