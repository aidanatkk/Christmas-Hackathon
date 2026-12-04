import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { getGroup, getMembers, leaveGroup, updateGroup } from '../services/groupService'
import { addExclusion, getExclusions, removeExclusion, runDraw } from '../services/drawService'
import { getProgress } from '../services/giftService'
import { Avatar, Empty, ErrorBox, Loader, StatusBadge } from '../components/ui'
import { day, dayTime, fromInput, money, toInput } from '../lib/format'

export default function GroupPage() {
  const { id } = useParams()
  const location = useLocation()
  const [tab, setTab] = useState('overview')
  const group = useLoad(() => getGroup(id), [id])
  const members = useLoad(() => getMembers(id), [id])

  if (group.loading && !group.data) return <Loader />
  if (group.error) {
    return (
      <div>
        <ErrorBox error={group.error} onRetry={group.reload} />
        <Link to="/dashboard">Back to dashboard</Link>
      </div>
    )
  }

  const g = group.data
  const isOrg = g.my_role === 'organizer'
  const tabs = [['overview', 'Overview'], ['members', 'Participants (' + g.member_count + ')']]
  if (isOrg && g.status === 'pending') tabs.push(['exclusions', 'Exclusions'])
  if (isOrg) tabs.push(['settings', 'Settings'])

  function reloadAll() {
    group.reload()
    members.reload()
  }

  return (
    <div>
      {location.state && location.state.joined && <div className="ok-box">🎉 You joined {g.name}!</div>}
      <div className="page-head">
        <div>
          <Link to="/dashboard" className="small">← Dashboard</Link>
          <h1 style={{ marginTop: 6 }}>{g.name}</h1>
          <div className="row wrap">
            <StatusBadge status={g.status} />
            {isOrg && <span className="badge badge-organizer">You are the organizer</span>}
          </div>
        </div>
      </div>

      <div className="page-tabs">
        {tabs.map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' && <Overview g={g} members={members} onChange={reloadAll} />}
      {tab === 'members' && <Members members={members} />}
      {tab === 'exclusions' && <Exclusions g={g} members={members} />}
      {tab === 'settings' && <GroupSettings g={g} onSaved={data => group.setData(data)} />}
    </div>
  )
}

function Overview({ g, members, onChange }) {
  const navigate = useNavigate()
  const isOrg = g.my_role === 'organizer'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(''), 1500)
    } catch (e) {
      setCopied('')
    }
  }

  async function draw() {
    if (!confirm('Start the draw? After this nobody can join or leave the group.')) return
    setBusy(true)
    setError('')
    try {
      await runDraw(g.id)
      onChange()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    if (!confirm('Leave this group?')) return
    setError('')
    try {
      await leaveGroup(g.id)
      navigate('/dashboard')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="stack">
      <ErrorBox error={error} />

      <div className="grid grid-2">
        <div className="card">
          <h3>Details</h3>
          {g.description && <p className="muted">{g.description}</p>}
          <div className="stack small">
            <div className="row between"><span className="muted">Budget</span><b>{money(g.budget, g.currency)}</b></div>
            <div className="row between"><span className="muted">Draw date</span><b>{dayTime(g.draw_date)}</b></div>
            <div className="row between"><span className="muted">Exchange date</span><b>{dayTime(g.exchange_date)}</b></div>
            <div className="row between"><span className="muted">Participants</span><b>{g.member_count}</b></div>
          </div>
        </div>

        {g.status === 'pending' ? (
          <div className="card">
            <h3>Invite friends</h3>
            <p className="muted small">Share the code or the link. People can join until the draw.</p>
            <div className="invite">
              <div className="row between wrap">
                <span className="invite-code">{g.invite_code}</span>
                <button className="btn btn-small btn-ghost" onClick={() => copy(g.invite_code, 'code')}>
                  {copied === 'code' ? 'Copied!' : 'Copy code'}
                </button>
              </div>
              <button className="btn btn-small btn-green" style={{ marginTop: 12 }} onClick={() => copy(g.invite_link, 'link')}>
                {copied === 'link' ? 'Link copied!' : '🔗 Copy invite link'}
              </button>
            </div>
          </div>
        ) : (
          <ProgressCard groupId={g.id} />
        )}
      </div>

      <div className="grid grid-3">
        <Link className="card action-card" to={'/groups/' + g.id + '/wishlist'}>
          <span className="icon">📝</span>
          <div><b>My Wishlist</b><p className="muted small">What you want to get</p></div>
        </Link>
        {g.status !== 'pending' && (
          <>
            <Link className="card action-card" to={'/groups/' + g.id + '/match'}>
              <span className="icon">🎅</span>
              <div><b>View My Secret Santa</b><p className="muted small">Who you are gifting</p></div>
            </Link>
            <Link className="card action-card" to={'/groups/' + g.id + '/chat'}>
              <span className="icon">💬</span>
              <div><b>Anonymous chat</b><p className="muted small">Ask without revealing</p></div>
            </Link>
            <Link className="card action-card" to={'/groups/' + g.id + '/reveal'}>
              <span className="icon">✨</span>
              <div><b>Reveal</b><p className="muted small">Who was whose Santa</p></div>
            </Link>
          </>
        )}
      </div>

      {g.status === 'pending' && isOrg && (
        <div className="card row between wrap">
          <div>
            <h3>Ready to draw?</h3>
            <p className="muted small" style={{ margin: 0 }}>
              Need at least 3 participants. Now: {g.member_count}. Set exclusions first if some people should not gift each other.
            </p>
          </div>
          <button className="btn" onClick={draw} disabled={busy || g.member_count < 3}>
            {busy ? 'Drawing...' : '🎲 Start the draw'}
          </button>
        </div>
      )}

      {g.status === 'pending' && !isOrg && (
        <div className="card row between wrap">
          <p className="muted" style={{ margin: 0 }}>Waiting for the organizer to start the draw. Fill your wishlist meanwhile!</p>
          <button className="btn btn-small btn-ghost" onClick={leave}>Leave group</button>
        </div>
      )}

      {members.data && (
        <div className="card">
          <h3>Participants</h3>
          <div className="row wrap" style={{ gap: 8 }}>
            {members.data.map(m => <Avatar key={m.user_id} name={m.name} url={m.avatar_url} size={38} />)}
          </div>
        </div>
      )}
    </div>
  )
}

function ProgressCard({ groupId }) {
  const { data, error, loading } = useLoad(() => getProgress(groupId), [groupId])
  if (loading) return <div className="card"><Loader /></div>
  if (error) return <div className="card"><ErrorBox error={error} /></div>
  const pct = n => (data.total ? Math.round((n / data.total) * 100) : 0)
  return (
    <div className="card">
      <h3>Gift progress</h3>
      <div className="row between small"><span>Gifts bought</span><b>{data.purchased} / {data.total}</b></div>
      <div className="progress gold"><span style={{ width: pct(data.purchased) + '%' }} /></div>
      <div className="row between small"><span>Gifts received</span><b>{data.received} / {data.total}</b></div>
      <div className="progress"><span style={{ width: pct(data.received) + '%' }} /></div>
    </div>
  )
}

function Members({ members }) {
  const { user } = useAuth()
  if (members.loading && !members.data) return <Loader />
  if (members.error) return <ErrorBox error={members.error} onRetry={members.reload} />
  return (
    <div className="card">
      {members.data.map(m => (
        <div className="member" key={m.user_id}>
          <Avatar name={m.name} url={m.avatar_url} />
          <span className="name">{m.name}{m.user_id === user.id && <span className="muted"> (you)</span>}</span>
          {m.role === 'organizer' && <span className="badge badge-organizer">Organizer</span>}
          <span className="muted small">joined {day(m.joined_at)}</span>
        </div>
      ))}
    </div>
  )
}

function Exclusions({ g, members }) {
  const list = useLoad(() => getExclusions(g.id), [g.id])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [both, setBoth] = useState(true)
  const [error, setError] = useState('')

  if (!members.data || (list.loading && !list.data)) return <Loader />

  const nameOf = id => {
    const m = members.data.find(x => x.user_id === id)
    return m ? m.name : 'Left the group'
  }

  async function add(e) {
    e.preventDefault()
    setError('')
    if (!from || !to) return setError('Pick two people')
    if (from === to) return setError('Pick two different people')
    try {
      await addExclusion(g.id, from, to)
      if (both) await addExclusion(g.id, to, from).catch(() => null)
      setFrom('')
      setTo('')
      list.reload()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(exId) {
    try {
      await removeExclusion(g.id, exId)
      list.reload()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="grid grid-2">
      <form className="card" onSubmit={add}>
        <h3>Add a rule</h3>
        <p className="muted small">For example couples or people who live together.</p>
        <ErrorBox error={error} />
        <div className="field">
          <label>This person</label>
          <select value={from} onChange={e => setFrom(e.target.value)}>
            <option value="">Choose...</option>
            {members.data.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>should not gift to</label>
          <select value={to} onChange={e => setTo(e.target.value)}>
            <option value="">Choose...</option>
            {members.data.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>
        </div>
        <label className="row small" style={{ marginBottom: 14 }}>
          <input type="checkbox" checked={both} onChange={e => setBoth(e.target.checked)} style={{ width: 'auto' }} />
          Both ways
        </label>
        <button className="btn btn-block">Add exclusion</button>
      </form>

      <div className="card">
        <h3>Current rules</h3>
        <ErrorBox error={list.error} onRetry={list.reload} />
        {list.data && list.data.length === 0 && <Empty title="No exclusions" text="Anyone can get anyone." />}
        {list.data && list.data.map(x => (
          <div className="member" key={x.id}>
            <span className="name">{nameOf(x.user_id)} <span className="muted">✕ →</span> {nameOf(x.excluded_user_id)}</span>
            <button className="btn btn-small btn-ghost" onClick={() => remove(x.id)}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  )
}

function GroupSettings({ g, onSaved }) {
  const locked = g.status !== 'pending'
  const [form, setForm] = useState({
    name: g.name,
    description: g.description || '',
    budget: String(g.budget),
    currency: g.currency,
    draw_date: toInput(g.draw_date),
    exchange_date: toInput(g.exchange_date)
  })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  function set(key, value) {
    setForm({ ...form, [key]: value })
    setSaved(false)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    const body = {}
    if (form.name.trim() !== g.name) body.name = form.name.trim()
    if ((form.description.trim() || null) !== (g.description || null)) body.description = form.description.trim() || null
    if (fromInput(form.exchange_date) !== new Date(g.exchange_date).toISOString()) body.exchange_date = fromInput(form.exchange_date)
    if (!locked) {
      if (Number(form.budget) !== Number(g.budget)) body.budget = Number(form.budget)
      if (form.currency !== g.currency) body.currency = form.currency
      if (fromInput(form.draw_date) !== new Date(g.draw_date).toISOString()) body.draw_date = fromInput(form.draw_date)
    }
    if (Object.keys(body).length === 0) return setError('Nothing changed')
    setBusy(true)
    try {
      onSaved(await updateGroup(g.id, body))
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={save} style={{ maxWidth: 620 }}>
      <h3>Group settings</h3>
      {locked && <p className="muted small">The draw is done, so only name, description and exchange date can change.</p>}
      <ErrorBox error={error} />
      {saved && <div className="ok-box">Saved!</div>}
      <div className="field">
        <label>Name</label>
        <input value={form.name} onChange={e => set('name', e.target.value)} maxLength={100} />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea value={form.description} onChange={e => set('description', e.target.value)} maxLength={500} />
      </div>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="field">
          <label>Budget</label>
          <input type="number" min="1" value={form.budget} disabled={locked} onChange={e => set('budget', e.target.value)} />
        </div>
        <div className="field">
          <label>Currency</label>
          <select value={form.currency} disabled={locked} onChange={e => set('currency', e.target.value)}>
            <option>KZT</option>
            <option>USD</option>
            <option>EUR</option>
            <option>RUB</option>
          </select>
        </div>
        <div className="field">
          <label>Draw date</label>
          <input type="datetime-local" value={form.draw_date} disabled={locked} onChange={e => set('draw_date', e.target.value)} />
        </div>
        <div className="field">
          <label>Exchange date</label>
          <input type="datetime-local" value={form.exchange_date} onChange={e => set('exchange_date', e.target.value)} />
        </div>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
    </form>
  )
}
