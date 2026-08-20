import React from 'react'
import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import api from '../utils/api'
import {
  Brain, Plus, Upload, Play, CheckCircle, Clock, AlertCircle,
  Loader2, Trash2, X, RefreshCw, ChevronRight, Layers, Target
} from 'lucide-react'

function StatusBadge({ status }) {
  const config = {
    collecting: { color: 'var(--yellow)', bg: 'rgba(255,193,7,0.12)', label: 'Collecting Data' },
    training: { color: 'var(--accent)', bg: 'var(--accent-glow)', label: 'Training…' },
    trained: { color: 'var(--green)', bg: 'var(--green-dim)', label: 'Trained' },
    failed: { color: 'var(--red)', bg: 'var(--red-dim)', label: 'Failed' },
    pending: { color: 'var(--text-3)', bg: 'var(--surface)', label: 'Pending' },
  }
  const c = config[status] || config.pending
  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: c.bg, color: c.color, border: `1px solid ${c.color}44`, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      {status === 'training' && <Loader2 size={10} className="spin" />}
      {status === 'trained' && <CheckCircle size={10} />}
      {c.label}
    </span>
  )
}

function CreateModelModal({ onClose, onCreate }) {
  const [name, setName] = useState('')
  const [classInput, setClassInput] = useState('')
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addClass = () => {
    const c = classInput.trim()
    if (!c || classes.includes(c)) return
    setClasses(prev => [...prev, c]); setClassInput('')
  }

  const create = async () => {
    if (!name || classes.length < 2) { setError('Need a name and at least 2 classes'); return }
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('model_name', name); fd.append('classes', classes.join(','))
      const res = await api.post('/train/create', fd)
      onCreate(res.data); onClose()
    } catch (e) { setError(e.response?.data?.detail || 'Failed to create model') }
    setLoading(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(6px)' }}>
      <div className="fade-in" style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 20, padding: 32, width: '100%', maxWidth: 480, boxShadow: 'var(--shadow)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>New Custom Model</h2>
          <button onClick={onClose} style={{ background: 'none', color: 'var(--text-3)', padding: 4 }}><X size={20} /></button>
        </div>
        {error && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 8, padding: '9px 14px', marginBottom: 16, color: 'var(--red)', fontSize: 13, display: 'flex', gap: 6 }}><AlertCircle size={14} />{error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Model Name</label>
            <input placeholder="e.g. My Pet Detector" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Object Classes (min. 2)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input placeholder="e.g. cat, dog, bird…" value={classInput} onChange={e => setClassInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addClass() } }} />
              <button onClick={addClass} style={{ padding: '10px 14px', background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 8, color: 'var(--accent)', cursor: 'pointer', flexShrink: 0 }}>
                <Plus size={16} />
              </button>
            </div>
            {classes.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {classes.map(c => (
                  <span key={c} onClick={() => setClasses(prev => prev.filter(x => x !== c))} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, fontSize: 12, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--red)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    {c} <X size={11} />
                  </span>
                ))}
              </div>
            )}
          </div>
          <button onClick={create} disabled={loading} style={{ padding: '12px', background: loading ? 'var(--surface)' : 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: loading ? 'var(--text-3)' : '#000', fontWeight: 700, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? <Loader2 size={16} className="spin" /> : <Brain size={16} />}
            {loading ? 'Creating…' : 'Create Model'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ModelDetail({ model, onRefresh }) {
  const [selectedClass, setSelectedClass] = useState(model.classes[0])
  const [uploading, setUploading] = useState(false)
  const [training, setTraining] = useState(false)
  const [detail, setDetail] = useState(model)

  const refresh = async () => {
    const res = await api.get(`/train/${model.id}/status`)
    setDetail(res.data); onRefresh()
  }

  useEffect(() => {
    if (detail.status === 'training') {
      const t = setInterval(refresh, 3000)
      return () => clearInterval(t)
    }
  }, [detail.status])

  const onDrop = useCallback(async (files) => {
    setUploading(true)
    const fd = new FormData()
    fd.append('class_name', selectedClass)
    files.forEach(f => fd.append('files', f))
    try { await api.post(`/train/${model.id}/upload-images`, fd); await refresh() } catch {}
    setUploading(false)
  }, [selectedClass, model.id])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, multiple: true })

  const startTrain = async () => {
    setTraining(true)
    try { await api.post(`/train/${model.id}/start`); await refresh() } catch (e) { alert(e.response?.data?.detail || 'Training failed to start') }
    setTraining(false)
  }

  const totalImages = Object.values(detail.image_counts || {}).reduce((a, b) => a + b, 0)
  const canTrain = totalImages >= 4 && detail.status !== 'training' && detail.status !== 'trained'

  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>{detail.model_name}</h3>
            <StatusBadge status={detail.status} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', display: 'flex', gap: 16 }}>
            <span><Layers size={11} style={{ marginRight: 4 }} />{detail.classes.length} classes</span>
            <span><Upload size={11} style={{ marginRight: 4 }} />{totalImages} images</span>
            {detail.accuracy && <span><Target size={11} style={{ marginRight: 4 }} />{detail.accuracy}% accuracy</span>}
          </div>
        </div>
        <button onClick={refresh} style={{ background: 'none', color: 'var(--text-3)', padding: 6, borderRadius: 6 }}><RefreshCw size={14} /></button>
      </div>

      {/* Class image counts */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {detail.classes.map(cls => (
          <div key={cls} onClick={() => setSelectedClass(cls)} style={{
            padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
            background: selectedClass === cls ? 'var(--accent-glow)' : 'var(--surface)',
            border: `1px solid ${selectedClass === cls ? 'rgba(0,212,255,0.4)' : 'var(--border)'}`,
            color: selectedClass === cls ? 'var(--accent)' : 'var(--text-2)'
          }}>
            {cls} <span style={{ opacity: 0.6 }}>({detail.image_counts?.[cls] || 0})</span>
          </div>
        ))}
      </div>

      {/* Upload area (only when not trained) */}
      {detail.status !== 'trained' && (
        <div {...getRootProps()} style={{
          border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 12, padding: 28,
          textAlign: 'center', cursor: 'pointer', background: isDragActive ? 'var(--accent-glow)' : 'var(--surface)',
          transition: 'all 0.2s'
        }}>
          <input {...getInputProps()} />
          {uploading ? <><Loader2 size={24} className="spin" color="var(--accent)" style={{ marginBottom: 8 }} /><div style={{ fontSize: 13, color: 'var(--accent)' }}>Uploading…</div></>
            : <><Upload size={24} color={isDragActive ? 'var(--accent)' : 'var(--text-3)'} style={{ marginBottom: 8 }} /><div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Upload images for <span style={{ color: 'var(--accent)' }}>{selectedClass}</span></div><div style={{ fontSize: 12, color: 'var(--text-3)' }}>Drag & drop or click — Upload at least 2 images per class</div></>}
        </div>
      )}

      {/* Status messages */}
      {detail.status === 'training' && (
        <div style={{ background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--accent)', fontSize: 13 }}>
          <Loader2 size={16} className="spin" /> Training in progress — this may take several minutes. The page will auto-refresh.
        </div>
      )}
      {detail.status === 'trained' && (
        <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(0,230,118,0.2)', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--green)', fontSize: 13 }}>
          <CheckCircle size={16} /> Model trained successfully! Accuracy: {detail.accuracy}%. You can now select it in the Detect page.
        </div>
      )}

      {/* Train button */}
      {canTrain && (
        <button onClick={startTrain} disabled={training} style={{ padding: '12px', background: training ? 'var(--surface)' : 'linear-gradient(135deg, #a855f7, #7c3aed)', color: training ? 'var(--text-3)' : '#fff', fontWeight: 700, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: training ? 'not-allowed' : 'pointer', boxShadow: training ? 'none' : '0 4px 20px rgba(168,85,247,0.3)' }}>
          {training ? <Loader2 size={16} className="spin" /> : <Play size={16} />}
          {training ? 'Starting…' : `Start Training (${totalImages} images, ${detail.classes.length} classes)`}
        </button>
      )}
    </div>
  )
}

