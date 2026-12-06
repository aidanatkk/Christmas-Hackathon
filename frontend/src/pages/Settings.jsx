import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { deleteMe, signOut, updateMe, uploadAvatar } from '../services/authService'
import { mockAuth } from '../services/mock'
import { isMock } from '../lib/supabase'
import { Snowflake, Sparkles } from '../components/Art'
import { CheckIcon, MailIcon, UserIcon } from '../components/Icons'
import { Avatar, ErrorBox } from '../components/ui'

export default function Settings() {
  useLanguage()
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user.name)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    if (!name.trim()) return setError("Name must not be empty")
    setBusy(true)
    try {
      setUser(await updateMe({ name: name.trim() }))
      setMsg("Profile saved")
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function avatar(e) {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setMsg('')
    if (!file.type.startsWith('image/')) return setError("Choose an image")
    if (file.size > 2 * 1024 * 1024) return setError("Image must be smaller than 2 MB")
    try {
      setUser(await uploadAvatar(file))
      setMsg("Photo updated")
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeAccount() {
    if (!confirm(t("Delete your account forever? This cannot be undone."))) return
    setError('')
    try {
      await deleteMe()
      await signOut()
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="content-deco">
        <Snowflake size={52} style={{ position: 'absolute', right: '-30%', top: 0 }} />
      </div>
      <div className="page-title" style={{ marginBottom: 26 }}>
        <h1>{t("Settings")}</h1>
        <p>{t("Your profile and account")} <Sparkles size={16} /></p>
      </div>
      <ErrorBox error={error} />
      {msg && <div className="ok-box"><CheckIcon size={18} />{t(msg)}</div>}

      <form className="card" onSubmit={save}>
        <h3 style={{ marginBottom: 18 }}>{t("Profile")}</h3>
        <div className="row" style={{ marginBottom: 22, gap: 18 }}>
          <Avatar name={user.name} url={user.avatar_url} size={84} />
          <label className="btn btn-outline btn-small"> {t("Change photo")} <input type="file" accept="image/*" onChange={avatar} hidden />
          </label>
        </div>
        <div className="field input-icon">
          <UserIcon size={20} />
          <input value={name} onChange={e => setName(e.target.value)} maxLength={50} placeholder={t("Name")} />
        </div>
        <div className="field input-icon">
          <MailIcon size={20} />
          <input value={user.email || ''} disabled />
        </div>
        <button className="btn" disabled={busy}>{busy ? t("Saving...") : t("Save changes")}</button>
      </form>

      <div className="card" style={{ marginTop: 18 }}>
        <h3>{t("Delete account")}</h3>
        <p className="muted small" style={{ margin: '6px 0 14px' }}>{t("You cannot delete the account while you are in an active exchange.")}</p>
        <button className="btn btn-outline" onClick={removeAccount}>{t("Delete account")}</button>
      </div>

      {isMock && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3>{t("Demo data")}</h3>
          <p className="muted small" style={{ margin: '6px 0 14px' }}>{t("Everything is stored in this browser. Reset brings back the demo groups.")}</p>
          <button className="btn btn-soft btn-small" onClick={() => { mockAuth.reset(); navigate('/') }}>{t("Reset demo")}</button>
        </div>
      )}
    </div>
  )
}
