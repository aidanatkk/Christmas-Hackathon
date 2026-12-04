import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { signIn, signUp } from '../services/authService'
import { mockAuth } from '../services/mock'
import { isMock } from '../lib/supabase'
import { GiftPile, Logo, Snow } from '../components/Art'
import { ErrorBox } from '../components/ui'

export default function Auth({ mode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, refresh } = useAuth()
  const [tab, setTab] = useState(mode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const next = (location.state && location.state.from) || sessionStorage.getItem('giftly-next') || '/dashboard'

  useEffect(() => {
    setTab(mode)
  }, [mode])

  useEffect(() => {
    if (user) {
      sessionStorage.removeItem('giftly-next')
      navigate(next, { replace: true })
    }
  }, [user])

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (tab === 'register' && !name.trim()) return setError('Enter your name')
    if (password.length < 6) return setError('Password should be at least 6 characters')
    setBusy(true)
    try {
      if (tab === 'register') await signUp(name, email, password)
      else await signIn(email, password)
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function quick(demoEmail) {
    setBusy(true)
    setError('')
    try {
      await signIn(demoEmail, 'demo1234')
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <Snow />
        <Link to="/" style={{ textDecoration: 'none' }}><Logo light /></Link>
        <div>
          <h2>Make this holiday season magical</h2>
          <p>Draw names, share wishlists and keep the surprise until the very end.</p>
        </div>
        <GiftPile />
      </div>

      <div className="auth-form">
        <div className="card">
          <h2>{tab === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p className="muted">{tab === 'login' ? 'Log in to see your groups' : 'It takes less than a minute'}</p>

          <div className="tabs">
            <button className={tab === 'login' ? 'active' : ''} onClick={() => setTab('login')}>Log In</button>
            <button className={tab === 'register' ? 'active' : ''} onClick={() => setTab('register')}>Sign Up</button>
          </div>

          <ErrorBox error={error} />

          <form onSubmit={submit}>
            {tab === 'register' && (
              <div className="field">
                <label>Name</label>
                <input value={name} onChange={e => setName(e.target.value)} maxLength={50} placeholder="Your name" />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="At least 6 characters" />
            </div>
            <button className="btn btn-block" disabled={busy}>
              {busy ? 'Please wait...' : tab === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          </form>

          {isMock && (
            <div className="demo-users">
              <span className="small muted">Demo accounts (password demo1234):</span>
              <div className="chips">
                {mockAuth.demoUsers().map(u => (
                  <button key={u.email} className="chip" onClick={() => quick(u.email)} disabled={busy}>{u.name}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
