const symbols = { KZT: '₸', USD: '$', EUR: '€', RUB: '₽' }

export function money(amount, currency) {
  const n = Math.round(Number(amount)).toLocaleString(document.documentElement.lang).replace(/\s/g, ' ')
  return n + ' ' + (symbols[currency] || currency)
}

export function day(iso) {
  return new Date(iso).toLocaleDateString(document.documentElement.lang, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function dayTime(iso) {
  return new Date(iso).toLocaleString(document.documentElement.lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function time(iso) {
  return new Date(iso).toLocaleTimeString(document.documentElement.lang, { hour: '2-digit', minute: '2-digit' })
}

function pad(n) {
  return String(n).padStart(2, '0')
}

export function toDateInput(iso) {
  const d = new Date(iso)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

export function fromDateInput(value) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d, 18, 0, 0).toISOString()
}

export function daysLeft(iso) {
  return Math.ceil((new Date(iso) - new Date()) / 86400000)
}

export function people(n) {
  const lang = document.documentElement.lang
  if (lang === 'kk') return n + ' қатысушы'
  if (lang === 'ru') {
    const forms = { one: 'участник', few: 'участника', many: 'участников', other: 'участника' }
    return n + ' ' + forms[new Intl.PluralRules(lang).select(n)]
  }
  return n + (n === 1 ? ' participant' : ' participants')
}
