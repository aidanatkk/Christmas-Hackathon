import { t, useLanguage } from '../lib/i18n'
import { Postage } from '../components/Postage'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { getGroup, getMembers, leaveGroup, updateGroup } from '../services/groupService'
import { addExclusion, getExclusions, removeExclusion, runDraw } from '../services/drawService'
import { getProgress } from '../services/giftService'
import { getWishlist } from '../services/wishlistService'
import { Snowflake, Sparkle } from '../components/Art'
import { ArrowLeft, ArrowRight, CheckIcon, CopyIcon, LinkIcon } from '../components/Icons'
import { Avatar, DateField, Empty, ErrorBox, Loader, PriorityPill, StatusPill } from '../components/ui'
import { dayTime, fromDateInput, money, people, toDateInput } from '../lib/format'

export default function GroupPage() {
  useLanguage()
  const { id } = useParams()
  const location = useLocation()
  const [tab, setTab] = useState('participants')
  const group = useLoad(() => getGroup(id), [id])
  const members = useLoad(() => getMembers(id), [id])
  const isOrganizer = group.data?.my_role === 'organizer'
  const progress = useLoad(() => isOrganizer ? getProgress(id) : Promise.resolve(null), [id, isOrganizer])

  if (group.loading && !group.data) return <Loader />
  if (group.error) {
    return (
      <div>
        <Link to="/dashboard" className="back"><ArrowLeft size={18} />{t("Back to Dashboard")}</Link>
        <ErrorBox error={group.error} onRetry={group.reload} />
      </div>
    )
  }

  const g = group.data

  function reloadAll() {
    group.reload()
    members.reload()
    progress.reload()
  }

  const state = location.state || {}

  return (
    <div>
      <div className="content-deco">
        <Snowflake size={40} style={{ position: 'absolute', right: '4%', top: 210 }} />
        <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', right: '22%', top: 230 }} />
      </div>

      <Link to="/dashboard" className="back"><ArrowLeft size={18} />{t("Back to Dashboard")}</Link>
      {state.joined && <div className="ok-box"><CheckIcon size={18} />{t("You joined")} {g.name}!</div>}
      {state.created && <div className="ok-box"><CheckIcon size={18} />{t("Group created! Share the invite code with your friends.")}</div>}

      <div className="group-head">
        <div>
          <h1>{g.name}</h1>
          <p className="meta">{people(g.member_count)} {t("• Budget:")} {money(g.budget, g.currency)}</p>
        </div>
        <StatusPill status={g.status} big />
      </div>

      <div className="group-grid">
        <div>
          {g.my_role === 'organizer' && <ProgressCard g={g} progress={progress} />}

          <div className="tabs">
            {[['participants', t("Participants")], ['wishlist', t("Wishlist")], ['chat', t("Chat")], ['settings', t("Settings")]].map(([key, label]) => (
              <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          <div className="tab-body">
            {tab === 'participants' && <Participants g={g} members={members} />}
            {tab === 'wishlist' && <WishlistTab g={g} />}
            {tab === 'chat' && <ChatTab g={g} />}
            {tab === 'settings' && <SettingsTab g={g} members={members} onChange={reloadAll} onSaved={data => group.setData(data)} />}
          </div>
        </div>

        <SideAction g={g} onChange={reloadAll} />
      </div>
    </div>
  )
}

function ProgressCard({ g, progress }) {
  useLanguage()
  const p = progress.data
  if (progress.error) return <ErrorBox error={progress.error} onRetry={progress.reload} />
  if (!p) return null
  const members = p.members || g.member_count
  const filled = p.wishlists_filled == null ? null : p.wishlists_filled
  const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)

  return (
    <div className="card progress-card">
      {filled != null && (
        <>
          <div className="row">
            {filled === members ? (
              <>
                <span className="check-dot"><CheckIcon size={15} width={3} /></span>
                <span>{t("All wishlists are filled!")}</span>
              </>
            ) : (
              <span>{filled} {t("of")} {members} {t("wishlists are filled")}</span>
            )}
          </div>
          <div className="progress-row">
            <div className="bar"><span style={{ width: pct(filled, members) + '%' }} /></div>
            <span className="muted">{filled} / {members}</span>
          </div>
        </>
      )}
      {g.status !== 'pending' && p.total > 0 && (
        <>
          <div className="row" style={{ marginTop: filled != null ? 16 : 0 }}>
            <span>{t("🎁 Gifts bought")}</span>
          </div>
          <div className="progress-row">
            <div className="bar gold"><span style={{ width: pct(p.purchased, p.total) + '%' }} /></div>
            <span className="muted">{p.purchased} / {p.total}</span>
          </div>
          <div className="row" style={{ marginTop: 16 }}><span>{t("Gifts received")}</span></div>
          <div className="progress-row">
            <div className="bar"><span style={{ width: pct(p.received, p.total) + '%' }} /></div>
            <span className="muted">{p.received} / {p.total}</span>
          </div>
          <button className="btn btn-soft btn-small" onClick={progress.reload}>{t("Refresh progress")}</button>
        </>
      )}
    </div>
  )
}

function SideAction({ g, onChange }) {
  useLanguage()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isOrg = g.my_role === 'organizer'

  async function draw() {
    if (!confirm(t("Start the draw? After this nobody can join or leave the group."))) return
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

  return (
    <div className="group-side">
      <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', top: '6%', left: '30%' }} />
      <img src="/img/gift-sparkle.png" alt={t("Gift")} />
      <ErrorBox error={error} />
      {g.status === 'pending' && isOrg && (
        <>
          <button className="btn" onClick={draw} disabled={busy || g.member_count < 3}>
            {busy ? t("Drawing...") : t("Start the Draw")} <ArrowRight size={18} />
          </button>
          {g.member_count < 3 && <p className="muted small">{t("Invite at least 3 participants to start.")}</p>}
        </>
      )}
      {g.status === 'pending' && !isOrg && (
        <p className="muted" style={{ textAlign: 'center' }}>{t("Waiting for the organizer to start the draw.")}<br />{t("Draw date:")} {dayTime(g.draw_date)}</p>
      )}
      {g.status !== 'pending' && (
        <button className="btn" onClick={() => navigate('/groups/' + g.id + '/match')}> {t("View My Secret Santa")} <ArrowRight size={18} />
        </button>
      )}
    </div>
  )
}

function Participants({ g, members }) {
  useLanguage()
  const { user } = useAuth()
  const [all, setAll] = useState(false)
  const [copied, setCopied] = useState('')

  if (members.loading && !members.data) return <Loader />
  if (members.error) return <ErrorBox error={members.error} onRetry={members.reload} />

  const list = members.data
  const limit = 9
  const shown = all || list.length <= limit + 1 ? list : list.slice(0, limit)

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(''), 1500)
    } catch (e) {
      setCopied('')
    }
  }

  return (
    <div>
      <div className="avatars">
        {shown.map(m => (
          <div className="avatar-cell" key={m.user_id}>
            {m.role === 'organizer' && <span className="crown" title={t("Organizer")}>👑</span>}
            <Avatar name={m.name} url={m.avatar_url} size={66} title={m.name + (m.role === 'organizer' ? ' (' + t("Organizer") + ')'  : '')} />
            <small>{m.user_id === user.id ? t("You") : m.name}</small>
          </div>
        ))}
        {shown.length < list.length && (
          <div className="avatar-cell">
            <button className="more" onClick={() => setAll(true)}>+{list.length - shown.length}</button>
          </div>
        )}
      </div>

      {g.status === 'pending' && (
        <div className="invite">
          <div style={{ flex: 1 }}>
            <div className="small muted">{t("Invite code")}</div>
            <div className="invite-code">{g.invite_code}</div>
          </div>
          <button className="btn btn-soft btn-small" onClick={() => copy(g.invite_code, 'code')}>
            <CopyIcon size={16} />{copied === 'code' ? t("Copied!") : t("Copy code")}
          </button>
          <button className="btn btn-small" onClick={() => copy(g.invite_link, 'link')}>
            <LinkIcon size={16} />{copied === 'link' ? t("Copied!") : t("Copy link")}
          </button>
        </div>
      )}
    </div>
  )
}

