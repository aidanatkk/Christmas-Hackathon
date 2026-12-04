import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Avatar({ name, url, size = 40 }) {
  const letter = (name || '?').trim()[0].toUpperCase()
  const colors = ['#b5443b', '#2f5d45', '#e2b04a', '#7a5134', '#3b7357', '#c9554b']
  const color = colors[letter.charCodeAt(0) % colors.length]
  if (url) return <img className="avatar" src={url} alt={name} style={{ width: size, height: size }} />
  return (
    <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}>
      {letter}
    </span>
  )
}

export function Loader({ text = 'Loading...' }) {
  return (
    <div className="loader">
      <span className="spinner" />
      {text}
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  const text = typeof error === 'string' ? error : error.message
  return (
    <div className="error-box">
      <span>{text}</span>
      {onRetry && <button className="btn btn-small btn-ghost" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function Empty({ title, text, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

export function StatusBadge({ status }) {
  const labels = { pending: 'Waiting for draw', drawn: 'Draw done', completed: 'Completed' }
  return <span className={'badge badge-' + status}>{labels[status] || status}</span>
}

export function Protected({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
