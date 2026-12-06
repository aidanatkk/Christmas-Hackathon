import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createGroup } from '../services/groupService'
import { Snowflake, Sparkle, Sparkles } from '../components/Art'
import { DateField, ErrorBox } from '../components/ui'
import { fromDateInput, toDateInput } from '../lib/format'

function inDays(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return toDateInput(d.toISOString())
}

export default function CreateGroup() {
  useLanguage()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    description: '',
    budget: '',
    currency: 'KZT',
    draw_date: inDays(3),
    exchange_date: inDays(10)
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function set(key, value) {
    setForm({ ...form, [key]: value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError("Enter a group name")
    if (!(Number(form.budget) > 0)) return setError("Enter a gift budget")
    if (!form.draw_date || !form.exchange_date) return setError("Pick both dates")
    if (form.exchange_date <= form.draw_date) return setError("Exchange date must be after the draw date")
    if (new Date(fromDateInput(form.exchange_date)) <= new Date()) return setError("Exchange date must be in the future")

    setBusy(true)
    try {
      const group = await createGroup({
        name: form.name.trim(),
        description: form.description.trim() || null,
        budget: Number(form.budget),
        currency: form.currency,
        draw_date: fromDateInput(form.draw_date),
        exchange_date: fromDateInput(form.exchange_date)
      })
      navigate('/groups/' + group.id, { state: { created: true } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="page-with-art">
      <div className="content-deco">
        <Snowflake size={34} style={{ position: 'absolute', right: '28%', top: 20 }} />
        <Snowflake size={52} style={{ position: 'absolute', right: '6%', top: 0 }} />
        <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', right: '20%', top: 140 }} />
        <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', right: '4%', top: 220 }} />
      </div>

      <form onSubmit={submit}>
        <div className="page-title" style={{ marginBottom: 28 }}>
          <h1>{t("Create a New Group")}</h1>
          <p>{t("Plan your Secret Santa event in a few clicks")} <Sparkles size={16} /></p>
        </div>
        <ErrorBox error={error} />

        <div className="field">
          <label>{t("Group Name")}</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} maxLength={100} placeholder={t("e.g. AITU Secret Santa")} />
        </div>
        <div className="field">
          <label>{t("Description (optional)")}</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} maxLength={500} placeholder={t("Let's exchange gifts!")} />
        </div>
        <div className="two">
          <div className="field">
            <label>{t("Draw Date")}</label>
            <DateField value={form.draw_date} onChange={v => set('draw_date', v)} />
          </div>
          <div className="field">
            <label>{t("Exchange Date")}</label>
            <DateField value={form.exchange_date} min={form.draw_date} onChange={v => set('exchange_date', v)} />
          </div>
        </div>
        <div className="field">
          <label>{t("Gift Budget")}</label>
          <div className="budget-row">
            <input type="number" min="1" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder={t("e.g. 10000")} />
            <select value={form.currency} onChange={e => set('currency', e.target.value)}>
              <option>KZT</option>
              <option>USD</option>
              <option>EUR</option>
              <option>RUB</option>
            </select>
          </div>
        </div>
        <button className="btn btn-block" disabled={busy} style={{ marginTop: 6 }}>{busy ? t("Creating...") : t("Create Group")}</button>
      </form>

      <div className="side-art">
        <img className="fade-right" src="/img/gifts-stack.png" alt={t("Gift boxes")} />
      </div>
    </div>
  )
}
