import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getChats, getMessages, sendMessage } from '../services/chatService'
import { Sparkle } from '../components/Art'
import { ArrowLeft, DoubleCheckIcon, GiftIcon, SendIcon } from '../components/Icons'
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
        if (!stop) setMessages(list)
      } catch (e) {
        if (!stop) setError(e.message)
      }
    }
    setMessages([])
    setError('')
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
    if (!content || !active) return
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

  const isSanta = active && active.type === 'santa'

  return (
    <div className="chat-page">
      <img className="pine" src="/img/pine-chat.png" alt="" />
      <Sparkle size={22} color="#e9b44c" style={{ position: 'absolute', right: 140, top: 90 }} />

      <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />Back</Link>
      <div className="page-title">
        <h1>{isSanta || !active ? 'Chat with your Secret Santa' : 'Chat with ' + active.title}</h1>
        <p>{isSanta || !active ? 'Stay anonymous and ask anything!' : 'They see you only as "Secret Santa"'}</p>
      </div>

      {chats.data.length > 1 && (
        <div>
          <div className="switch">
            {chats.data.map(c => (
              <button key={c.id} className={active && active.id === c.id ? 'active' : ''} onClick={() => setActive(c)}>
                {c.type === 'santa' ? '🎅 My Secret Santa' : '🎁 ' + c.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {chats.data.length === 0 ? (
        <div className="card" style={{ marginTop: 20 }}><Empty title="No chats yet" text="Chats open after the draw." /></div>
      ) : (
        <>
          <div className="messages">
            {messages.length === 0 && <p className="muted" style={{ textAlign: 'center', marginTop: 30 }}>No messages yet. Say hi! 👋</p>}
            {messages.map(m => (
              <div key={m.id} className={'msg' + (m.is_mine ? ' mine' : '')}>
                {!m.is_mine && (
                  isSanta ? <span className="santa-ava"><GiftIcon size={20} /></span> : <Avatar name={active.title} url={active.avatar_url} size={40} />
                )}
                <div className="bubble">
                  {m.content}
                  <span className="time">
                    {time(m.created_at)}
                    {m.is_mine && <DoubleCheckIcon size={15} />}
                  </span>
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <ErrorBox error={error} />
          <form className="chat-input" onSubmit={send}>
            <input value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="Type a message..." />
            <button className="send-btn" aria-label="Send"><SendIcon size={20} /></button>
          </form>
        </>
      )}
    </div>
  )
}
