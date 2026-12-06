import { t, useLanguage } from '../lib/i18n'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { CalendarIcon, CheckIcon } from './Icons'

const colors = ['var(--ribbon)', 'var(--garland)', 'var(--cacao)']

export function Avatar({ name, url, size = 40, title }) {
  useLanguage()
  const letter = ((name || '?').trim()[0] || '?').toUpperCase()
  if (url) return <img className="avatar" src={url} alt={name} title={title || name} style={{ width: size, height: size }} />
  return (
    <span className="avatar" title={title || name} style={{ width: size, height: size, background: colors[letter.charCodeAt(0) % colors.length], fontSize: size * 0.42 }}>
      {letter}
    </span>
  )
}

export function Loader({ text = t("Loading...") }) {
  useLanguage()
  return (
    <div className="loader">
      <span className="spinner" />
      {text}
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  useLanguage()
  if (!error) return null
  const text = typeof error === 'string' ? error : error.message
  return (
    <div className="error-box">
      <span>{t(text)}</span>
      {onRetry && <button className="btn btn-small btn-soft" onClick={onRetry}>{t("Try again")}</button>}
    </div>
  )
}

export function Empty({ title, text, children }) {
  useLanguage()
  return (
    <div className="empty">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children && <div style={{ marginTop: 16 }}>{children}</div>}
    </div>
  )
}

export function StatusPill({ status, big }) {
  useLanguage()
  if (status === 'drawn') {
    return (
      <span className="pill pill-drawn" style={big ? { padding: '9px 18px', fontSize: 15 } : null}>
        {big && <span className="check-dot" style={{ width: 20, height: 20 }}><CheckIcon size={13} width={3} /></span>} {t("Draw completed")} </span>
    )
  }
  if (status === 'completed') return <span className="pill pill-completed" style={big ? { padding: '9px 18px', fontSize: 15 } : null}>{t("Exchange finished")}</span>
  return <span className="pill pill-pending" style={big ? { padding: '9px 18px', fontSize: 15 } : null}>{t("Waiting for draw")}</span>
}

export function PriorityPill({ priority }) {
  useLanguage()
  if (priority === 'high') return <span className="pill pill-high">{t("High priority")}</span>
  if (priority === 'low') return <span className="pill pill-low"><span className="dot" />{t("Low")}</span>
  return <span className="pill pill-medium"><span className="dot" />{t("Medium")}</span>
}

export function Protected({ children }) {
  useLanguage()
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

export function DateField({ value, onChange, min, disabled }) {
  useLanguage()
  const label = value
    ? new Date(value + 'T12:00:00').toLocaleDateString(document.documentElement.lang, { month: 'short', day: 'numeric', year: 'numeric' })
    : t("Pick a date")

  function open(e) {
    const input = e.currentTarget.querySelector('input')
    if (!disabled && input.showPicker) {
      try {
        input.showPicker()
      } catch (err) {
        input.focus()
      }
    }
  }

  return (
    <div className={'date-field' + (disabled ? ' disabled' : '')} onClick={open}>
      <CalendarIcon size={19} />
      <span>{label}</span>
      <input type="date" value={value} min={min} disabled={disabled} onChange={e => onChange(e.target.value)} tabIndex={-1} />
    </div>
  )
}
