import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import api from '../utils/api'
import DetectionCanvas from '../components/DetectionCanvas'
import VoiceControls from '../components/VoiceControls'
import useSpeech from '../hooks/useSpeech'
import {
  Upload, Camera, Video, ScanSearch, X,
  AlertCircle, Loader2, CheckCircle, Target, Clock, Cpu
} from 'lucide-react'

const TABS = [
  { id: 'image', label: 'Image Upload', icon: Upload },
  { id: 'webcam', label: 'Live Webcam', icon: Camera },
  { id: 'video', label: 'Video Upload', icon: Video },
]

function ConfidenceSlider({ value, onChange }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Confidence Threshold</label>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)' }}>{Math.round(value * 100)}%</span>
      </div>
      <input type="range" min="0.1" max="0.95" step="0.05" value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }} />
    </div>
  )
}

function DetectionBadge({ det }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 8, borderLeft: `3px solid ${det.color}`
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, textTransform: 'capitalize' }}>{det.label}</div>
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: det.color, fontWeight: 700 }}>
        {Math.round(det.confidence * 100)}%
      </div>
    </div>
  )
}

// ── IMAGE TAB ─────────────────────────────────────────────────────────
function ImageTab({ models, speech }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [confidence, setConfidence] = useState(0.5)
  const [modelId, setModelId] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onDrop = useCallback(accepted => {
    const f = accepted[0]
    setFile(f); setResult(null); setError('')
    setPreview(URL.createObjectURL(f))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxFiles: 1
  })

  const detect = async () => {
    if (!file) return
    setLoading(true); setError('')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('confidence', confidence)
    if (modelId) fd.append('model_id', modelId)
    try {
      const res = await api.post('/detect/image', fd)
      setResult(res.data)
      // 🔊 Announce detections
      speech.announceDetections(res.data.detections)
    } catch (e) {
      setError(e.response?.data?.detail || 'Detection failed')
      speech.speak('Detection failed. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 340px' : '1fr', gap: 20 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Dropzone */}
        <div {...getRootProps()} style={{
          border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 16, padding: 40, textAlign: 'center', cursor: 'pointer',
          background: isDragActive ? 'var(--accent-glow)' : 'var(--bg-2)',
          transition: 'all 0.2s', minHeight: preview ? 'auto' : 200,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <input {...getInputProps()} />
          {preview
            ? <img src={preview} alt="preview" style={{ maxHeight: 400, maxWidth: '100%', borderRadius: 10, objectFit: 'contain' }} />
            : <>
              <Upload size={36} color={isDragActive ? 'var(--accent)' : 'var(--text-3)'} style={{ marginBottom: 12 }} />
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{isDragActive ? 'Drop it here!' : 'Drop an image here'}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>or click to browse — JPG, PNG, WEBP</div>
            </>}
        </div>

        {/* Controls */}
        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ConfidenceSlider value={confidence} onChange={setConfidence} />
          {models.filter(m => m.status === 'trained').length > 0 && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Model</label>
              <select value={modelId} onChange={e => setModelId(e.target.value)}>
                <option value="">General (COCO 80 classes)</option>
                {models.filter(m => m.status === 'trained').map(m => (
                  <option key={m.id} value={m.id}>{m.model_name} ({m.accuracy}% acc)</option>
                ))}
              </select>
            </div>
          )}
          {/* 🔊 Voice Controls */}
          <VoiceControls speech={speech} />

          {error && <div style={{ color: 'var(--red)', fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><AlertCircle size={14} />{error}</div>}

          <button onClick={detect} disabled={!file || loading} style={{
            padding: '12px 24px',
            background: file && !loading ? 'linear-gradient(135deg, var(--accent), var(--accent-2))' : 'var(--surface)',
            color: file && !loading ? '#000' : 'var(--text-3)', fontWeight: 700, borderRadius: 10, fontSize: 15,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            cursor: file && !loading ? 'pointer' : 'not-allowed', transition: 'all 0.2s',
            boxShadow: file && !loading ? '0 4px 20px rgba(0,212,255,0.25)' : 'none', border: 'none'
          }}>
            {loading ? <Loader2 size={16} className="spin" /> : <ScanSearch size={16} />}
            {loading ? 'Detecting…' : 'Run Detection'}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '1px' }}>Results</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
              {[
                { icon: Target, label: 'Objects Found', val: result.count, color: 'var(--accent)' },
                { icon: Clock, label: 'Inference Time', val: `${result.inference_time_s}s`, color: 'var(--green)' },
                { icon: Cpu, label: 'Model', val: result.model_used, color: 'var(--purple)' },
              ].map(({ icon: Icon, label, val, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--surface)', borderRadius: 8 }}>
                  <Icon size={14} color={color} />
                  <span style={{ fontSize: 12, color: 'var(--text-2)', flex: 1 }}>{label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--mono)', color }}>{val}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {result.detections.length === 0
                ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-3)', fontSize: 13 }}>No objects detected above threshold</div>
                : result.detections.map((d, i) => <DetectionBadge key={i} det={d} />)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 12, overflow: 'hidden' }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1px' }}>Annotated Image</div>
            <DetectionCanvas imageUrl={preview} detections={result.detections} />
          </div>
        </div>
      )}
    </div>
  )
}

// ── WEBCAM TAB ────────────────────────────────────────────────────────
function WebcamTab({ models, speech }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const intervalRef = useRef(null)
  const lastLabelsRef = useRef('')
  const [active, setActive] = useState(false)
  const [confidence, setConfidence] = useState(0.5)
  const [modelId, setModelId] = useState('')
  const [detections, setDetections] = useState([])
  const [fps, setFps] = useState(0)
  const fpsRef = useRef(0)
  const [error, setError] = useState('')

  const startCam = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setActive(true)
      speech.speak('Camera started. Live detection is now active.')
      const fpsInterval = setInterval(() => { setFps(fpsRef.current); fpsRef.current = 0 }, 1000)
      intervalRef.current = fpsInterval
    } catch (e) {
      setError('Camera access denied. Please allow camera permissions.')
    }
  }

  const stopCam = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      videoRef.current.srcObject = null
    }
    clearInterval(intervalRef.current)
    setActive(false); setDetections([])
    speech.stop()
    speech.speak('Camera stopped.')
  }

  useEffect(() => () => stopCam(), [])

  const captureAndDetect = async () => {
    if (!videoRef.current || !canvasRef.current) return
    const canvas = canvasRef.current
    const video = videoRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    canvas.toBlob(async blob => {
      if (!blob) return
      const fd = new FormData()
      fd.append('file', blob, 'frame.jpg')
      fd.append('confidence', confidence)
      if (modelId) fd.append('model_id', modelId)
      try {
        const res = await api.post('/detect/webcam-frame', fd)
        setDetections(res.data.detections)
        fpsRef.current++

        // 🔊 Only announce when detected objects change
        const newLabels = res.data.detections.map(d => d.label).sort().join(',')
        if (newLabels !== lastLabelsRef.current && res.data.detections.length > 0) {
          lastLabelsRef.current = newLabels
          speech.announceWebcam(res.data.detections)
        }

        // Draw boxes
        const ctx = canvas.getContext('2d')
        ctx.drawImage(video, 0, 0)
        res.data.detections.forEach(det => {
          const { x1, y1, x2, y2 } = det.bbox
          const bx = x1 * canvas.width, by = y1 * canvas.height
          const bw = (x2 - x1) * canvas.width, bh = (y2 - y1) * canvas.height
          ctx.strokeStyle = det.color; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh)
          ctx.fillStyle = det.color; ctx.font = 'bold 14px Outfit'
          const label = `${det.label} ${Math.round(det.confidence * 100)}%`
          const tw = ctx.measureText(label).width
          ctx.fillRect(bx, by - 20, tw + 10, 20)
          ctx.fillStyle = '#000'; ctx.fillText(label, bx + 5, by - 4)
        })
      } catch {}
    }, 'image/jpeg', 0.7)
  }

  useEffect(() => {
    if (!active) return
    const loop = setInterval(captureAndDetect, 300)
    return () => clearInterval(loop)
  }, [active, confidence, modelId])

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
      <div>
        <div style={{ position: 'relative', background: '#000', borderRadius: 16, overflow: 'hidden', aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <video ref={videoRef} style={{ display: 'none' }} playsInline muted />
          <canvas ref={canvasRef} style={{ width: '100%', display: active ? 'block' : 'none', borderRadius: 16 }} />
          {!active && (
            <div style={{ textAlign: 'center', color: 'var(--text-3)' }}>
              <Camera size={48} style={{ marginBottom: 12, opacity: 0.4 }} />
              <div>Camera preview will appear here</div>
            </div>
          )}
          {active && (
            <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 8 }}>
              <span style={{ background: 'rgba(255,71,87,0.9)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 4, fontFamily: 'var(--mono)' }}>● LIVE</span>
              <span style={{ background: 'rgba(0,0,0,0.7)', color: 'var(--green)', fontSize: 11, fontFamily: 'var(--mono)', padding: '3px 8px', borderRadius: 4 }}>{fps} FPS</span>
            </div>
          )}
        </div>
        {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 10, display: 'flex', gap: 6 }}><AlertCircle size={14} />{error}</div>}
        <div style={{ marginTop: 12 }}>
          {!active
            ? <button onClick={startCam} style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', color: '#000', fontWeight: 700, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', border: 'none' }}>
                <Camera size={16} /> Start Camera
              </button>
            : <button onClick={stopCam} style={{ width: '100%', padding: '12px', background: 'var(--red-dim)', color: 'var(--red)', border: '1px solid rgba(255,71,87,0.3)', fontWeight: 700, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}>
                <X size={16} /> Stop Camera
              </button>}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ConfidenceSlider value={confidence} onChange={setConfidence} />
          {models.filter(m => m.status === 'trained').length > 0 && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Model</label>
              <select value={modelId} onChange={e => setModelId(e.target.value)}>
                <option value="">General (COCO)</option>
                {models.filter(m => m.status === 'trained').map(m => <option key={m.id} value={m.id}>{m.model_name}</option>)}
              </select>
            </div>
          )}
          {/* 🔊 Voice Controls */}
          <VoiceControls speech={speech} />
        </div>

        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--mono)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1px' }}>Live Detections ({detections.length})</div>
          {detections.length === 0
            ? <div style={{ color: 'var(--text-3)', fontSize: 12, textAlign: 'center', padding: 16 }}>No objects detected</div>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{detections.map((d, i) => <DetectionBadge key={i} det={d} />)}</div>}
        </div>
      </div>
    </div>
  )
}

