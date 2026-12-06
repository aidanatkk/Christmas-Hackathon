import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isMock = import.meta.env.VITE_USE_MOCK === 'true' || !url || !key
export const supabase = isMock ? null : createClient(url, key)
