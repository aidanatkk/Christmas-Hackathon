import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { addItem, deleteItem, getWishlist, updateItem, updateWishlist } from '../services/wishlistService'
import { Empty, ErrorBox, Loader } from '../components/ui'
import { money } from '../lib/format'

const emptyItem = { title: '', link: '', price: '', priority: 'medium' }

export default function Wishlist() {
  const { id } = useParams()
  const { data, error, loading, reload } = useLoad(() => getWishlist(id), [id])
  const [form, setForm] = useState(emptyItem)
  const [editing, setEditing] = useState(null)
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (data) setNote(data.note || '')
  }, [data])

  if (loading && !data) return <Loader />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  function set(key, value) {
    setForm({ ...form, [key]: value })
  }

  async function save(e) {
    e.preventDefault()
    setErr('')
    if (!form.title.trim()) return setErr('Write what you want')
    if (form.link && !/^https?:\/\//.test(form.link)) return setErr('Link must start with http:// or https://')
    const body = {
      title: form.title.trim(),
      link: form.link.trim(),
      price: form.price === '' ? null : Number(form.price),
      priority: form.priority
    }
    try {
      if (editing) await updateItem(id, editing, body)
      else await addItem(id, body)
      setForm(emptyItem)
      setEditing(null)
      reload()
    } catch (e) {
      setErr(e.message)
    }
  }

  function edit(item) {
    setEditing(item.id)
    setForm({ title: item.title, link: item.link || '', price: item.price == null ? '' : String(item.price), priority: item.priority || 'medium' })
  }

  async function remove(itemId) {
    if (!confirm('Delete this wish?')) return
    try {
      await deleteItem(id, itemId)
      reload()
    } catch (e) {
      setErr(e.message)
    }
  }

  async function saveNote() {
    setErr('')
    try {
      await updateWishlist(id, { note })
      setMsg('Saved!')
      setTimeout(() => setMsg(''), 1500)
    } catch (e) {
      setErr(e.message)
    }
  }

  return (
    <div>
      <Link to={'/groups/' + id} className="small">← Back to group</Link>
      <h1 style={{ marginTop: 6 }}>My Wishlist</h1>
      <p className="muted">Your Secret Santa will see this list. Only they know it is for you.</p>
      <ErrorBox error={err} />

      <div className="grid grid-2" style={{ marginTop: 20, alignItems: 'start' }}>
        <div className="card">
          <h3>My wishes</h3>
          {data.items.length === 0 && <Empty title="Nothing yet" text="Add a few ideas so your Santa does not have to guess." />}
          {data.items.map(item => (
            <div className="wish-item" key={item.id}>
              <span style={{ fontSize: 24 }}>🎁</span>
              <div className="info">
                <div className="title">{item.title}</div>
                <div className="row small muted wrap" style={{ gap: 8 }}>
                  {item.priority && <span className={'badge badge-' + item.priority}>{item.priority}</span>}
                  {item.price != null && <span>~{money(item.price, 'KZT')}</span>}
                  {item.link && <a href={item.link} target="_blank" rel="noreferrer">link</a>}
                </div>
              </div>
              <button className="btn btn-small btn-ghost" onClick={() => edit(item)}>Edit</button>
              <button className="btn btn-small btn-ghost" onClick={() => remove(item.id)}>✕</button>
            </div>
          ))}
        </div>

        <div className="stack">
          <form className="card" onSubmit={save}>
            <h3>{editing ? 'Edit wish' : 'Add a wish'}</h3>
            <div className="field">
              <label>What do you want?</label>
              <input value={form.title} onChange={e => set('title', e.target.value)} maxLength={200} placeholder="Warm scarf" />
            </div>
            <div className="field">
              <label>Link (optional)</label>
              <input value={form.link} onChange={e => set('link', e.target.value)} placeholder="https://..." />
            </div>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label>Price (optional)</label>
                <input type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} />
              </div>
              <div className="field">
                <label>Priority</label>
                <select value={form.priority} onChange={e => set('priority', e.target.value)}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="row">
              <button className="btn">{editing ? 'Save' : 'Add wish'}</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(emptyItem) }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            <h3>Notes for Santa</h3>
            <p className="muted small">Sizes, allergies, things you do not want.</p>
            <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="No sweets, size M..." />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn btn-small btn-green" onClick={saveNote}>Save notes</button>
              {msg && <span className="small muted">{msg}</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
