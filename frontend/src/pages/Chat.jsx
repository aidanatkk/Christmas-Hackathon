import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getChats, getMessages, sendMessage } from '../services/chatService'
import { Avatar, Empty, ErrorBox, Loader } from '../components/ui'
import { time } from '../lib/format'

export default function Chat() {
  const { id } = useParams()
  const chats = useLoad(() => getChats(id), [id])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const bottom = useRef(null)

  useEffect(() => {
    if (chats.data && chats.data.length && !active) setActive(chats.data[0])
  }, [chats.data])

  useEffect(() => {
    if (!active) return
    let stop = false
    async function load() {
      try {
        const list = await getMessages(id, active.id)
        if (!stop) setMessages(list)
      } catch (e) {
        if (!stop) setError(e.message)
      }
    }
    setMessages([])
    load()
    const timer = setInterval(load, 4000)
    return () => {
      stop = true
      clearInterval(timer)
    }
  }, [active, id])

  useEffect(() => {
    if (bottom.current) bottom.current.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function send(e) {
    e.preventDefault()
    const content = text.trim()
    if (!content) return
    setText('')
    setError('')
    try {
      const msg = await sendMessage(id, active.id, content)
      setMessages(list => [...list, msg])
    } catch (err) {
      setError(err.message)
      setText(content)
    }
  }

  if (chats.loading) return <Loader />
  if (chats.error) return <ErrorBox error={chats.error} onRetry={chats.reload} />

  return (
    <div>
      <Link to={'/groups/' + id} className="small">← Back to group</Link>
      <h1 style={{ marginTop: 6 }}>Anonymous chat</h1>
      {chats.data.length === 0 ? (
        <div className="card"><Empty title="No chats yet" text="Chats open after the draw." /></div>
      ) : (
        <div className="chat">
          <div className="card chat-list">
            {chats.data.map(c => (
              <button key={c.id} className={'chat-item' + (active && active.id === c.id ? ' active' : '')} onClick={() => setActive(c)}>
                {c.type === 'santa' ? <span style={{ fontSize: 30 }}>🎅</span> : <Avatar name={c.title} size={36} />}
                <div>
                  <b>{c.title}</b>
                  <div className="small muted">{c.subtitle}</div>
                </div>
              </button>
            ))}
          </div>

          {active && (
            <div className="card chat-box">
              <div className="chat-head">
                <b>{active.title}</b>
                <div className="small muted">
                  {active.type === 'santa' ? 'You do not know who it is. They know you.' : 'They see you as "Secret Santa"'}
                </div>
              </div>
              <div className="messages">
                {messages.length === 0 && <p className="muted small" style={{ textAlign: 'center' }}>No messages yet. Say hi! 👋</p>}
                {messages.map(m => (
                  <div key={m.id} className={'bubble' + (m.is_mine ? ' mine' : '')}>
                    <small>{m.is_mine ? 'You' : m.sender_label} · {time(m.created_at)}</small>
                    {m.content}
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <ErrorBox error={error} />
              <form className="chat-form" onSubmit={send}>
                <input value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="Write a message..." />
                <button className="btn">Send</button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
