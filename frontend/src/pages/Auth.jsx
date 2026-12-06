import LanguageSelect from '../components/LanguageSelect'
import { t, useLanguage } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { signIn, signUp } from '../services/authService'
import { mockAuth } from '../services/mock'
import { isMock } from '../lib/supabase'
import { Logo } from '../components/Art'
import { Avatar, ErrorBox } from '../components/ui'
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon, TelegramIcon, UserIcon } from '../components/Icons'

export default function Auth({ mode }) {
  useLanguage()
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
    if (tab === 'register' && !name.trim()) return setError("Enter your name")
    if (password.length < 6) return setError("Password should be at least 6 characters")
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
      <div className="auth-box">
        <LanguageSelect />
        <a href="/" style={{ textDecoration: 'none' }}><Logo big /></a>

        <div className="auth-tabs">
          <button className={tab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>{t("Log In")}</button>
          <button className={tab === 'register' ? 'active' : ''} onClick={() => switchTab('register')}>{t("Sign Up")}</button>
        </div>

        <div className="auth-card">
          <ErrorBox error={error} />
          <form onSubmit={submit}>
            {tab === 'register' && (
              <div className="field input-icon">
                <UserIcon size={20} />
                <input value={name} onChange={e => setName(e.target.value)} maxLength={50} placeholder={t("Name")} autoComplete="name" />
              </div>
            )}
            <div className="field input-icon">
              <MailIcon size={20} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder={t("Email address")} autoComplete="email" />
            </div>
            <div className="field input-icon">
              <LockIcon size={20} />
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder={t("Password")}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              />
              <button type="button" className="icon-btn eye" onClick={() => setShow(!show)} aria-label={t("Show password")}>
                {show ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </div>
            <button className="btn btn-block" disabled={busy} style={{ marginTop: 4, padding: 15 }}>
              {busy ? t("Please wait...") : tab === 'login' ? t("Log In") : t("Create Account")}
            </button>
          </form>

          <div className="divider">{t("or continue with")}</div>
          <button className="tg-btn" onClick={() => setInfo("Telegram login is coming soon. Please use your email for now.")}>
            <TelegramIcon /> {t("Continue with Telegram")} </button>
          {info && <div className="info-box">{t(info)}</div>}

          <div className="auth-switch">
            {tab === 'register' ? (
              <>{t("Already have an account?")} <button onClick={() => switchTab('login')}>{t("Log in")}</button></>
            ) : (
              <>{t("Don't have an account?")} <button onClick={() => switchTab('register')}>{t("Sign up")}</button></>
            )}
          </div>
        </div>

        {isMock && (
          <details className="demo-users">
            <summary>{t("Demo accounts")}</summary>
            <span className="small muted">{t("Password: demo1234")}</span>
            <div className="chips">
              {mockAuth.demoUsers().map(u => (
                <button key={u.email} className="chip" onClick={() => quick(u.email)} disabled={busy}>
                  <Avatar name={u.name} url={u.avatar_url} size={24} />
                  {u.name}
                </button>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}
