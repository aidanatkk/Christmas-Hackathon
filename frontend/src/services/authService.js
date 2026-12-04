import { isMock, supabase } from '../lib/supabase'
import { mockAuth } from './mock'
import { api } from './api'

export async function signUp(name, email, password) {
  if (isMock) return mockAuth.signUp(name, email, password)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } }
  })
  if (error) throw error
  if (!data.session) throw new Error('Check your email to confirm the account, then log in')
  return data.session.user
}

export async function signIn(email, password) {
  if (isMock) return mockAuth.signIn(email, password)
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data.user
}

export async function signOut() {
  if (isMock) return mockAuth.signOut()
  await supabase.auth.signOut()
}

export async function hasSession() {
  if (isMock) return mockAuth.hasSession()
  const { data } = await supabase.auth.getSession()
  return !!data.session
}

export function onAuthChange(cb) {
  if (isMock) return mockAuth.onChange(cb)
  const { data } = supabase.auth.onAuthStateChange(() => cb())
  return () => data.subscription.unsubscribe()
}

export const getMe = () => api.get('/me')
export const updateMe = body => api.patch('/me', body)
export const deleteMe = () => api.del('/me')

export async function uploadAvatar(file) {
  if (isMock) {
    const url = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    return updateMe({ avatar_url: url })
  }
  const { data } = await supabase.auth.getUser()
  const path = data.user.id + '/avatar.png'
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type })
  if (error) throw error
  const pub = supabase.storage.from('avatars').getPublicUrl(path)
  return updateMe({ avatar_url: pub.data.publicUrl + '?v=' + Date.now() })
}