// ── VIDEO TAB ─────────────────────────────────────────────────────────
function VideoTab({ models, speech }) {
  const [file, setFile] = useState(null)
  const [confidence, setConfidence] = useState(0.5)
  const [modelId, setModelId] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onDrop = useCallback(accepted => { setFile(accepted[0]); setResult(null); setError('') }, [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'video/*': [] }, maxFiles: 1 })

  const detect = async () => {
    if (!file) return
    setLoading(true); setError('')
    speech.speak('Analyzing video. Please wait.')
    const fd = new FormData()
    fd.append('file', file); fd.append('confidence', confidence)
    if (modelId) fd.append('model_id', modelId)
    try {
      const res = await api.post('/detect/video', fd)
      setResult(res.data)
      // 🔊 Announce video summary
      if (res.data.summary && res.data.summary.length > 0) {
        const count = res.data.summary.length
        const objectWord = count === 1 ? 'object' : 'objects'
        let message = `Video analysis complete. ${count} unique ${objectWord} found. `
        res.data.summary.slice(0, 5).forEach(s => {
          message += `${s.label}, detected in ${s.frames_detected} frames. `
        })
        speech.speak(message)
      } else {
        speech.speak('Video analysis complete. No objects detected.')
      }
    } catch (e) {
      setError(e.response?.data?.detail || 'Video processing failed')
      speech.speak('Video processing failed.')
    }
    setLoading(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div {...getRootProps()} style={{ border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 16, padding: 48, textAlign: 'center', cursor: 'pointer', background: isDragActive ? 'var(--accent-glow)' : 'var(--bg-2)', transition: 'all 0.2s' }}>
        <input {...getInputProps()} />
        <Video size={40} color={file ? 'var(--accent)' : isDragActive ? 'var(--accent)' : 'var(--text-3)'} style={{ marginBottom: 12 }} />
        {file
          ? <><div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--accent)' }}>{file.name}</div><div style={{ fontSize: 12, color: 'var(--text-3)' }}>{(file.size / 1024 / 1024).toFixed(1)} MB</div></>
          : <><div style={{ fontWeight: 600, marginBottom: 4 }}>Drop a video here</div><div style={{ fontSize: 12, color: 'var(--text-3)' }}>MP4, AVI, MOV, WEBM</div></>}
      </div>

      <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ConfidenceSlider value={confidence} onChange={setConfidence} />
        {/* 🔊 Voice Controls */}
        <VoiceControls speech={speech} />
        {error && <div style={{ color: 'var(--red)', fontSize: 13, display: 'flex', gap: 6 }}><AlertCircle size={14} />{error}</div>}
        <button onClick={detect} disabled={!file || loading} style={{ padding: '12px', background: file && !loading ? 'linear-gradient(135deg, var(--accent), var(--accent-2))' : 'var(--surface)', color: file && !loading ? '#000' : 'var(--text-3)', fontWeight: 700, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: file && !loading ? 'pointer' : 'not-allowed', transition: 'all 0.2s', border: 'none' }}>
          {loading ? <><Loader2 size={16} className="spin" /> Analyzing video…</> : <><ScanSearch size={16} /> Analyze Video</>}
        </button>
      </div>

      {result && (
        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 12 }}>
            Video Analysis — {result.total_frames_analyzed} frames · {result.video_duration_s}s
          </div>
          {result.error && <div style={{ color: 'var(--yellow)', fontSize: 12, marginBottom: 12 }}>{result.error}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {result.summary.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, borderLeft: `3px solid ${s.color}` }}>
                <span style={{ flex: 1, fontWeight: 600, textTransform: 'capitalize' }}>{s.label}</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: s.color }}>{s.frames_detected} frames</span>
              </div>
            ))}
            {result.summary.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: 20 }}>No objects detected</div>}
          </div>
        </div>
      )}
    </div>
  )
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────
export default function DetectPage() {
  const [tab, setTab] = useState('image')
  const [models, setModels] = useState([])
  const speech = useSpeech()

  useEffect(() => {
    api.get('/train/list').then(r => setModels(r.data)).catch(() => {})
  }, [])

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>Object Detection</h1>
        <p style={{ color: 'var(--text-2)' }}>Upload an image, video, or use your webcam for real-time AI detection with voice feedback.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 4, marginBottom: 24, width: 'fit-content' }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => { speech.stop(); setTab(id) }} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '9px 18px', borderRadius: 9,
            fontSize: 13, fontWeight: 600, cursor: 'pointer',
            background: tab === id ? 'var(--surface-2)' : 'transparent',
            color: tab === id ? 'var(--accent)' : 'var(--text-2)',
            border: tab === id ? '1px solid rgba(0,212,255,0.2)' : '1px solid transparent',
            transition: 'all 0.2s'
          }}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === 'image' && <ImageTab models={models} speech={speech} />}
      {tab === 'webcam' && <WebcamTab models={models} speech={speech} />}
      {tab === 'video' && <VideoTab models={models} speech={speech} />}
    </div>
  )
}