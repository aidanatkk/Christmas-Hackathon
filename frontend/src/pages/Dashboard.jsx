import { t, useLanguage } from '../lib/i18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { listGroups } from '../services/groupService'
import { Snowflake, Sparkle, Sparkles } from '../components/Art'
import { ArrowRight, BellIcon } from '../components/Icons'
import { Avatar, Empty, ErrorBox, Loader, StatusPill } from '../components/ui'
import { money, people } from '../lib/format'

export default function Dashboard({ onlyGroups }) {
  useLanguage()
  const { user } = useAuth()
  const { data: groups, error, loading, reload } = useLoad(listGroups, [])
  const [bell, setBell] = useState(false)

  const news = (groups || []).filter(g => g.status !== 'pending')

  return (
    <div>
      <div className="content-deco">
        <Snowflake size={58} style={{ position: 'absolute', left: '2%', top: 30 }} />
        <Snowflake size={36} style={{ position: 'absolute', left: '17%', top: 40 }} />
        <Sparkle size={16} color="var(--cookie)" style={{ position: 'absolute', left: '40%', top: 46 }} />
        <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', left: '2%', top: 200 }} />
        <Snowflake size={46} style={{ position: 'absolute', left: '38%', top: 240 }} />
        <Sparkle size={14} color="var(--cookie)" style={{ position: 'absolute', right: '3%', top: 150 }} />
      </div>

      {!onlyGroups && (
        <>
          <div className="dash-top">
            <button className="icon-btn" onClick={() => setBell(!bell)} aria-label={t("Notifications")} style={{ position: 'relative' }}>
              <BellIcon size={24} />
              {news.length > 0 && <span className="bell-dot" />}
            </button>
            <Link to="/settings"><Avatar name={user.name} url={user.avatar_url} size={58} /></Link>
            {bell && (
              <div className="bell-pop">
                <b>{t("Notifications")}</b>
                {news.length === 0 && <p className="muted small" style={{ marginTop: 8 }}>{t("Nothing new yet.")}</p>}
                {news.map(g => (
                  <Link key={g.id} to={'/groups/' + g.id + (g.status === 'drawn' ? '/match' : '')}>
                    {g.status === 'drawn' ? t("🎁 Draw completed in") : t("✨ Reveal is open in")}
                    <b>{g.name}</b>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="welcome">
            <div>
              <h1>{t("Welcome back,")} {user.name}! <Sparkles size={30} /></h1>
              <p>{t("Let's make this holiday special together.")}</p>
            </div>
            <img className="globe" src="/img/snow-globe.png" alt={t("Snow globe")} />
          </div>
        </>
      )}

      <div className="section-head" style={onlyGroups ? { marginBottom: 26 } : null}>
        {onlyGroups ? (
          <div className="page-title">
            <h1>{t("My Groups")}</h1>
            <p>{t("All Secret Santa exchanges you take part in")}</p>
          </div>
        ) : (
          <h2>{t("My Groups")}</h2>
        )}
        <Link className="btn" to="/groups/new">{t("Create New Group")}</Link>
      </div>

      {loading && <Loader />}
      <ErrorBox error={error} onRetry={reload} />

      {groups && groups.length === 0 && (
        <div className="card">
          <Empty title={t("No groups yet")} text={t("Create your first group or join one with an invite code.")}>
            <div className="row" style={{ justifyContent: 'center' }}>
              <Link className="btn" to="/groups/new">{t("Create Group")}</Link>
              <Link className="btn btn-outline" to="/join">{t("Join Group")}</Link>
            </div>
          </Empty>
        </div>
      )}

      {groups && groups.length > 0 && (
        <div className="group-list">
          {groups.map(g => (
            <Link key={g.id} to={'/groups/' + g.id} className="group-card">
              <div className="thumb">
                <img src={g.status === 'pending' ? '/img/thumb-tree.png' : '/img/thumb-gift.png'} alt="" />
              </div>
              <div className="info">
                <h3>{g.name}</h3>
                <p className="meta">{people(g.member_count)} {t("• Budget:")} {money(g.budget, g.currency)}</p>
                <StatusPill status={g.status} />
              </div>
              <ArrowRight size={26} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
