import { t, useLanguage } from '../lib/i18n'
import { Link } from 'react-router-dom'

export default function NotFound() {
  useLanguage()
  return (
    <div className="not-found">
      <img src="/img/thumb-tree.png" alt="" style={{ width: 140, borderRadius: 24 }} />
      <h1>{t("Page not found")}</h1>
      <p className="muted">{t("This gift seems to be lost under the tree.")}</p>
      <Link className="btn" to="/">{t("Go home")}</Link>
    </div>
  )
}
