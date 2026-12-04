import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { joinGroup } from '../services/groupService'
import { ErrorBox } from '../components/ui'
import { GiftIcon } from '../components/Art'

export default function JoinGroup() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    const clean = code.trim().toUpperCase()
    if (clean.length < 4) return setError('Enter the invite code from your organizer')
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
    <div style={{ maxWidth: 460 }}>
      <h1>Join a group</h1>
      <p className="muted">Ask the organizer for the invite code or link.</p>
      <form className="card" onSubmit={submit} style={{ marginTop: 20, textAlign: 'center' }}>
        <GiftIcon size={56} />
        <ErrorBox error={error} />
        <div className="field">
          <input
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            maxLength={16}
            placeholder="XMAS26"
            style={{ textAlign: 'center', fontSize: 24, letterSpacing: 4, fontWeight: 700 }}
          />
        </div>
        <button className="btn btn-block" disabled={busy}>{busy ? 'Joining...' : 'Join group'}</button>
      </form>
    </div>
  )
}
