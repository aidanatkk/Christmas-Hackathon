import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { deleteMe, signOut, updateMe, uploadAvatar } from '../services/authService'
import { mockAuth } from '../services/mock'
import { isMock } from '../lib/supabase'
import { Avatar, ErrorBox } from '../components/ui'

export default function Settings() {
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
    if (!name.trim()) return setError('Name must not be empty')
    setBusy(true)
    try {
      setUser(await updateMe({ name: name.trim() }))
      setMsg('Profile saved')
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
    if (!file.type.startsWith('image/')) return setError('Choose an image')
    if (file.size > 2 * 1024 * 1024) return setError('Image must be smaller than 2 MB')
    try {
      setUser(await uploadAvatar(file))
      setMsg('Photo updated')
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeAccount() {
    if (!confirm('Delete your account forever? This cannot be undone.')) return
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
    <div style={{ maxWidth: 560 }} className="stack">
      <h1>Settings</h1>
      <ErrorBox error={error} />
      {msg && <div className="ok-box">{msg}</div>}

      <form className="card" onSubmit={save}>
        <h3>Profile</h3>
        <div className="row" style={{ marginBottom: 18 }}>
          <Avatar name={user.name} url={user.avatar_url} size={72} />
          <label className="btn btn-small btn-ghost">
            Change photo
            <input type="file" accept="image/*" onChange={avatar} hidden />
          </label>
        </div>
        <div className="field">
          <label>Name</label>
          <input value={name} onChange={e => setName(e.target.value)} maxLength={50} />
        </div>
        <div className="field">
          <label>Email</label>
          <input value={user.email || ''} disabled />
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
      </form>

      <div className="card">
        <h3>Danger zone</h3>
        <p className="muted small">You cannot delete the account while you are in an active exchange.</p>
        <button className="btn btn-ghost" onClick={removeAccount}>Delete account</button>
      </div>

      {isMock && (
        <div className="card">
          <h3>Demo data</h3>
          <p className="muted small">Everything is stored in this browser. Reset brings back the demo groups.</p>
          <button className="btn btn-small btn-ghost" onClick={() => { mockAuth.reset(); navigate('/') }}>Reset demo</button>
        </div>
      )}
    </div>
  )
}
