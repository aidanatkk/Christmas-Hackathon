import { t, useLanguage } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { addItem, deleteItem, getWishlist, updateItem, updateWishlist } from '../services/wishlistService'
import { Postage } from '../components/Postage'
import { useAuth } from '../context/AuthContext'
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
  useLanguage()
  return (
    <div className="wish-row">
      <div className="wish-thumb"><img src={itemPicture(item.title)} alt="" /></div>
      <div className="info">
        <div className="title">{item.title}</div>
        <div className="desc">
          {item.description || (item.price ? '~' + Number(item.price).toLocaleString(document.documentElement.lang) : '')}
          {item.link && <a href={item.link} target="_blank" rel="noreferrer">{t("open link ↗")}</a>}
        </div>
      </div>
      <PriorityPill priority={item.priority} />
      {actions}
    </div>
  )
}

export default function Wishlist() {
  useLanguage()
  const { user } = useAuth()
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
    if (!form.title.trim()) return setErr("Write what you want")
    if (form.link && !/^https?:\/\//.test(form.link)) return setErr("Link must start with http:// or https://")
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
    if (!confirm(t("Delete this wish?"))) return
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
      setMsg("Saved!")
      setTimeout(() => setMsg(''), 1500)
    } catch (e) {
      setErr(e.message)
    }
  }

  return (
    <div className="letter-page">
      <div>
        <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />{t("Back to Group")}</Link>
        <article className="airmail">
          <header className="letter-head">
            <div><p className="letter-address">{t("To my Secret Santa")}</p><h1>{t("Christmas Wishlist")}</h1></div>
            <Postage />
          </header>
          <div className="letter-body">
            <div className="letter-tools">
              <h2>{t("Dear Santa,")}</h2>
              <button className="btn btn-outline btn-small" onClick={() => { setEditMode(!editMode); closeForm() }}>{editMode ? t("Done") : t("Edit wishlist")}</button>
            </div>
        <ErrorBox error={err} />

        <div className="letter-wishes">
          {data.items.length === 0 && !formOpen && <Empty title={t("Nothing here yet")} text={t("Add a few ideas so your Santa does not have to guess.")} />}
          {data.items.map(item => (
            <WishRow
              key={item.id}
              item={item}
              actions={editMode && (
                <span className="row" style={{ gap: 2 }}>
                  <button className="icon-btn" onClick={() => edit(item)} aria-label={t("Edit")}><PencilIcon size={18} /></button>
                  <button className="icon-btn" onClick={() => remove(item.id)} aria-label={t("Delete")}><TrashIcon size={18} /></button>
                </span>
              )}
            />
          ))}

          {formOpen ? (
            <form className="wish-form" onSubmit={save}>
              <h3 style={{ marginBottom: 14 }}>{editing ? t("Edit wish") : t("New wish")}</h3>
              <div className="field">
                <input value={form.title} onChange={e => set('title', e.target.value)} maxLength={200} placeholder={t("What would you love? e.g. Wireless headphones")} autoFocus />
              </div>
              <div className="field">
                <input value={form.description} onChange={e => set('description', e.target.value)} maxLength={300} placeholder={t("Details: color, size... e.g. White, preferably")} />
              </div>
              <div className="field">
                <input value={form.link} onChange={e => set('link', e.target.value)} placeholder={t("Link (optional) https://...")} />
              </div>
              <div className="two">
                <input type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} placeholder={t("Price (optional)")} />
                <select value={form.priority} onChange={e => set('priority', e.target.value)}>
                  <option value="high">{t("High priority")}</option>
                  <option value="medium">{t("Medium")}</option>
                  <option value="low">{t("Low")}</option>
                </select>
              </div>
              <div className="row" style={{ marginTop: 16 }}>
                <button className="btn btn-small">{editing ? t("Save") : t("Add wish")}</button>
                <button type="button" className="btn btn-soft btn-small" onClick={closeForm}>{t("Cancel")}</button>
              </div>
            </form>
          ) : (
            <button className="add-wish" onClick={openNew}><PlusIcon size={18} />{t("Add a wish")}</button>
          )}
        </div>

        <div className="letter-notes">
          <h3>{t("Notes for your Santa")}</h3>
          <p className="muted small" style={{ margin: '6px 0 12px' }}>{t("Sizes, allergies, things you do not want.")}</p>
          <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder={t("Size S, no sweets please...")} />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-small" onClick={saveNote}>{t("Save notes")}</button>
            {msg && <span className="small muted">{t(msg)}</span>}
          </div>
        </div>
            <p className="letter-signature">{t("From,")} <em>{user?.name}</em></p>
          </div>
        </article>
      </div>
    </div>
  )
}
