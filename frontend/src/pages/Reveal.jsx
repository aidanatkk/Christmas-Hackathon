import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { getReveal } from '../services/drawService'
import { getGroup } from '../services/groupService'
import { Stars } from '../components/Art'
import { ArrowLeft } from '../components/Icons'
import { Avatar, Loader } from '../components/ui'
import { day } from '../lib/format'

export default function Reveal() {
  useLanguage()
  const { id } = useParams()
  const { user } = useAuth()
  const group = useLoad(() => getGroup(id), [id])
  const reveal = useLoad(() => getReveal(id), [id])
  const [slide, setSlide] = useState(0)

  if (reveal.loading || group.loading) return <Loader />

  const pairs = reveal.data || []
  const mine = pairs.find(p => p.recipient_id === user.id)
  const slides = reveal.data ? 2 + pairs.length : 1
  const pair = slide >= 2 ? pairs[slide - 2] : null

  return (
    <div>
      <Link to={'/groups/' + id} className="back"><ArrowLeft size={18} />{t("Back to Group")}</Link>
      <div className="reveal">
        <Stars count={30} light />
        <img className="pine-tl" src="/img/pine-tl.png" alt="" />
        <img className="pine-tr" src="/img/pine-tr.png" alt="" />
        <img className="pine-bl" src="/img/pine-bl.png" alt="" />
        <img className="pine-br" src="/img/pine-br2.png" alt="" />

        <img className="bow" src="/img/bow.png" alt="" />
        <h1>{reveal.data ? t("It's time to reveal!") : t("Not yet!")}</h1>
        <p className="sub">
          {reveal.data
            ? t("Let's see who gave you the gift...")
            : t("The reveal opens after the exchange") + (group.data ? " " + t("on") + " " + day(group.data.exchange_date) : '') + " " + t("or when everyone gets their gift.")}
        </p>

        {slide === 0 && (
          <button className={'reveal-gift' + (reveal.data ? '' : ' locked')} onClick={() => reveal.data && setSlide(1)} aria-label={t("Open the gift")}>
            <img src="/img/reveal-gift.png" alt={t("Gift")} />
          </button>
        )}

        {slide === 1 && (
          <div className="reveal-card">
            {mine ? (
              <>
                <p className="muted">{t("Your Secret Santa was")}</p>
                <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
                  <Avatar name={mine.santa} url={mine.santa_avatar} size={64} />
                </div>
                <div className="big">{mine.santa} 🎅</div>
              </>
            ) : (
              <p>{t("Tap the dots to see everyone's pairs.")}</p>
            )}
          </div>
        )}

        {pair && (
          <div className="reveal-card">
            <div className="row" style={{ justifyContent: 'center', gap: 18 }}>
              <div>
                <Avatar name={pair.santa} url={pair.santa_avatar} size={58} />
                <div style={{ fontWeight: 700, marginTop: 6 }}>{pair.santa}</div>
              </div>
              <span style={{ fontSize: 26 }}>🎁 →</span>
              <div>
                <Avatar name={pair.recipient} url={pair.recipient_avatar} size={58} />
                <div style={{ fontWeight: 700, marginTop: 6 }}>{pair.recipient}</div>
              </div>
            </div>
          </div>
        )}

        <div className="dots">
          {Array.from({ length: Math.max(slides, 5) }, (_, i) => (
            <button
              key={i}
              className={slide === i ? 'active' : ''}
              onClick={() => i < slides && setSlide(i)}
              aria-label={t("Slide") + " " + (i + 1)}
              style={i >= slides ? { opacity: 0.5, cursor: 'default' } : null}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
