import { t, useLanguage } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getChats, getMessages, sendMessage } from '../services/chatService'
import { Sparkle } from '../components/Art'
import { ArrowLeft, GiftIcon, SendIcon } from '../components/Icons'
import { Avatar, Empty, ErrorBox, Loader } from '../components/ui'
import { time } from '../lib/format'

export default function Chat() {
  useLanguage()
  const { id } = useParams()
  const chats = useLoad(() => getChats(id), [id])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const bottom = useRef(null)
  const [sending, setSending] = useState(false)
  const activeRef = useRef(null)
  activeRef.current = active?.id
  const [counts, setCounts] = useState({})

  useEffect(() => {
    if (chats.data && chats.data.length && !active) {
      setActive(chats.data.find(c => c.type === 'santa') || chats.data[0])
    }
  }, [chats.data])

  useEffect(() => {
    if (!active) return
    let stop = false
    async function load() {
      try {
        const list = await getMessages(id, active.id)
        if (!stop) { setMessages(list); setError('') }
      } catch (e) {
        if (!stop) setError(e.message)
      }
    }
    setMessages([])
    setError('')
    load()
    const timer = setInterval(load, 3000)
    return () => {
      stop = true
      clearInterval(timer)
    }
  }, [active, id])

  useEffect(() => {
    let stop = false
    async function refresh() {
      try {
        const list = await getChats(id)
        if (!stop) setCounts(Object.fromEntries(list.map(c => [c.id, c.unread_count || 0])))
      } catch { /* retry on next poll */ }
    }
    refresh()
    const timer = setInterval(refresh, 3000)
    return () => { stop = true; clearInterval(timer) }
  }, [id])

  useEffect(() => {
    if (bottom.current) bottom.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function send(e) {
    e.preventDefault()
    const content = text.trim()
    if (!content || !active || sending) return
    const chatId = active.id
    setSending(true)
    setText('')
    setError('')
    try {
      const msg = await sendMessage(id, active.id, content)
      if (activeRef.current === chatId) setMessages(list => list.some(m => m.id === msg.id) ? list : [...list, msg])
    } catch (err) {
      if (activeRef.current === chatId) { setError(err.message); setText(content) }
    } finally { setSending(false) }
  }

  if (chats.loading) return <Loader />
  if (chats.error) return <ErrorBox error={chats.error} onRetry={chats.reload} />

  const isSanta = active && active.type === 'santa'

  return (
    <div className="chat-page">
      <img className="pine" src="/img/pine-chat.png" alt="" />
      <Sparkle size={22} color="var(--cookie)" style={{ position: 'absolute', right: 140, top: 90 }} />

      <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />{t("Back")}</Link>
      <div className="page-title">
        <h1>{isSanta || !active ? t("Chat with your Secret Santa") : t("Chat with") + " " + active.title}</h1>
        <p>{isSanta || !active ? t("Stay anonymous and ask anything!") : t("They see you only as \"Secret Santa\"")}</p>
      </div>

      {chats.data.length > 1 && (
        <div>
          <div className="switch">
            {chats.data.map(c => (
              <button key={c.id} className={active && active.id === c.id ? 'active' : ''} onClick={() => setActive(c)}>
                {c.type === 'santa' ? t("🎅 My Secret Santa") : '🎁 ' + c.title}{active?.id !== c.id && counts[c.id] > 0 ? ` (${counts[c.id]})` : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {chats.data.length === 0 ? (
        <div className="card" style={{ marginTop: 20 }}><Empty title={t("No chats yet")} text={t("Chats open after the draw.")} /></div>
      ) : (
        <>
          <div className="messages">
            {messages.length === 0 && <p className="muted" style={{ textAlign: 'center', marginTop: 30 }}>{t("No messages yet. Say hi! 👋")}</p>}
            {messages.map(m => (
              <div key={m.id} className={'msg' + (m.is_mine ? ' mine' : '')}>
                {!m.is_mine && (
                  isSanta ? <span className="santa-ava"><GiftIcon size={20} /></span> : <Avatar name={active.title} url={active.avatar_url} size={40} />
                )}
                <div className="bubble">
                  {m.content}
                  <span className="time">
                    {time(m.created_at)}

                  </span>
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <ErrorBox error={error} />
          <form className="chat-input" onSubmit={send}>
            <input value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder={t("Type a message...")} />
            <button disabled={sending || !active || !text.trim()} className="send-btn" aria-label={t("Send")}><SendIcon size={20} /></button>
          </form>
        </>
      )}
    </div>
  )
}
