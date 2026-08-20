import React from 'react'
import { useState, useEffect } from 'react'
import api from '../utils/api'
import { History, ScanSearch, Camera, Video, Clock, Target, Cpu, Filter } from 'lucide-react'

const TYPE_ICONS = { image: ScanSearch, webcam: Camera, video: Video }
const TYPE_COLORS = { image: 'var(--accent)', webcam: 'var(--green)', video: 'var(--purple)' }

export default function HistoryPage() {
  const [detections, setDetections] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/users/detections').then(r => { setDetections(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const filtered = filter === 'all' ? detections : detections.filter(d => d.input_type === filter)

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>Detection History</h1>
          <p style={{ color: 'var(--text-2)' }}>{detections.length} total detections logged.</p>
        </div>
        <div style={{ display: 'flex', gap: 6, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
          {['all', 'image', 'video', 'webcam'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '7px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
              background: filter === f ? 'var(--surface-2)' : 'transparent',
              color: filter === f ? 'var(--accent)' : 'var(--text-2)',
              border: filter === f ? '1px solid rgba(0,212,255,0.2)' : '1px solid transparent',
              textTransform: 'capitalize'
            }}>{f}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-3)' }}>Loading history…</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 80, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16 }}>
          <History size={52} color="var(--text-3)" style={{ marginBottom: 16 }} />
          <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No history yet</div>
          <div style={{ color: 'var(--text-2)' }}>Detections you run will appear here.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((d, i) => {
            const Icon = TYPE_ICONS[d.input_type] || ScanSearch
            const color = TYPE_COLORS[d.input_type] || 'var(--accent)'
            let results = []
            try { results = JSON.parse(d.results) } catch {}
            const labels = results.map(r => r.label).filter(Boolean)
            const uniqueLabels = [...new Set(labels)]

            return (
              <div key={i} className="fade-in" style={{
                background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14,
                padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 16,
                animationDelay: `${i * 0.04}s`
              }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={18} color={color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'capitalize', color }}>{d.input_type} detection</span>
                    <span style={{ fontSize: 11, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 8px', color: 'var(--text-2)' }}>{results.length} objects</span>
                  </div>
                  {uniqueLabels.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                      {uniqueLabels.slice(0, 10).map(label => (
                        <span key={label} style={{ fontSize: 11, padding: '2px 8px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-2)', textTransform: 'capitalize' }}>{label}</span>
                      ))}
                      {uniqueLabels.length > 10 && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>+{uniqueLabels.length - 10} more</span>}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'var(--text-3)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Cpu size={10} />{d.model_used}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={10} />{new Date(d.created_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}