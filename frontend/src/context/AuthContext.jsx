import { createContext, useContext, useEffect, useState } from 'react'
import { getMe, hasSession, onAuthChange } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function refresh() {
    setError('')
    try {
      if (await hasSession()) {
        setUser(await getMe())
      } else {
        setUser(null)
      }
    } catch (e) {
      setUser(null)
      if (e.status !== 401) setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    return onAuthChange(refresh)
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, error, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
