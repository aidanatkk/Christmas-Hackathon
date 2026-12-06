import { useSyncExternalStore } from 'react'
import messages from './messages.json'

const supported = ['en', 'ru', 'kk']
const stored = localStorage.getItem('giftly-language')
let language = supported.includes(stored) ? stored : 'en'
document.documentElement.lang = language
const listeners = new Set()

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, () => language)
}

export function setLanguage(next) {
  if (!supported.includes(next)) return
  language = next
  document.documentElement.lang = next
  localStorage.setItem('giftly-language', next)
  listeners.forEach(listener => listener())
}

export function t(key) {
  return messages[key]?.[language === 'ru' ? 0 : language === 'kk' ? 1 : -1] ?? key
}
