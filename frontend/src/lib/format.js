const symbols = { KZT: '₸', USD: '$', EUR: '€', RUB: '₽' }

export function money(amount, currency) {
  const n = Number(amount).toLocaleString('en-US', { maximumFractionDigits: 0 })
  return symbols[currency] ? n + ' ' + symbols[currency] : n + ' ' + currency
}

export function day(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function dayTime(iso) {
  return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function time(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function toInput(iso) {
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

export function fromInput(value) {
  return new Date(value).toISOString()
}

export function daysLeft(iso) {
  const ms = new Date(iso) - new Date()
  return Math.ceil(ms / 86400000)
}
