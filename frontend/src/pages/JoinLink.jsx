import { t, useLanguage } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { joinGroup } from '../services/groupService'
import { ErrorBox, Loader } from '../components/ui'
import { Logo } from '../components/Art'

export default function JoinLink() {
  useLanguage()
  const { code } = useParams()
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    joinGroup(code)
      .then(g => navigate('/groups/' + g.id, { replace: true, state: { joined: !g.already_member } }))
      .catch(e => setError(e.message))
  }, [user, code])

  if (loading) return <Loader />

  if (!user) {
    sessionStorage.setItem('giftly-next', '/join/' + code)
    return <Navigate to="/register" replace />
  }

  return (
    <div className="not-found">
      <Logo />
      {error ? (
        <div style={{ marginTop: 20, maxWidth: 400 }}>
          <ErrorBox error={error} />
          <Link className="btn" to="/dashboard">{t("Go to dashboard")}</Link>
        </div>
      ) : (
        <Loader text={t("Joining the group...")} />
      )}
    </div>
  )
}
