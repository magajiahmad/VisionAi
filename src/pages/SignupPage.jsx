import React from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { Eye, EyeOff, Cpu, UserPlus, AlertCircle, CheckCircle } from 'lucide-react'

export default function SignupPage() {
  const { signup, loading, error, clearError } = useAuthStore()
  const [form, setForm] = useState({ full_name: '', username: '', email: '', password: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleChange = (e) => {
    clearError(); setLocalError('')
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  const pwStrength = () => {
    const p = form.password
    if (!p) return 0
    let s = 0
    if (p.length >= 8) s++
    if (/[A-Z]/.test(p)) s++
    if (/[0-9]/.test(p)) s++
    if (/[^a-zA-Z0-9]/.test(p)) s++
    return s
  }
  const strength = pwStrength()
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['', 'var(--red)', 'var(--yellow)', '#00b4d8', 'var(--green)']

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setLocalError('Passwords do not match'); return }
    if (form.password.length < 6) { setLocalError('Password must be at least 6 characters'); return }
    await signup({ full_name: form.full_name, username: form.username, email: form.email, password: form.password })
  }

  const displayError = localError || error

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, position: 'relative'
    }}>
      <div style={{ position: 'fixed', top: '15%', right: '10%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,212,255,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '10%', left: '10%', width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div className="fade-in" style={{ width: '100%', maxWidth: 460 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, var(--accent), var(--purple))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 30px rgba(0,212,255,0.35)'
          }}>
            <Cpu size={26} color="#fff" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>Create account</h1>
          <p style={{ color: 'var(--text-2)', fontSize: 14 }}>Start detecting and training models today</p>
        </div>

        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 20, padding: 32, boxShadow: 'var(--shadow)' }}>
          {displayError && (
            <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 10, padding: '10px 14px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--red)', fontSize: 13 }}>
              <AlertCircle size={15} /> {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Full Name</label>
                <input name="full_name" placeholder="John Doe" value={form.full_name} onChange={handleChange} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Username</label>
                <input name="username" required placeholder="johndoe" value={form.username} onChange={handleChange} />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</label>
              <input name="email" type="email" required placeholder="you@example.com" value={form.email} onChange={handleChange} />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input name="password" type={showPw ? 'text' : 'password'} required placeholder="Min. 6 characters" value={form.password} onChange={handleChange} style={{ paddingRight: 44 }} />
                <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', color: 'var(--text-3)', padding: 4 }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[1,2,3,4].map(i => (
                      <div key={i} style={{ height: 3, flex: 1, borderRadius: 2, background: i <= strength ? strengthColors[strength] : 'var(--border)', transition: 'all 0.3s' }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 11, color: strengthColors[strength], marginTop: 4, display: 'block' }}>{strengthLabels[strength]}</span>
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input name="confirm" type={showPw ? 'text' : 'password'} required placeholder="Repeat password" value={form.confirm} onChange={handleChange} style={{ paddingRight: 44 }} />
                {form.confirm && form.password === form.confirm && (
                  <CheckCircle size={16} color="var(--green)" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }} />
                )}
              </div>
            </div>

            <button type="submit" disabled={loading} style={{
              marginTop: 8, width: '100%', padding: '13px 20px',
              background: loading ? 'var(--surface-2)' : 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              color: loading ? 'var(--text-3)' : '#000', fontWeight: 700, fontSize: 15,
              borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.2s', boxShadow: loading ? 'none' : '0 4px 20px rgba(0,212,255,0.25)',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}>
              {loading ? <span className="spin" style={{ width: 18, height: 18, border: '2px solid var(--text-3)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block' }} /> : <UserPlus size={16} />}
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-2)', fontSize: 14 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in →</Link>
        </p>
      </div>
    </div>
  )
}