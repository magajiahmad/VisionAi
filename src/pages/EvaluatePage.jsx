import React, { useState, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import api from '../utils/api'
import {
  FlaskConical, Upload, Play, AlertCircle, Loader2,
  CheckCircle, XCircle, Target, BarChart2, Info
} from 'lucide-react'

// ── Metric Card ──────────────────────────────────────────────────────
function MetricCard({ label, value, color, description }) {
  const pct = typeof value === 'number' ? `${(value * 100).toFixed(1)}%` : value
  return (
    <div style={{ background: 'var(--bg-2)', border: `1px solid ${color}33`, borderRadius: 14, padding: 20, textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, borderRadius: '50%', background: `radial-gradient(circle, ${color}22 0%, transparent 70%)` }} />
      <div style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--mono)', color, marginBottom: 4 }}>{pct}</div>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{description}</div>
    </div>
  )
}

// ── Confusion Matrix ─────────────────────────────────────────────────
function ConfusionMatrix({ matrix, classes }) {
  if (!matrix || classes.length === 0) return null
  const max = Math.max(...classes.flatMap(t => classes.map(p => matrix[t]?.[p] || 0)), 1)

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1px' }}>
        Confusion Matrix (rows = actual, cols = predicted)
      </div>
      <table style={{ borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr>
            <th style={{ padding: '6px 10px', color: 'var(--text-3)', fontWeight: 600 }}>Actual \ Pred</th>
            {classes.map(cls => (
              <th key={cls} style={{ padding: '6px 10px', color: 'var(--accent)', fontWeight: 600, textTransform: 'capitalize', minWidth: 80 }}>{cls}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map(trueCls => (
            <tr key={trueCls}>
              <td style={{ padding: '6px 10px', color: 'var(--accent)', fontWeight: 600, textTransform: 'capitalize', borderRight: '1px solid var(--border)' }}>{trueCls}</td>
              {classes.map(predCls => {
                const val = matrix[trueCls]?.[predCls] || 0
                const isCorrect = trueCls === predCls
                const intensity = max > 0 ? val / max : 0
                return (
                  <td key={predCls} style={{
                    padding: '6px 10px', textAlign: 'center', fontFamily: 'var(--mono)', fontWeight: 700,
                    background: isCorrect
                      ? `rgba(0, 230, 118, ${0.1 + intensity * 0.5})`
                      : val > 0 ? `rgba(255, 71, 87, ${0.1 + intensity * 0.5})` : 'transparent',
                    color: isCorrect ? 'var(--green)' : val > 0 ? 'var(--red)' : 'var(--text-3)',
                    border: '1px solid var(--border)', borderRadius: 4
                  }}>
                    {val}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Per-class Metrics Table ──────────────────────────────────────────
function ClassMetricsTable({ classMetrics }) {
  const classes = Object.keys(classMetrics)
  if (classes.length === 0) return null

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            {['Class', 'Precision', 'Recall', 'F1-Score', 'Support', 'TP', 'FP', 'FN'].map(h => (
              <th key={h} style={{ padding: '10px 12px', textAlign: h === 'Class' ? 'left' : 'center', color: 'var(--text-2)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((cls, i) => {
            const m = classMetrics[cls]
            const f1Color = m.f1_score >= 0.8 ? 'var(--green)' : m.f1_score >= 0.5 ? 'var(--yellow)' : 'var(--red)'
            return (
              <tr key={cls} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600, textTransform: 'capitalize', color: 'var(--accent)' }}>{cls}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)' }}>{(m.precision * 100).toFixed(1)}%</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)' }}>{(m.recall * 100).toFixed(1)}%</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)', color: f1Color, fontWeight: 700 }}>{(m.f1_score * 100).toFixed(1)}%</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)', color: 'var(--text-2)' }}>{m.support}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)', color: 'var(--green)' }}>{m.tp}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)', color: 'var(--red)' }}>{m.fp}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center', fontFamily: 'var(--mono)', color: 'var(--yellow)' }}>{m.fn}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Per-image Results ────────────────────────────────────────────────
function PerImageResults({ results }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {results.map((r, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px',
          background: 'var(--surface)', borderRadius: 10,
          borderLeft: `3px solid ${r.correct ? 'var(--green)' : 'var(--red)'}`
        }}>
          {r.correct
            ? <CheckCircle size={16} color="var(--green)" style={{ flexShrink: 0 }} />
            : <XCircle size={16} color="var(--red)" style={{ flexShrink: 0 }} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.filename}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
              True: <span style={{ color: 'var(--green)', textTransform: 'capitalize' }}>{r.true_label}</span>
              {' → '}
              Predicted: <span style={{ color: r.correct ? 'var(--green)' : 'var(--red)', textTransform: 'capitalize' }}>{r.predicted_label}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)', flexShrink: 0 }}>
            {(r.confidence * 100).toFixed(1)}%
          </div>
        </div>
      ))}
    </div>
  )
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────
export default function EvaluatePage() {
  const [files, setFiles] = useState([])
  const [labelInputs, setLabelInputs] = useState({})
  const [confidence, setConfidence] = useState(0.5)
  const [models, setModels] = useState([])
  const [modelId, setModelId] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [activeSection, setActiveSection] = useState('summary')

  useEffect(() => {
    api.get('/train/list').then(r => setModels(r.data)).catch(() => {})
  }, [])

  const onDrop = useCallback(accepted => {
    setResult(null)
    setFiles(prev => {
      const existingNames = new Set(prev.map(f => f.name))
      const newFiles = accepted.filter(f => !existingNames.has(f.name))
      return [...prev, ...newFiles]
    })
    setLabelInputs(prev => {
      const updated = { ...prev }
      accepted.forEach(f => { if (!updated[f.name]) updated[f.name] = '' })
      return updated
    })
  }, [])

  const removeFile = (filename) => {
    setFiles(prev => prev.filter(f => f.name !== filename))
    setLabelInputs(prev => { const u = { ...prev }; delete u[filename]; return u })
  }

  const clearAll = () => { setFiles([]); setLabelInputs({}); setResult(null); setError('') }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, multiple: true
  })

  const runEval = async () => {
    // Validate all labels filled
    const missing = files.filter(f => !labelInputs[f.name]?.trim())
    if (missing.length > 0) {
      setError(`Please enter a true label for all ${missing.length} images`)
      return
    }
    if (files.length < 2) {
      setError('Upload at least 2 images to evaluate')
      return
    }
    setLoading(true); setError('')
    const fd = new FormData()
    files.forEach(f => fd.append('files', f))
    fd.append('labels', JSON.stringify(labelInputs))
    fd.append('confidence', confidence)
    if (modelId) fd.append('model_id', modelId)
    try {
      const res = await api.post('/evaluate/run', fd)
      setResult(res.data)
      setActiveSection('summary')
    } catch (e) {
      setError(e.response?.data?.detail || 'Evaluation failed')
    }
    setLoading(false)
  }

  const sections = ['summary', 'per-class', 'confusion', 'per-image']

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>Model Evaluation</h1>
        <p style={{ color: 'var(--text-2)' }}>Upload labeled test images to compute Precision, Recall, F1-Score and Confusion Matrix.</p>
      </div>

      {/* Info banner */}
      <div style={{ background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 12, padding: '12px 16px', marginBottom: 24, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Info size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
          Upload test images, enter the <strong style={{ color: 'var(--text)' }}>true label</strong> for each image, then click Run Evaluation. The system will detect objects in each image and compare predictions against your ground truth labels to compute accuracy metrics.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: result ? '420px 1fr' : '1fr', gap: 24 }}>
        {/* Left — Setup panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Dropzone */}
          <div {...getRootProps()} style={{
            border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 14, padding: 32, textAlign: 'center', cursor: 'pointer',
            background: isDragActive ? 'var(--accent-glow)' : 'var(--bg-2)', transition: 'all 0.2s'
          }}>
            <input {...getInputProps()} />
            <Upload size={32} color={files.length > 0 ? 'var(--accent)' : isDragActive ? 'var(--accent)' : 'var(--text-3)'} style={{ marginBottom: 10 }} />
            {files.length > 0
              ? <>
                  <div style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>{files.length} image{files.length > 1 ? 's' : ''} selected</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8 }}>Drop more images to add them</div>
                  <button onClick={e => { e.stopPropagation(); clearAll() }} style={{ fontSize: 11, padding: '4px 12px', background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 6, color: 'var(--red)', cursor: 'pointer' }}>Clear All</button>
                </>
              : <><div style={{ fontWeight: 600, marginBottom: 4 }}>Drop test images here</div><div style={{ fontSize: 12, color: 'var(--text-3)' }}>Select multiple images at once or drop batch</div></>}
          </div>

          {/* Label inputs */}
          {files.length > 0 && (
            <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>True Labels ({files.length} images)</span>
                <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{Object.values(labelInputs).filter(v => v.trim()).length}/{files.length} filled</span>
              </div>
              {files.map(f => (
                <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.name}>{f.name}</div>
                  <input
                    placeholder="e.g. cat"
                    value={labelInputs[f.name] || ''}
                    onChange={e => setLabelInputs(prev => ({ ...prev, [f.name]: e.target.value }))}
                    style={{ width: 110, padding: '6px 10px', fontSize: 12, flexShrink: 0 }}
                  />
                  <button onClick={() => removeFile(f.name)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '2px 4px', flexShrink: 0, fontSize: 14, lineHeight: 1 }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}
                  >✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Settings */}
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Confidence Threshold</label>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)' }}>{Math.round(confidence * 100)}%</span>
              </div>
              <input type="range" min="0.1" max="0.95" step="0.05" value={confidence}
                onChange={e => setConfidence(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }} />
            </div>
            {models.filter(m => m.status === 'trained').length > 0 && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Model</label>
                <select value={modelId} onChange={e => setModelId(e.target.value)}>
                  <option value="">General (COCO SSD MobileNet V2)</option>
                  {models.filter(m => m.status === 'trained').map(m => (
                    <option key={m.id} value={m.id}>{m.model_name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {error && (
            <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 10, padding: '10px 14px', color: 'var(--red)', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button onClick={runEval} disabled={files.length === 0 || loading} style={{
            padding: '13px', fontWeight: 700, fontSize: 15, borderRadius: 10, border: 'none',
            background: files.length > 0 && !loading ? 'linear-gradient(135deg, var(--accent), var(--accent-2))' : 'var(--surface)',
            color: files.length > 0 && !loading ? '#000' : 'var(--text-3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            cursor: files.length > 0 && !loading ? 'pointer' : 'not-allowed',
            boxShadow: files.length > 0 && !loading ? '0 4px 20px rgba(0,212,255,0.25)' : 'none',
            transition: 'all 0.2s'
          }}>
            {loading ? <Loader2 size={16} className="spin" /> : <Play size={16} />}
            {loading ? 'Running Evaluation…' : `Run Evaluation (${files.length} images)`}
          </button>
        </div>

        {/* Right — Results */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Section tabs */}
            <div style={{ display: 'flex', gap: 4, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 10, padding: 4, width: 'fit-content' }}>
              {sections.map(s => (
                <button key={s} onClick={() => setActiveSection(s)} style={{
                  padding: '7px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  background: activeSection === s ? 'var(--surface-2)' : 'transparent',
                  color: activeSection === s ? 'var(--accent)' : 'var(--text-2)',
                  border: activeSection === s ? '1px solid rgba(0,212,255,0.2)' : '1px solid transparent',
                  transition: 'all 0.2s', textTransform: 'capitalize'
                }}>{s.replace('-', ' ')}</button>
              ))}
            </div>

            {/* Summary */}
            {activeSection === 'summary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                  <MetricCard label="Accuracy" value={result.summary.accuracy} color="var(--accent)" description="Overall correct predictions" />
                  <MetricCard label="Precision" value={result.summary.macro_precision} color="var(--green)" description="Avg across all classes" />
                  <MetricCard label="Recall" value={result.summary.macro_recall} color="var(--yellow)" description="Avg across all classes" />
                  <MetricCard label="F1-Score" value={result.summary.macro_f1} color="var(--purple)" description="Harmonic mean P & R" />
                </div>
                <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                  {[
                    { label: 'Total Images', val: result.summary.total_images, color: 'var(--accent)' },
                    { label: 'Correct Predictions', val: result.summary.correct_predictions, color: 'var(--green)' },
                    { label: 'Wrong Predictions', val: result.summary.total_images - result.summary.correct_predictions, color: 'var(--red)' },
                    { label: 'Model Used', val: result.summary.model_used, color: 'var(--purple)' },
                  ].map(({ label, val, color }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{label}</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, color }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Per-class */}
            {activeSection === 'per-class' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '1px' }}>Per-Class Metrics</div>
                <ClassMetricsTable classMetrics={result.class_metrics} />
              </div>
            )}

            {/* Confusion matrix */}
            {activeSection === 'confusion' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '1px' }}>Confusion Matrix</div>
                <ConfusionMatrix matrix={result.confusion_matrix} classes={result.classes} />
                <div style={{ marginTop: 16, display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-3)' }}>
                  <span>🟢 Correct prediction</span>
                  <span>🔴 Wrong prediction</span>
                </div>
              </div>
            )}

            {/* Per-image */}
            {activeSection === 'per-image' && (
              <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '1px' }}>Per-Image Results ({result.per_image_results.length})</div>
                <PerImageResults results={result.per_image_results} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}