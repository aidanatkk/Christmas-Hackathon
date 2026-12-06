import LanguageSelect from '../components/LanguageSelect'
import { t, useLanguage } from '../lib/i18n'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Landing() {
  useLanguage()
  const guide = useRef(null)
  const { user } = useAuth()
  return (
    <main className="holiday-poster">
      <header className="poster-nav">
        <span className="postal-wordmark">Giftly</span>
        <nav aria-label={t("Main navigation")}>
          <LanguageSelect />
          <button onClick={() => guide.current.showModal()}>{t("How it works")}</button>
          <Link to={user ? '/dashboard' : '/login'}>{user ? t("Dashboard") : t("Sign In")}</Link>
        </nav>
      </header>
      <div className="poster-print">
        <picture><source media="(min-width: 641px)" srcSet="/img/poster-wide.webp" /><img src="/img/christmas-print.webp" alt={t("A mint-green 2027 postage stamp peeling from a red Christmas poster")} /></picture>
      </div>
      <section className="poster-caption">
        <h1>{t("Secret Santa,")}<br /><em>{t("made easy.")}</em></h1>
        <p>{t("Create a group and exchange gifts with your favourite people.")}</p>
        <div className="poster-actions">
          <Link to={user ? '/groups/new' : '/register'}>{t("Create a Group")}</Link>
          <Link to={user ? '/join' : '/login'}>{t("Join a Group")}</Link>
        </div>
      </section>
      <dialog className="poster-guide" ref={guide} aria-labelledby="guide-title">
        <form method="dialog"><button aria-label={t("Close")}>×</button></form>
        <h2 id="guide-title">{t("How it works")}</h2>
        <ol><li>{t("Create or join a group.")}</li><li>{t("Add your wishes and draw names.")}</li><li>{t("Choose a gift for your recipient.")}</li></ol>
      </dialog>
    </main>
  )
}
