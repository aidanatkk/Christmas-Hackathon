import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getMyRecipient } from '../services/drawService'
import { getRecipientWishlist } from '../services/wishlistService'
import { getGiftStatus, markPurchased, markReceived } from '../services/giftService'
import { getGroup } from '../services/groupService'
import { Avatar, Empty, ErrorBox, Loader } from '../components/ui'
import { Snow } from '../components/Art'
import { daysLeft, money } from '../lib/format'

export default function Match() {
  const { id } = useParams()
  const group = useLoad(() => getGroup(id), [id])
  const recipient = useLoad(() => getMyRecipient(id), [id])
  const wishlist = useLoad(() => getRecipientWishlist(id), [id])
  const status = useLoad(() => getGiftStatus(id), [id])

  if (recipient.loading || group.loading) return <Loader />
  if (recipient.error) {
    return (
      <div>
        <Link to={'/groups/' + id} className="small">← Back to group</Link>
        <div className="card" style={{ marginTop: 12 }}>
          <Empty title="No match yet" text={recipient.error.message} />
        </div>
      </div>
    )
  }

  const g = group.data
  const r = recipient.data

  async function act(fn) {
    try {
      await fn(id)
      status.reload()
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div className="stack">
      <Link to={'/groups/' + id} className="small">← Back to group</Link>

      <div className="match">
        <Snow />
        <p style={{ color: '#cfe0d5' }}>{g && g.name}</p>
        <h1>You've got a match! 🎉</h1>
        <p style={{ color: '#cfe0d5' }}>You are the Secret Santa for</p>
        <Avatar name={r.name} url={r.avatar_url} size={96} />
        <div className="match-name">{r.name}</div>
        {g && (
          <p style={{ color: '#cfe0d5', marginTop: 10 }}>
            Budget {money(g.budget, g.currency)} · {daysLeft(g.exchange_date) > 0 ? daysLeft(g.exchange_date) + ' days until exchange' : 'Exchange day!'}
          </p>
        )}
        <p className="small" style={{ color: '#a8c0b1' }}>Keep it secret! 🤫</p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3>{r.name}'s wishlist</h3>
          {wishlist.loading && <Loader />}
          <ErrorBox error={wishlist.error} onRetry={wishlist.reload} />
          {wishlist.data && wishlist.data.items.length === 0 && (
            <Empty title="Wishlist is empty" text="Ask them in the anonymous chat what they would like." />
          )}
          {wishlist.data && wishlist.data.items.map(item => (
            <div className="wish-item" key={item.id}>
              <span style={{ fontSize: 22 }}>🎁</span>
              <div className="info">
                <div className="title">{item.title}</div>
                <div className="row small muted wrap" style={{ gap: 8 }}>
                  {item.priority && <span className={'badge badge-' + item.priority}>{item.priority}</span>}
                  {item.price != null && <span>~{money(item.price, g ? g.currency : 'KZT')}</span>}
                  {item.link && <a href={item.link} target="_blank" rel="noreferrer">open link</a>}
                </div>
              </div>
            </div>
          ))}
          {wishlist.data && wishlist.data.note && (
            <div className="invite" style={{ marginTop: 14 }}>
              <b className="small">Notes:</b>
              <p className="small" style={{ margin: '4px 0 0' }}>{wishlist.data.note}</p>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <h3>Gift status</h3>
            {status.loading && <Loader />}
            <ErrorBox error={status.error} onRetry={status.reload} />
            {status.data && (
              <div className="stack">
                <div className="row between">
                  <span>Gift for {r.name}</span>
                  {status.data.giving.purchased ? (
                    <span className="badge badge-drawn">✓ Bought</span>
                  ) : (
                    <button className="btn btn-small" onClick={() => act(markPurchased)}>Mark as bought</button>
                  )}
                </div>
                {status.data.receiving && (
                  <div className="row between">
                    <span>Gift from your Santa</span>
                    {status.data.receiving.received ? (
                      <span className="badge badge-drawn">✓ Received</span>
                    ) : (
                      <button className="btn btn-small btn-green" onClick={() => act(markReceived)}>I got my gift</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <Link className="card action-card" to={'/groups/' + id + '/chat'}>
            <span className="icon">💬</span>
            <div><b>Ask {r.name} anonymously</b><p className="muted small">They will see you as "Secret Santa"</p></div>
          </Link>
        </div>
      </div>
    </div>
  )
}