function WishlistTab({ g }) {
  useLanguage()
  const { data, error, loading, reload } = useLoad(() => getWishlist(g.id), [g.id])
  if (loading) return <Loader />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <div className="recipient-letter mini-letter">
      <Postage />
      {data.items.length === 0 ? (
        <Empty title={t("Your wishlist is empty")} text={t("Add a few ideas so your Santa does not have to guess.")} />
      ) : (
        data.items.slice(0, 3).map(item => (
          <div className="member-row" key={item.id}>
            <span className="name">{item.title}</span>
            <PriorityPill priority={item.priority} />
          </div>
        ))
      )}
      <Link className="btn" to={'/groups/' + g.id + '/wishlist'} style={{ marginTop: 16 }}> {t("Open My Wishlist")} <ArrowRight size={18} />
      </Link>
    </div>
  )
}

function ChatTab({ g }) {
  useLanguage()
  if (g.status === 'pending') {
    return <Empty title={t("Chat opens after the draw")} text={t("Then you can talk to your Secret Santa and your recipient anonymously.")} />
  }
  return (
    <div className="row between wrap">
      <div>
        <h3>{t("Anonymous chat")}</h3>
        <p className="muted" style={{ marginTop: 6 }}>{t("Ask your person anything. They will see you only as \"Secret Santa\".")}</p>
      </div>
      <Link className="btn" to={'/groups/' + g.id + '/chat'}>{t("Open Chat")} <ArrowRight size={18} /></Link>
    </div>
  )
}

