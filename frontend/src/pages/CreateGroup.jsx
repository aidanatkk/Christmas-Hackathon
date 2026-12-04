import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createGroup } from '../services/groupService'
import { ErrorBox } from '../components/ui'
import { fromInput, toInput } from '../lib/format'

function inDays(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(18, 0, 0, 0)
  return toInput(d.toISOString())
}

export default function CreateGroup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    description: '',
    budget: '10000',
    currency: 'KZT',
    draw_date: inDays(3),
    exchange_date: inDays(14)
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function set(key, value) {
    setForm({ ...form, [key]: value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Enter a group name')
    if (!(Number(form.budget) > 0)) return setError('Budget must be greater than 0')
    if (new Date(form.exchange_date) <= new Date(form.draw_date)) return setError('Exchange date must be after the draw date')
    if (new Date(form.exchange_date) <= new Date()) return setError('Exchange date must be in the future')

    setBusy(true)
    try {
      const group = await createGroup({
        name: form.name.trim(),
        description: form.description.trim() || null,
        budget: Number(form.budget),
        currency: form.currency,
        draw_date: fromInput(form.draw_date),
        exchange_date: fromInput(form.exchange_date)
      })
      navigate('/groups/' + group.id)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 620 }}>
      <h1>Create a group</h1>
      <p className="muted">You will be the organizer. After creating, share the invite link.</p>
      <form className="card" onSubmit={submit} style={{ marginTop: 20 }}>
        <ErrorBox error={error} />
        <div className="field">
          <label>Group name</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} maxLength={100} placeholder="Office Party 2026" />
        </div>
        <div className="field">
          <label>Description (optional)</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} maxLength={500} placeholder="Rules, theme, place of the party..." />
        </div>
        <div className="grid grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label>Budget</label>
            <input type="number" min="1" value={form.budget} onChange={e => set('budget', e.target.value)} />
          </div>
          <div className="field">
            <label>Currency</label>
            <select value={form.currency} onChange={e => set('currency', e.target.value)}>
              <option>KZT</option>
              <option>USD</option>
              <option>EUR</option>
              <option>RUB</option>
            </select>
          </div>
          <div className="field">
            <label>Draw date</label>
            <input type="datetime-local" value={form.draw_date} onChange={e => set('draw_date', e.target.value)} />
          </div>
          <div className="field">
            <label>Gift exchange date</label>
            <input type="datetime-local" value={form.exchange_date} onChange={e => set('exchange_date', e.target.value)} />
          </div>
        </div>
        <button className="btn btn-block" disabled={busy}>{busy ? 'Creating...' : '🎁 Create group'}</button>
      </form>
    </div>
  )
}
