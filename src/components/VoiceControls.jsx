import React from 'react'
import { Volume2, VolumeX, Square } from 'lucide-react'

export default function VoiceControls({ speech }) {
  const {
    enabled, setEnabled, speaking, supported,
    voices, selectedVoice, setSelectedVoice,
    rate, setRate, pitch, setPitch, volume, setVolume,
    stop
  } = speech

  if (!supported) return (
    <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.2)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: 'var(--red)' }}>
      ⚠ Text-to-speech not supported in this browser. Use Chrome or Edge.
    </div>
  )

  return (
    <div style={{ background: 'var(--bg-2)', border: `1px solid ${enabled ? 'rgba(0,212,255,0.25)' : 'var(--border)'}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 14, transition: 'border-color 0.3s' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {enabled
            ? <Volume2 size={16} color="var(--accent)" />
            : <VolumeX size={16} color="var(--text-3)" />}
          <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: enabled ? 'var(--accent)' : 'var(--text-3)' }}>
            Voice Feedback
          </span>
          {speaking && (
            <span style={{ fontSize: 10, background: 'var(--accent-glow)', border: '1px solid rgba(0,212,255,0.3)', color: 'var(--accent)', borderRadius: 20, padding: '2px 8px', fontFamily: 'var(--mono)', animation: 'pulse-accent 1.5s infinite' }}>
              SPEAKING
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {speaking && (
            <button onClick={stop} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 6, color: 'var(--red)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
              <Square size={10} /> Stop
            </button>
          )}
          {/* Toggle switch */}
          <div onClick={() => setEnabled(v => !v)} style={{ width: 44, height: 24, borderRadius: 12, background: enabled ? 'var(--accent)' : 'var(--surface-2)', cursor: 'pointer', position: 'relative', transition: 'background 0.3s', border: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: enabled ? 22 : 2, transition: 'left 0.3s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
          </div>
        </div>
      </div>

      {enabled && (
        <>
          {/* Voice selector */}
          {voices.length > 0 && (
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Voice</label>
              <select
                value={selectedVoice?.name || ''}
                onChange={e => setSelectedVoice(voices.find(v => v.name === e.target.value))}
                style={{ fontSize: 12 }}
              >
                {voices.filter(v => v.lang.startsWith('en')).map(v => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))}
              </select>
            </div>
          )}

          {/* Sliders */}
          {[
            { label: 'Speed', value: rate, setter: setRate, min: 0.5, max: 2, step: 0.1, display: `${rate.toFixed(1)}x` },
            { label: 'Pitch', value: pitch, setter: setPitch, min: 0.5, max: 2, step: 0.1, display: `${pitch.toFixed(1)}` },
            { label: 'Volume', value: volume, setter: setVolume, min: 0, max: 1, step: 0.1, display: `${Math.round(volume * 100)}%` },
          ].map(({ label, value, setter, min, max, step, display }) => (
            <div key={label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
                <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{display}</span>
              </div>
              <input
                type="range" min={min} max={max} step={step} value={value}
                onChange={e => setter(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
            </div>
          ))}
        </>
      )}
    </div>
  )
}