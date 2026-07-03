import React, { useState, useEffect, useMemo } from 'react'
import { storage, INSTRUMENTS, uid } from '../utils/storage'

const S = {
  card: { background: 'var(--bg2)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 12, border: '1px solid var(--border)' },
  label: { fontSize: 11, color: 'var(--text2)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { width: '100%', padding: '8px 10px', background: 'var(--bg3)', borderRadius: 6, color: 'var(--text)', fontSize: 13, border: '1px solid var(--border)' },
  btn: { padding: '8px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  tag: { display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 },
  section: { fontSize: 14, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 },
}

const EMOTIONS = ['Tenang', 'Percaya diri', 'Takut', 'Serakah', 'Frustrasi', 'FOMO', 'Revenge']
const CONFLUENCES = ['SMC Structure', 'OB/FVG', 'Bollinger Band', 'EMA 9/21', 'RSI 14', 'CRT']

const emptyTrade = () => ({
  id: '', date: new Date().toISOString().slice(0, 10), pair: 'XAUUSD', direction: 'BUY',
  entry: '', sl: '', tp: '', close: '', result: 'Win', pnl: '',
  confluenceScore: '', confluences: [], emotion: 'Tenang', lesson: '', notes: ''
})

export default function Module4() {
  const [trades, setTrades] = useState(() => storage.get('journal', []))
  const [form, setForm] = useState(emptyTrade())
  const [showForm, setShowForm] = useState(false)
  const [filterPair, setFilterPair] = useState('All')
  const [filterResult, setFilterResult] = useState('All')
  const [expanded, setExpanded] = useState({ stats: true, breakdown: false, confluence: false, curve: false, review: false, list: true })
  const [editId, setEditId] = useState(null)

  useEffect(() => { storage.set('journal', trades) }, [trades])

  const toggle = (sec) => setExpanded(p => ({ ...p, [sec]: !p[sec] }))

  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }))
  const toggleConf = (c) => setForm(p => ({
    ...p,
    confluences: p.confluences.includes(c) ? p.confluences.filter(x => x !== c) : [...p.confluences, c]
  }))

  const saveTrade = () => {
    if (!form.date || !form.pair) return
    if (editId) {
      setTrades(prev => prev.map(t => t.id === editId ? { ...form, id: editId } : t))
      setEditId(null)
    } else {
      setTrades(prev => [{ ...form, id: uid() }, ...prev])
    }
    setForm(emptyTrade())
    setShowForm(false)
  }

  const editTrade = (t) => {
    setForm({ ...t })
    setEditId(t.id)
    setShowForm(true)
  }

  const deleteTrade = (id) => {
    setTrades(prev => prev.filter(t => t.id !== id))
  }

  // Filtered trades
  const filtered = useMemo(() => trades.filter(t =>
    (filterPair === 'All' || t.pair === filterPair) &&
    (filterResult === 'All' || t.result === filterResult)
  ), [trades, filterPair, filterResult])

  // Stats
  const stats = useMemo(() => {
    if (trades.length === 0) return null
    const wins = trades.filter(t => t.result === 'Win').length
    const losses = trades.filter(t => t.result === 'Loss').length
    const be = trades.filter(t => t.result === 'BE').length
    const totalPnl = trades.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)
    const grossProfit = trades.filter(t => (parseFloat(t.pnl) || 0) > 0).reduce((s, t) => s + parseFloat(t.pnl), 0)
    const grossLoss = Math.abs(trades.filter(t => (parseFloat(t.pnl) || 0) < 0).reduce((s, t) => s + parseFloat(t.pnl), 0))
    const pf = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : '∞'
    return { total: trades.length, wins, losses, be, winRate: ((wins / (wins + losses || 1)) * 100).toFixed(1), totalPnl: totalPnl.toFixed(2), pf }
  }, [trades])

  // Breakdown by instrument
  const breakdown = useMemo(() => {
    const map = {}
    trades.forEach(t => {
      if (!map[t.pair]) map[t.pair] = { wins: 0, total: 0, pnl: 0 }
      map[t.pair].total++
      if (t.result === 'Win') map[t.pair].wins++
      map[t.pair].pnl += parseFloat(t.pnl) || 0
    })
    return Object.entries(map).map(([pair, d]) => ({
      pair, ...d, winRate: ((d.wins / d.total) * 100).toFixed(0)
    }))
  }, [trades])

  // Confluence effectiveness
  const confEffect = useMemo(() => {
    const map = {}
    CONFLUENCES.forEach(c => { map[c] = { wins: 0, total: 0, pnl: 0 } })
    trades.forEach(t => {
      (t.confluences || []).forEach(c => {
        if (map[c]) {
          map[c].total++
          if (t.result === 'Win') map[c].wins++
          map[c].pnl += parseFloat(t.pnl) || 0
        }
      })
    })
    return Object.entries(map).filter(([, d]) => d.total > 0).map(([name, d]) => ({
      name, ...d, winRate: ((d.wins / d.total) * 100).toFixed(0)
    })).sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate))
  }, [trades])

  // Equity curve data
  const equityData = useMemo(() => {
    let eq = 0
    return trades.slice().reverse().map((t, i) => {
      eq += parseFloat(t.pnl) || 0
      return { x: i, y: eq }
    })
  }, [trades])

  // Review insights
  const review = useMemo(() => {
    if (trades.length < 2) return null
    const byDate = {}
    trades.forEach(t => {
      if (!byDate[t.date]) byDate[t.date] = []
      byDate[t.date].push(t)
    })
    let best = null, worst = null
    Object.entries(byDate).forEach(([date, trs]) => {
      const dayPnl = trs.reduce((s, t) => s + (parseFloat(t.pnl) || 0), 0)
      if (!best || dayPnl > best.pnl) best = { date, pnl: dayPnl }
      if (!worst || dayPnl < worst.pnl) worst = { date, pnl: dayPnl }
    })
    const emotionMap = {}
    trades.forEach(t => {
      if (!emotionMap[t.emotion]) emotionMap[t.emotion] = { wins: 0, total: 0 }
      emotionMap[t.emotion].total++
      if (t.result === 'Win') emotionMap[t.emotion].wins++
    })
    const emotions = Object.entries(emotionMap).map(([e, d]) => ({ emotion: e, ...d, winRate: ((d.wins / d.total) * 100).toFixed(0) }))
    const lessons = trades.filter(t => t.lesson).map(t => ({ date: t.date, lesson: t.lesson, pair: t.pair }))
    return { best, worst, emotions, lessons }
  }, [trades])

  // Equity curve SVG
  const renderCurve = () => {
    if (equityData.length < 2) return <div style={{ textAlign: 'center', padding: 20, color: 'var(--text2)', fontSize: 12 }}>Minimal 2 trade untuk chart</div>
    const w = 320, h = 150, pad = 30
    const ys = equityData.map(d => d.y)
    const minY = Math.min(0, ...ys), maxY = Math.max(0, ...ys)
    const rangeY = maxY - minY || 1
    const sx = i => pad + (i / (equityData.length - 1)) * (w - pad * 2)
    const sy = v => h - pad - ((v - minY) / rangeY) * (h - pad * 2)
    const line = equityData.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(i).toFixed(1)},${sy(d.y).toFixed(1)}`).join(' ')
    const lastY = equityData[equityData.length - 1].y
    const color = lastY >= 0 ? 'var(--green)' : 'var(--red)'

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }}>
        {/* Zero line */}
        <line x1={pad} y1={sy(0)} x2={w - pad} y2={sy(0)} stroke="var(--bg4)" strokeWidth="1" strokeDasharray="4,4" />
        {/* Curve */}
        <path d={line} fill="none" stroke={color} strokeWidth="2" />
        {/* Last point */}
        <circle cx={sx(equityData.length - 1)} cy={sy(lastY)} r="4" fill={color} />
        {/* Labels */}
        <text x={pad - 4} y={sy(maxY) + 4} fill="var(--text2)" fontSize="8" textAnchor="end">{maxY.toFixed(0)}</text>
        <text x={pad - 4} y={sy(minY) + 4} fill="var(--text2)" fontSize="8" textAnchor="end">{minY.toFixed(0)}</text>
        <text x={w - pad} y={sy(lastY) - 6} fill={color} fontSize="9" textAnchor="end" fontWeight="700">${lastY.toFixed(2)}</text>
      </svg>
    )
  }

  return (
    <div>
      {/* Add Trade Button */}
      <button onClick={() => { setShowForm(!showForm); setEditId(null); setForm(emptyTrade()) }} style={{
        ...S.btn, width: '100%', marginBottom: 12,
        background: showForm ? 'var(--bg3)' : 'var(--green)',
        color: showForm ? 'var(--text)' : '#000'
      }}>{showForm ? 'Tutup Form' : '+ Tambah Trade'}</button>

      {/* Trade Form */}
      {showForm && (
        <div style={S.card}>
          <div style={S.section}>{editId ? 'Edit Trade' : 'Trade Baru'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <div style={S.label}>Tanggal</div>
              <input type="date" value={form.date} onChange={e => setField('date', e.target.value)} style={S.input} />
            </div>
            <div>
              <div style={S.label}>Instrumen</div>
              <select value={form.pair} onChange={e => setField('pair', e.target.value)} style={S.input}>
                {INSTRUMENTS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <div style={S.label}>Arah</div>
              <select value={form.direction} onChange={e => setField('direction', e.target.value)} style={S.input}>
                <option>BUY</option><option>SELL</option>
              </select>
            </div>
            <div>
              <div style={S.label}>Hasil</div>
              <select value={form.result} onChange={e => setField('result', e.target.value)} style={S.input}>
                <option>Win</option><option>Loss</option><option>BE</option>
              </select>
            </div>
            {['entry', 'sl', 'tp', 'close', 'pnl'].map(f => (
              <div key={f}>
                <div style={S.label}>{f === 'pnl' ? 'P&L ($)' : f.toUpperCase()}</div>
                <input type="number" placeholder="0.00" value={form[f]}
                  onChange={e => setField(f, e.target.value)} style={S.input} />
              </div>
            ))}
            <div>
              <div style={S.label}>Confluence Score</div>
              <input type="number" placeholder="0-6" value={form.confluenceScore}
                onChange={e => setField('confluenceScore', e.target.value)} style={S.input} />
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div style={S.label}>Konfluensi yang digunakan</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {CONFLUENCES.map(c => (
                <button key={c} onClick={() => toggleConf(c)} style={{
                  ...S.tag, cursor: 'pointer', border: 'none',
                  background: form.confluences.includes(c) ? 'var(--green)33' : 'var(--bg3)',
                  color: form.confluences.includes(c) ? 'var(--green)' : 'var(--text2)',
                }}>{c}</button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div style={S.label}>Emosi saat trading</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {EMOTIONS.map(e => (
                <button key={e} onClick={() => setField('emotion', e)} style={{
                  ...S.tag, cursor: 'pointer', border: 'none',
                  background: form.emotion === e ? 'var(--purple)33' : 'var(--bg3)',
                  color: form.emotion === e ? 'var(--purple)' : 'var(--text2)',
                }}>{e}</button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div style={S.label}>Pelajaran</div>
            <textarea value={form.lesson} onChange={e => setField('lesson', e.target.value)}
              placeholder="Apa yang dipelajari dari trade ini?"
              rows={2} style={{ ...S.input, resize: 'vertical' }} />
          </div>
          <div style={{ marginTop: 8 }}>
            <div style={S.label}>Catatan Tambahan</div>
            <textarea value={form.notes} onChange={e => setField('notes', e.target.value)}
              placeholder="Catatan lainnya..."
              rows={2} style={{ ...S.input, resize: 'vertical' }} />
          </div>

          <button onClick={saveTrade} style={{ ...S.btn, width: '100%', marginTop: 10, background: 'var(--green)', color: '#000' }}>
            {editId ? 'Update Trade' : 'Simpan Trade'}
          </button>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div style={S.card}>
          <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('stats')}>
            <span>{expanded.stats ? '▾' : '▸'}</span> Statistik
          </div>
          {expanded.stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { label: 'Total', value: stats.total, color: 'var(--text)' },
                { label: 'Win Rate', value: `${stats.winRate}%`, color: parseFloat(stats.winRate) >= 50 ? 'var(--green)' : 'var(--red)' },
                { label: 'P&L', value: `$${stats.totalPnl}`, color: parseFloat(stats.totalPnl) >= 0 ? 'var(--green)' : 'var(--red)' },
                { label: 'Win', value: stats.wins, color: 'var(--green)' },
                { label: 'Loss', value: stats.losses, color: 'var(--red)' },
                { label: 'Profit Factor', value: stats.pf, color: 'var(--cyan)' },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center', padding: 8, background: 'var(--bg)', borderRadius: 6 }}>
                  <div style={{ fontSize: 10, color: 'var(--text2)' }}>{s.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: s.color, fontFamily: 'monospace' }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Equity Curve */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('curve')}>
          <span>{expanded.curve ? '▾' : '▸'}</span> Equity Curve
        </div>
        {expanded.curve && renderCurve()}
      </div>

      {/* Breakdown by Instrument */}
      {breakdown.length > 0 && (
        <div style={S.card}>
          <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('breakdown')}>
            <span>{expanded.breakdown ? '▾' : '▸'}</span> Breakdown per Instrumen
          </div>
          {expanded.breakdown && breakdown.map(b => (
            <div key={b.pair} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, fontSize: 12 }}>
                <span style={{ fontWeight: 700 }}>{b.pair}</span>
                <span>
                  <span style={{ color: 'var(--text2)' }}>{b.total} trades — </span>
                  <span style={{ color: parseInt(b.winRate) >= 50 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{b.winRate}% WR</span>
                  <span style={{ color: b.pnl >= 0 ? 'var(--green)' : 'var(--red)', marginLeft: 8 }}>${b.pnl.toFixed(2)}</span>
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${b.winRate}%`, background: parseInt(b.winRate) >= 50 ? 'var(--green)' : 'var(--red)', borderRadius: 3, transition: 'width .3s' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confluence Effectiveness */}
      {confEffect.length > 0 && (
        <div style={S.card}>
          <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('confluence')}>
            <span>{expanded.confluence ? '▾' : '▸'}</span> Efektivitas Konfluensi
          </div>
          {expanded.confluence && confEffect.map(c => (
            <div key={c.name} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span>{c.name}</span>
                <span>
                  <span style={{ color: parseInt(c.winRate) >= 50 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{c.winRate}%</span>
                  <span style={{ color: 'var(--text2)', marginLeft: 4 }}>({c.total}x)</span>
                  <span style={{ color: c.pnl >= 0 ? 'var(--green)' : 'var(--red)', marginLeft: 6 }}>${c.pnl.toFixed(2)}</span>
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${c.winRate}%`, background: parseInt(c.winRate) >= 50 ? 'var(--green)' : 'var(--yellow)', borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review */}
      {review && (
        <div style={S.card}>
          <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('review')}>
            <span>{expanded.review ? '▾' : '▸'}</span> Review & Insight
          </div>
          {expanded.review && (
            <>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                {review.best && (
                  <div style={{ flex: 1, padding: 8, background: 'var(--green)11', borderRadius: 6, fontSize: 11 }}>
                    <div style={{ color: 'var(--text2)' }}>Hari Terbaik</div>
                    <div style={{ fontWeight: 700, color: 'var(--green)' }}>{review.best.date}</div>
                    <div style={{ color: 'var(--green)', fontFamily: 'monospace' }}>${review.best.pnl.toFixed(2)}</div>
                  </div>
                )}
                {review.worst && (
                  <div style={{ flex: 1, padding: 8, background: 'var(--red)11', borderRadius: 6, fontSize: 11 }}>
                    <div style={{ color: 'var(--text2)' }}>Hari Terburuk</div>
                    <div style={{ fontWeight: 700, color: 'var(--red)' }}>{review.worst.date}</div>
                    <div style={{ color: 'var(--red)', fontFamily: 'monospace' }}>${review.worst.pnl.toFixed(2)}</div>
                  </div>
                )}
              </div>

              {/* Emosi vs Hasil */}
              {review.emotions.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 700, marginBottom: 6 }}>EMOSI VS WIN RATE</div>
                  {review.emotions.map(e => (
                    <div key={e.emotion} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, fontSize: 12 }}>
                      <span style={{ width: 80 }}>{e.emotion}</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${e.winRate}%`, background: parseInt(e.winRate) >= 50 ? 'var(--green)' : 'var(--red)', borderRadius: 3 }} />
                      </div>
                      <span style={{ width: 40, textAlign: 'right', fontWeight: 600, color: parseInt(e.winRate) >= 50 ? 'var(--green)' : 'var(--red)' }}>{e.winRate}%</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Lessons */}
              {review.lessons.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 700, marginBottom: 6 }}>PELAJARAN</div>
                  {review.lessons.slice(0, 10).map((l, i) => (
                    <div key={i} style={{ padding: '6px 8px', background: 'var(--bg)', borderRadius: 6, marginBottom: 4, fontSize: 11, borderLeft: '3px solid var(--purple)' }}>
                      <span style={{ color: 'var(--text2)' }}>{l.date} ({l.pair})</span>
                      <div>{l.lesson}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Trade List */}
      <div style={S.card}>
        <div style={{ ...S.section, cursor: 'pointer' }} onClick={() => toggle('list')}>
          <span>{expanded.list ? '▾' : '▸'}</span> Daftar Trade
          <span style={{ ...S.tag, background: 'var(--bg)', fontSize: 10 }}>{filtered.length}</span>
        </div>
        {expanded.list && (
          <>
            <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
              {['All', ...INSTRUMENTS].map(p => (
                <button key={p} onClick={() => setFilterPair(p)} style={{
                  ...S.tag, cursor: 'pointer', border: 'none',
                  background: filterPair === p ? 'var(--blue)33' : 'var(--bg)',
                  color: filterPair === p ? 'var(--blue)' : 'var(--text2)'
                }}>{p}</button>
              ))}
              <span style={{ width: 1, background: 'var(--border)', margin: '0 2px' }} />
              {['All', 'Win', 'Loss', 'BE'].map(r => (
                <button key={r} onClick={() => setFilterResult(r)} style={{
                  ...S.tag, cursor: 'pointer', border: 'none',
                  background: filterResult === r ? 'var(--blue)33' : 'var(--bg)',
                  color: filterResult === r ? 'var(--blue)' : 'var(--text2)'
                }}>{r}</button>
              ))}
            </div>

            {filtered.map(t => (
              <div key={t.id} style={{
                padding: '8px 10px', background: 'var(--bg)', borderRadius: 6, marginBottom: 4,
                fontSize: 11, borderLeft: `3px solid ${t.result === 'Win' ? 'var(--green)' : t.result === 'Loss' ? 'var(--red)' : 'var(--yellow)'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span>
                    <span style={{ fontWeight: 700 }}>{t.direction} {t.pair}</span>
                    <span style={{ marginLeft: 6, color: t.result === 'Win' ? 'var(--green)' : t.result === 'Loss' ? 'var(--red)' : 'var(--yellow)', fontWeight: 600 }}>{t.result}</span>
                  </span>
                  <span style={{ color: 'var(--text2)' }}>{t.date}</span>
                </div>
                {t.pnl && (
                  <div style={{ color: parseFloat(t.pnl) >= 0 ? 'var(--green)' : 'var(--red)', fontFamily: 'monospace', fontWeight: 600 }}>
                    {parseFloat(t.pnl) >= 0 ? '+' : ''}${t.pnl}
                  </div>
                )}
                {t.entry && (
                  <div style={{ color: 'var(--text2)', fontFamily: 'monospace', fontSize: 10 }}>
                    E:{t.entry} SL:{t.sl} TP:{t.tp} Close:{t.close}
                  </div>
                )}
                {t.emotion && <span style={{ ...S.tag, background: 'var(--purple)22', color: 'var(--purple)', fontSize: 9, marginTop: 2 }}>{t.emotion}</span>}
                {t.lesson && <div style={{ fontSize: 10, color: 'var(--text2)', marginTop: 3, fontStyle: 'italic' }}>💡 {t.lesson}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button onClick={() => editTrade(t)} style={{ color: 'var(--blue)', fontSize: 10, cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => deleteTrade(t.id)} style={{ color: 'var(--red)', fontSize: 10, cursor: 'pointer' }}>Hapus</button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--text2)', fontSize: 12 }}>
                {trades.length === 0 ? 'Belum ada trade — tambahkan trade pertama!' : 'Tidak ada trade sesuai filter'}
              </div>
            )}
          </>
        )}
      </div>

      {/* Export/Import */}
      <div style={S.card}>
        <div style={S.section}>💾 Data</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => {
            const blob = new Blob([JSON.stringify(trades, null, 2)], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `trades_${new Date().toISOString().slice(0,10)}.json`
            a.click()
          }} style={{ ...S.btn, flex: 1, background: 'var(--bg3)', color: 'var(--text)' }}>Export JSON</button>
          <label style={{ ...S.btn, flex: 1, background: 'var(--bg3)', color: 'var(--text)', textAlign: 'center', cursor: 'pointer' }}>
            Import JSON
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={e => {
              const f = e.target.files[0]
              if (!f) return
              const r = new FileReader()
              r.onload = ev => {
                try {
                  const data = JSON.parse(ev.target.result)
                  if (Array.isArray(data)) {
                    setTrades(prev => [...data, ...prev])
                  }
                } catch { alert('File JSON tidak valid') }
              }
              r.readAsText(f)
            }} />
          </label>
        </div>
      </div>
    </div>
  )
}
