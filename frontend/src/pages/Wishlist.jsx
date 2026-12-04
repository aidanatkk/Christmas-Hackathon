import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { addItem, deleteItem, getWishlist, updateItem, updateWishlist } from '../services/wishlistService'
import { Snowflake, Sparkle } from '../components/Art'
import { ArrowLeft, PencilIcon, PlusIcon, TrashIcon } from '../components/Icons'
import { Empty, ErrorBox, Loader, PriorityPill } from '../components/ui'

const emptyItem = { title: '', description: '', link: '', price: '', priority: 'medium' }

const pictures = [
  [/headphone|earbud|airpod|наушник/i, '/img/item-headphones.png'],
  [/notebook|book|journal|planner|блокнот|книг/i, '/img/item-notebook.png'],
  [/matcha|tea|cup|mug|coffee|чай|кофе|кружк/i, '/img/item-matcha.png']
]

export function itemPicture(title) {
  const hit = pictures.find(([re]) => re.test(title))
  return hit ? hit[1] : '/img/thumb-gift.png'
}

export function WishRow({ item, actions }) {
  return (
    <div className="wish-row">
      <div className="wish-thumb"><img src={itemPicture(item.title)} alt="" /></div>
      <div className="info">
        <div className="title">{item.title}</div>
        <div className="desc">
          {item.description || (item.price ? '~' + Number(item.price).toLocaleString('ru-RU') : '')}
          {item.link && <a href={item.link} target="_blank" rel="noreferrer">open link ↗</a>}
        </div>
      </div>
      <PriorityPill priority={item.priority} />
      {actions}
    </div>
  )
}

export default function Wishlist() {
  const { id } = useParams()
  const { data, error, loading, reload } = useLoad(() => getWishlist(id), [id])
  const [editMode, setEditMode] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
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

  function openNew() {
    setEditing(null)
    setForm(emptyItem)
    setFormOpen(true)
  }

  function closeForm() {
    setEditing(null)
    setForm(emptyItem)
    setFormOpen(false)
  }

  async function save(e) {
    e.preventDefault()
    setErr('')
    if (!form.title.trim()) return setErr('Write what you want')
    if (form.link && !/^https?:\/\//.test(form.link)) return setErr('Link must start with http:// or https://')
    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      link: form.link.trim(),
      price: form.price === '' ? null : Number(form.price),
      priority: form.priority
    }
    try {
      if (editing) await updateItem(id, editing, body)
      else await addItem(id, body)
      closeForm()
      reload()
    } catch (e) {
      setErr(e.message)
    }
  }

  function edit(item) {
    setEditing(item.id)
    setForm({
      title: item.title,
      description: item.description || '',
      link: item.link || '',
      price: item.price == null ? '' : String(item.price),
      priority: item.priority || 'medium'
    })
    setFormOpen(true)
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
    <div className="page-with-art" style={{ gridTemplateColumns: 'minmax(0, 620px) 1fr' }}>
      <div className="content-deco">
        <Snowflake size={52} style={{ position: 'absolute', left: '46%', top: 10 }} />
        <Snowflake size={50} style={{ position: 'absolute', right: '4%', top: 160 }} />
        <Sparkle size={14} color="#e7d6c6" style={{ position: 'absolute', right: '22%', top: 120 }} />
      </div>

      <div>
        <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />Back to Group</Link>
        <div className="row between" style={{ alignItems: 'flex-start', marginBottom: 26 }}>
          <div className="page-title">
            <h1>My Wishlist</h1>
            <p>Share what you'd love to get!</p>
          </div>
          <button className="btn btn-outline" onClick={() => { setEditMode(!editMode); closeForm() }}>
            {editMode ? 'Done' : 'Edit Wishlist'}
          </button>
        </div>

        <ErrorBox error={err} />

        <div className="card" style={{ padding: '10px 22px 22px' }}>
          {data.items.length === 0 && !formOpen && <Empty title="Nothing here yet" text="Add a few ideas so your Santa does not have to guess." />}
          {data.items.map(item => (
            <WishRow
              key={item.id}
              item={item}
              actions={editMode && (
                <span className="row" style={{ gap: 2 }}>
                  <button className="icon-btn" onClick={() => edit(item)} aria-label="Edit"><PencilIcon size={18} /></button>
                  <button className="icon-btn" onClick={() => remove(item.id)} aria-label="Delete"><TrashIcon size={18} /></button>
                </span>
              )}
            />
          ))}

          {formOpen ? (
            <form className="wish-form" onSubmit={save}>
              <h3 style={{ marginBottom: 14 }}>{editing ? 'Edit wish' : 'New wish'}</h3>
              <div className="field">
                <input value={form.title} onChange={e => set('title', e.target.value)} maxLength={200} placeholder="What would you love? e.g. Wireless headphones" autoFocus />
              </div>
              <div className="field">
                <input value={form.description} onChange={e => set('description', e.target.value)} maxLength={300} placeholder="Details: color, size... e.g. White, preferably" />
              </div>
              <div className="field">
                <input value={form.link} onChange={e => set('link', e.target.value)} placeholder="Link (optional) https://..." />
              </div>
              <div className="two">
                <input type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} placeholder="Price (optional)" />
                <select value={form.priority} onChange={e => set('priority', e.target.value)}>
                  <option value="high">High priority</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="row" style={{ marginTop: 16 }}>
                <button className="btn btn-small">{editing ? 'Save' : 'Add wish'}</button>
                <button type="button" className="btn btn-soft btn-small" onClick={closeForm}>Cancel</button>
              </div>
            </form>
          ) : (
            <button className="add-wish" onClick={openNew}><PlusIcon size={18} />Add a wish</button>
          )}
        </div>

        <div className="card" style={{ marginTop: 18 }}>
          <h3>Notes for your Santa</h3>
          <p className="muted small" style={{ margin: '6px 0 12px' }}>Sizes, allergies, things you do not want.</p>
          <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="Size S, no sweets please..." />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-small" onClick={saveNote}>Save notes</button>
            {msg && <span className="small muted">{msg}</span>}
          </div>
        </div>
      </div>

      <div className="side-art" style={{ justifyContent: 'center' }}>
        <img src="/img/gifts-wish.png" alt="Gift boxes" />
      </div>
    </div>
  )
}
