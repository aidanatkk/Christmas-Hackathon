import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { joinGroup } from '../services/groupService'
import { Snowflake, Sparkles } from '../components/Art'
import { ErrorBox } from '../components/ui'

export default function JoinGroup() {
  useLanguage()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    const clean = code.trim().toUpperCase()
    if (clean.length < 4) return setError("Enter the invite code from your organizer")
    setBusy(true)
    try {
      const group = await joinGroup(clean)
      navigate('/groups/' + group.id, { state: { joined: !group.already_member } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="page-with-art">
      <div className="content-deco">
        <Snowflake size={52} style={{ position: 'absolute', right: '6%', top: 0 }} />
        <Snowflake size={34} style={{ position: 'absolute', right: '30%', top: 60 }} />
      </div>
      <form onSubmit={submit}>
        <div className="page-title" style={{ marginBottom: 28 }}>
          <h1>{t("Join a Group")}</h1>
          <p>{t("Enter the invite code your organizer shared")} <Sparkles size={16} /></p>
        </div>
        <ErrorBox error={error} />
        <div className="field">
          <label>{t("Invite Code")}</label>
          <input
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            maxLength={16}
            placeholder={t("e.g. XMAS26")}
            style={{ fontSize: 22, letterSpacing: 6, fontWeight: 700, textAlign: 'center', padding: 18 }}
          />
        </div>
        <p className="muted small" style={{ marginBottom: 18 }}>{t("Got a link instead? Just open it — you will join automatically.")}</p>
        <button className="btn btn-block" disabled={busy}>{busy ? t("Joining...") : t("Join Group")}</button>
      </form>
      <div className="side-art">
        <img src="/img/gift-sparkle.png" alt={t("Gift")} style={{ maxWidth: 260 }} />
      </div>
    </div>
  )
}
