import { t, useLanguage } from '../lib/i18n'
import { Postage } from '../components/Postage'
import { useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getMyRecipient } from '../services/drawService'
import { getRecipientWishlist } from '../services/wishlistService'
import { getGiftStatus, markPurchased, markReceived } from '../services/giftService'
import { getGroup } from '../services/groupService'
import { Stars } from '../components/Art'
import { ArrowLeft, ArrowRight, CheckIcon } from '../components/Icons'
import { Empty, ErrorBox, Loader } from '../components/ui'
import { daysLeft, money } from '../lib/format'
import { WishRow } from './Wishlist'

export default function Match() {
  useLanguage()
  const { id } = useParams()
  const details = useRef(null)
  const group = useLoad(() => getGroup(id), [id])
  const recipient = useLoad(() => getMyRecipient(id), [id])
  const wishlist = useLoad(() => getRecipientWishlist(id), [id])
  const status = useLoad(() => getGiftStatus(id), [id])

  if (recipient.loading || group.loading) return <Loader />
  if (recipient.error) {
    return (
      <div>
        <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />{t("Back to Group")}</Link>
        <div className="card"><Empty title={t("No match yet")} text={t(recipient.error.message)} /></div>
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
    <div>
      <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />{t("Back to Group")}</Link>

      <div className="match">
        <Stars count={30} />
        <img className="pine-l" src="/img/pine-match-l.png" alt="" />
        <img className="pine-r" src="/img/pine-match-r.png" alt="" />
        <img className="gift" src="/img/match-gift.png" alt={t("Gift")} />
        <h1>{t("You've got a match!")}</h1>
        <p className="sub">{t("Your Secret Santa recipient is...")}</p>
        <div className="name-pill">{r.name} ♡</div>
        <p className="mission">{t("Your mission: make them happy!")}</p>
        <button className="btn" onClick={() => details.current.scrollIntoView({ behavior: 'smooth' })}>{t("View Wishlist")}</button>
      </div>

      <div className="match-details" ref={details}>
        <div className="card recipient-letter">
          <Postage />
          <div className="row between" style={{ marginBottom: 6 }}>
            <h3>{r.name}{t("'s wishlist")}</h3>
            {g && <span className="muted small">{t("Budget")} {money(g.budget, g.currency)}</span>}
          </div>
          {wishlist.loading && <Loader />}
          <ErrorBox error={wishlist.error} onRetry={wishlist.reload} />
          {wishlist.data && wishlist.data.items.length === 0 && (
            <Empty title={t("Wishlist is empty")} text={t("Ask them in the anonymous chat what they would like.")} />
          )}
          {wishlist.data && wishlist.data.items.map(item => <WishRow key={item.id} item={item} />)}
          {wishlist.data && wishlist.data.note && (
            <div className="invite" style={{ display: 'block' }}>
              <b className="small">{t("Notes from")} {r.name}:</b>
              <p className="small" style={{ marginTop: 4 }}>{wishlist.data.note}</p>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <h3>{t("Gift status")}</h3>
            {g && <p className="muted small" style={{ margin: '6px 0 14px' }}>{daysLeft(g.exchange_date) > 0 ? daysLeft(g.exchange_date) + " " + t("days until the exchange") : t("Exchange day is here!")}</p>}
            {status.loading && <Loader />}
            <ErrorBox error={status.error} onRetry={status.reload} />
            {status.data && (
              <div className="stack">
                <div className="row between">
                  <span>{t("Gift for")} {r.name}</span>
                  {status.data.giving.purchased ? (
                    <span className="pill pill-drawn"><CheckIcon size={14} width={3} />{t("Bought")}</span>
                  ) : (
                    <button className="btn btn-small" onClick={() => act(markPurchased)}>{t("Mark as bought")}</button>
                  )}
                </div>
                {status.data.receiving && (
                  <div className="row between">
                    <span>{t("Gift from your Santa")}</span>
                    {status.data.receiving.received ? (
                      <span className="pill pill-drawn"><CheckIcon size={14} width={3} />{t("Received")}</span>
                    ) : (
                      <button className="btn btn-small btn-outline" onClick={() => act(markReceived)}>{t("I got my gift")}</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <Link className="card row between" to={'/groups/' + id + '/chat'} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div>
              <b>{t("Ask")} {r.name} {t("anonymously")}</b>
              <p className="muted small" style={{ marginTop: 4 }}>{t("They will see you as \"Secret Santa\"")}</p>
            </div>
            <ArrowRight size={22} />
          </Link>
        </div>
      </div>
    </div>
  )
}
