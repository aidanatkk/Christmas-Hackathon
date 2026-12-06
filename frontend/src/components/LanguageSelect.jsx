import { setLanguage, t, useLanguage } from '../lib/i18n'

export default function LanguageSelect() {
  const language = useLanguage()
  return (
    <select className="language-select" aria-label={t('Language')} value={language} onChange={e => setLanguage(e.target.value)}>
      <option value="en" lang="en">English</option>
      <option value="ru" lang="ru">Русский</option>
      <option value="kk" lang="kk">Қазақша</option>
    </select>
  )
}
