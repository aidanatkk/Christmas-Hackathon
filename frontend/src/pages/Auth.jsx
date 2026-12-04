import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { signIn, signUp } from '../services/authService'
import { mockAuth } from '../services/mock'
import { isMock } from '../lib/supabase'
import { Logo, Snowflake, Sparkle } from '../components/Art'
import { Avatar, ErrorBox } from '../components/ui'
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon, TelegramIcon, UserIcon } from '../components/Icons'

export default function Auth({ mode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, refresh } = useAuth()
  const [tab, setTab] = useState(mode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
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

  function switchTab(t) {
    setTab(t)
    setError('')
    setInfo('')
  }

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
      <img className="corner" src="/img/pine-corner.png" alt="" style={{ top: 0, left: 0, width: 190 }} />
      <img className="corner" src="/img/ornaments.png" alt="" style={{ top: 0, right: '6%', width: 130 }} />
      <img className="corner" src="/img/pine-br.png" alt="" style={{ bottom: 0, right: 0, width: 170 }} />
      <Snowflake size={60} style={{ position: 'absolute', left: '8%', top: '24%' }} />
      <Snowflake size={40} style={{ position: 'absolute', left: '7%', top: '45%' }} />
      <Snowflake size={48} style={{ position: 'absolute', right: '9%', top: '74%' }} />
      <Snowflake size={56} style={{ position: 'absolute', left: '5%', bottom: '2%' }} />
      <Sparkle size={16} color="#e7d6c6" style={{ position: 'absolute', left: '22%', top: '9%' }} />
      <Sparkle size={14} color="#e7d6c6" style={{ position: 'absolute', right: '22%', top: '9%' }} />
      <Sparkle size={14} color="#e7d6c6" style={{ position: 'absolute', left: '6%', top: '62%' }} />
      <Sparkle size={12} color="#e7d6c6" style={{ position: 'absolute', left: '12%', top: '72%' }} />

      <div className="auth-box">
        <a href="/" style={{ textDecoration: 'none' }}><Logo big /></a>

        <div className="auth-tabs">
          <button className={tab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>Log In</button>
          <button className={tab === 'register' ? 'active' : ''} onClick={() => switchTab('register')}>Sign Up</button>
        </div>

        <div className="auth-card">
          <ErrorBox error={error} />
          <form onSubmit={submit}>
            {tab === 'register' && (
              <div className="field input-icon">
                <UserIcon size={20} />
                <input value={name} onChange={e => setName(e.target.value)} maxLength={50} placeholder="Name" autoComplete="name" />
              </div>
            )}
            <div className="field input-icon">
              <MailIcon size={20} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email address" autoComplete="email" />
            </div>
            <div className="field input-icon">
              <LockIcon size={20} />
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="Password"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              />
              <button type="button" className="icon-btn eye" onClick={() => setShow(!show)} aria-label="Show password">
                {show ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </div>
            <button className="btn btn-block" disabled={busy} style={{ marginTop: 4, padding: 15 }}>
              {busy ? 'Please wait...' : tab === 'login' ? 'Log In' : 'Create Account'}
            </button>
          </form>

          <div className="divider">or continue with</div>
          <button className="tg-btn" onClick={() => setInfo('Telegram login is coming soon. Please use your email for now.')}>
            <TelegramIcon />
            Continue with Telegram
          </button>
          {info && <div className="info-box">{info}</div>}

          <div className="auth-switch">
            {tab === 'register' ? (
              <>Already have an account? <button onClick={() => switchTab('login')}>Log in</button></>
            ) : (
              <>Don't have an account? <button onClick={() => switchTab('register')}>Sign up</button></>
            )}
          </div>
        </div>

        {isMock && (
          <div className="demo-users">
            <span className="small muted">Demo accounts, password demo1234</span>
            <div className="chips">
              {mockAuth.demoUsers().map(u => (
                <button key={u.email} className="chip" onClick={() => quick(u.email)} disabled={busy}>
                  <Avatar name={u.name} url={u.avatar_url} size={24} />
                  {u.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