function SettingsTab({ g, members, onChange, onSaved }) {
  useLanguage()
  const navigate = useNavigate()
  const isOrg = g.my_role === 'organizer'
  const [error, setError] = useState('')

  async function leave() {
    if (!confirm(t("Leave this group?"))) return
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
      <div className="small muted"> {t("Draw date:")} <b>{dayTime(g.draw_date)}</b> {t("· Exchange date:")} <b>{dayTime(g.exchange_date)}</b>
        {g.description && <><br />{g.description}</>}
      </div>
      {isOrg && <EditGroup g={g} onSaved={onSaved} />}
      {isOrg && g.status === 'pending' && <Exclusions g={g} members={members} onChange={onChange} />}
      {!isOrg && (
        <div>
          <ErrorBox error={error} />
          {g.status === 'pending' ? (
            <button className="btn btn-outline" onClick={leave}>{t("Leave group")}</button>
          ) : (
            <p className="muted small">{t("Only the organizer can change the group settings.")}</p>
          )}
        </div>
      )}
    </div>
  )
}

function EditGroup({ g, onSaved }) {
  useLanguage()
  const locked = g.status !== 'pending'
  const [form, setForm] = useState({
    name: g.name,
    description: g.description || '',
    budget: String(g.budget),
    currency: g.currency,
    draw_date: toDateInput(g.draw_date),
    exchange_date: toDateInput(g.exchange_date)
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
    if (form.exchange_date !== toDateInput(g.exchange_date)) body.exchange_date = fromDateInput(form.exchange_date)
    if (!locked) {
      if (Number(form.budget) !== Number(g.budget)) body.budget = Number(form.budget)
      if (form.currency !== g.currency) body.currency = form.currency
      if (form.draw_date !== toDateInput(g.draw_date)) body.draw_date = fromDateInput(form.draw_date)
    }
    if (Object.keys(body).length === 0) return setError("Nothing changed")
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
    <form onSubmit={save}>
      <h3 style={{ marginBottom: 12 }}>{t("Group settings")}</h3>
      {locked && <p className="muted small" style={{ marginBottom: 12 }}>{t("The draw is done, so only name, description and exchange date can change.")}</p>}
      <ErrorBox error={error} />
      {saved && <div className="ok-box"><CheckIcon size={18} />{t("Saved!")}</div>}
      <div className="field">
        <label>{t("Group Name")}</label>
        <input value={form.name} onChange={e => set('name', e.target.value)} maxLength={100} />
      </div>
      <div className="field">
        <label>{t("Description")}</label>
        <textarea value={form.description} onChange={e => set('description', e.target.value)} maxLength={500} />
      </div>
      <div className="two">
        <div className="field">
          <label>{t("Draw Date")}</label>
          <DateField value={form.draw_date} disabled={locked} onChange={v => set('draw_date', v)} />
        </div>
        <div className="field">
          <label>{t("Exchange Date")}</label>
          <DateField value={form.exchange_date} onChange={v => set('exchange_date', v)} />
        </div>
      </div>
      <div className="field">
        <label>{t("Gift Budget")}</label>
        <div className="budget-row">
          <input type="number" min="1" value={form.budget} disabled={locked} onChange={e => set('budget', e.target.value)} />
          <select value={form.currency} disabled={locked} onChange={e => set('currency', e.target.value)}>
            <option>KZT</option>
            <option>USD</option>
            <option>EUR</option>
            <option>RUB</option>
          </select>
        </div>
      </div>
      <button className="btn" disabled={busy}>{busy ? t("Saving...") : t("Save changes")}</button>
    </form>
  )
}

function Exclusions({ g, members }) {
  useLanguage()
  const list = useLoad(() => getExclusions(g.id), [g.id])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [both, setBoth] = useState(true)
  const [error, setError] = useState('')

  if (!members.data || (list.loading && !list.data)) return <Loader />

  const nameOf = id => {
    const m = members.data.find(x => x.user_id === id)
    return m ? m.name : t("Left the group")
  }

  async function add(e) {
    e.preventDefault()
    setError('')
    if (!from || !to) return setError("Pick two people")
    if (from === to) return setError("Pick two different people")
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
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
      <h3>{t("Exclusions")}</h3>
      <p className="muted small" style={{ margin: '6px 0 14px' }}>{t("People who should not gift each other, for example couples.")}</p>
      <ErrorBox error={error} />
      <form onSubmit={add}>
        <div className="two">
          <select value={from} onChange={e => setFrom(e.target.value)} aria-label={t("This person")}>
            <option value="">{t("This person...")}</option>
            {members.data.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>
          <select value={to} onChange={e => setTo(e.target.value)} aria-label={t("Should not gift to")}>
            <option value="">{t("should not gift to...")}</option>
            {members.data.map(m => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>
        </div>
        <div className="row between" style={{ marginTop: 12 }}>
          <label className="row small">
            <input type="checkbox" checked={both} onChange={e => setBoth(e.target.checked)} style={{ width: 'auto' }} /> {t("Both ways")} </label>
          <button className="btn btn-small">{t("Add exclusion")}</button>
        </div>
      </form>
      <div style={{ marginTop: 10 }}>
        <ErrorBox error={list.error} onRetry={list.reload} />
        {list.data && list.data.map(x => (
          <div className="member-row" key={x.id}>
            <span className="name">{nameOf(x.user_id)} <span className="muted">✕</span> {nameOf(x.excluded_user_id)}</span>
            <button className="btn btn-soft btn-small" onClick={() => remove(x.id)}>{t("Remove")}</button>
          </div>
        ))}
      </div>
    </div>
  )
}
