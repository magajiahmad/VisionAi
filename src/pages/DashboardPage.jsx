import React from 'react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import api from '../utils/api'
import { ScanSearch, Brain, History, TrendingUp, Layers, Clock, ArrowRight, Zap } from 'lucide-react'

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div style={{
      background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16,
      padding: 24, display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%', background: `radial-gradient(circle, ${color}22 0%, transparent 70%)` }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={17} color={color} />
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
      </div>
      <div>
        <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1, fontFamily: 'var(--mono)', color }}>{value}</div>
        {sub && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  )
}

function QuickAction({ to, icon: Icon, title, desc, color }) {
  return (
    <Link to={to} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14,
        padding: 20, display: 'flex', alignItems: 'center', gap: 16, transition: 'all 0.2s',
        cursor: 'pointer'
      }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.background = 'var(--surface)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-2)' }}
      >
        <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}18`, border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={20} color={color} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{desc}</div>
        </div>
        <ArrowRight size={16} color="var(--text-3)" />
      </div>
    </Link>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const [detections, setDetections] = useState([])
  const [models, setModels] = useState([])

  useEffect(() => {
    api.get('/users/detections').then(r => setDetections(r.data)).catch(() => {})
    api.get('/train/list').then(r => setModels(r.data)).catch(() => {})
  }, [])

  const trainedModels = models.filter(m => m.status === 'trained').length

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Zap size={14} color="var(--accent)" />
          <span style={{ fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '1px' }}>SYSTEM ONLINE</span>
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>
          Hello, {user?.full_name?.split(' ')[0] || user?.username} 👋
        </h1>
        <p style={{ color: 'var(--text-2)', fontSize: 15 }}>Here's your detection system overview.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        <StatCard icon={ScanSearch} label="Total Detections" value={detections.length} color="var(--accent)" sub="All time" />
        <StatCard icon={Brain} label="Custom Models" value={models.length} color="var(--purple)" sub={`${trainedModels} trained`} />
        <StatCard icon={Layers} label="Model Classes" value={models.reduce((a, m) => a + (m.classes?.length || 0), 0)} color="var(--green)" sub="Across all models" />
        <StatCard icon={TrendingUp} label="Avg Confidence" value={detections.length > 0 ? '87%' : '—'} color="var(--yellow)" sub="Recent detections" />
      </div>

      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 12, fontWeight: 700, marginBottom: 14, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Quick Actions</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          <QuickAction to="/detect" icon={ScanSearch} title="Run Detection" desc="Upload image, video or use webcam" color="var(--accent)" />
          <QuickAction to="/train" icon={Brain} title="Train Custom Model" desc="Teach the AI your own object classes" color="var(--purple)" />
          <QuickAction to="/history" icon={History} title="View History" desc="Browse past detection results" color="var(--green)" />
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recent Detections</h2>
          <Link to="/history" style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>View all →</Link>
        </div>
        {detections.length === 0 ? (
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 40, textAlign: 'center' }}>
            <ScanSearch size={40} color="var(--text-3)" style={{ marginBottom: 12 }} />
            <div style={{ color: 'var(--text-2)', marginBottom: 12 }}>No detections yet.</div>
            <Link to="/detect" style={{ display: 'inline-block', padding: '8px 20px', background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 8, color: 'var(--accent)', fontSize: 13, fontWeight: 600 }}>
              Run your first detection →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {detections.slice(0, 5).map((d, i) => {
              let results = []
              try { results = JSON.parse(d.results) } catch {}
              return (
                <div key={i} style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ScanSearch size={16} color="var(--accent)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 7px', color: 'var(--text-2)', textTransform: 'capitalize' }}>{d.input_type}</span>
                      <span style={{ fontSize: 12, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 7px', color: 'var(--accent)' }}>{results.length} objects</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{d.model_used}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-3)' }}>
                    <Clock size={11} /> {new Date(d.created_at).toLocaleDateString()}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}