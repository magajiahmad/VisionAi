import React from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { Eye, EyeOff, Cpu, LogIn, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const { login, loading, error, clearError } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)

  const handleChange = (e) => {
    clearError()
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await login(form.email, form.password)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, position: 'relative'
    }}>
      <div style={{ position: 'fixed', top: '20%', left: '15%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '20%', right: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div className="fade-in" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, var(--accent), var(--purple))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 30px rgba(0,212,255,0.35)'
          }}>
            <Cpu size={26} color="#fff" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 6 }}>
            Welcome back
          </h1>
          <p style={{ color: 'var(--text-2)', fontSize: 14 }}>Sign in to your VisionAI account</p>
        </div>

        <div style={{
          background: 'var(--bg-2)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: 32,
          boxShadow: 'var(--shadow)'
        }}>
          {error && (
            <div style={{
              background: 'var(--red-dim)', border: '1px solid rgba(255,71,87,0.3)',
              borderRadius: 10, padding: '10px 14px', marginBottom: 20,
              display: 'flex', alignItems: 'center', gap: 8, color: 'var(--red)', fontSize: 13
            }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</label>
              <input
                name="email" type="email" required autoComplete="email"
                placeholder="you@example.com"
                value={form.email} onChange={handleChange}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  name="password" type={showPw ? 'text' : 'password'} required
                  placeholder="••••••••" value={form.password} onChange={handleChange}
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)} style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', color: 'var(--text-3)', padding: 4, border: 'none', cursor: 'pointer'
                }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} style={{
              marginTop: 8, width: '100%', padding: '13px 20px',
              background: loading ? 'var(--surface-2)' : 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              color: loading ? 'var(--text-3)' : '#000', fontWeight: 700, fontSize: 15,
              borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.2s', boxShadow: loading ? 'none' : '0 4px 20px rgba(0,212,255,0.25)',
              cursor: loading ? 'not-allowed' : 'pointer', border: 'none'
            }}>
              {loading
                ? <span className="spin" style={{ width: 18, height: 18, border: '2px solid var(--text-3)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block' }} />
                : <LogIn size={16} />}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-2)', fontSize: 14 }}>
          Don't have an account?{' '}
          <Link to="/signup" style={{ color: 'var(--accent)', fontWeight: 600 }}>Create one →</Link>
        </p>
      </div>
    </div>
  )
}