export default function TrainPage() {
  const [models, setModels] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadModels = async () => {
    try { const res = await api.get('/train/list'); setModels(res.data) } catch {}
    setLoading(false)
  }

  useEffect(() => { loadModels() }, [])

  const onCreated = (m) => { setModels(prev => [m, ...prev]); setSelected(m.id) }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>Train Custom Models</h1>
          <p style={{ color: 'var(--text-2)' }}>Upload labeled images and train your own object detector with transfer learning.</p>
        </div>
        <button onClick={() => setShowCreate(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: '#000', fontWeight: 700, borderRadius: 10, cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,212,255,0.25)', flexShrink: 0 }}>
          <Plus size={16} /> New Model
        </button>
      </div>

      {showCreate && <CreateModelModal onClose={() => setShowCreate(false)} onCreate={onCreated} />}

      <div style={{ display: 'grid', gridTemplateColumns: models.length ? '280px 1fr' : '1fr', gap: 20 }}>
        {/* Model list */}
        {models.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>Your Models ({models.length})</div>
            {models.map(m => (
              <div key={m.id} onClick={() => setSelected(m.id)} style={{
                padding: '14px 16px', background: selected === m.id ? 'var(--surface-2)' : 'var(--bg-2)',
                border: `1px solid ${selected === m.id ? 'rgba(0,212,255,0.3)' : 'var(--border)'}`,
                borderRadius: 12, cursor: 'pointer', transition: 'all 0.2s'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{m.model_name}</span>
                  <StatusBadge status={m.status} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{m.classes.join(', ')}</div>
              </div>
            ))}
          </div>
        )}

        {/* Detail */}
        <div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-3)' }}><Loader2 size={28} className="spin" style={{ marginBottom: 12 }} /><div>Loading models…</div></div>
          ) : models.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 80, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16 }}>
              <Brain size={52} color="var(--text-3)" style={{ marginBottom: 16 }} />
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No custom models yet</div>
              <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 24 }}>Create a model, upload labeled images, and train your own object detector.</div>
              <button onClick={() => setShowCreate(true)} style={{ padding: '10px 24px', background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: '#000', fontWeight: 700, borderRadius: 10, cursor: 'pointer' }}>
                Create First Model
              </button>
            </div>
          ) : selected ? (
            <ModelDetail key={selected} model={models.find(m => m.id === selected)} onRefresh={loadModels} />
          ) : (
            <div style={{ textAlign: 'center', padding: 60, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 16, color: 'var(--text-3)' }}>
              <ChevronRight size={32} style={{ marginBottom: 12, opacity: 0.4 }} />
              <div>Select a model from the list to view details</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}