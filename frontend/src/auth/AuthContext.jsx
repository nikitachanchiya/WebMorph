import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true
    // Clear legacy persistent JWT cookies. This app requires explicit login on each page load.
    apiRequest('/api/auth/logout', { method: 'POST', body: {} })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const login = async credentials => {
    setAuthError('')
    const { user: authenticatedUser } = await apiRequest('/api/auth/login', { method: 'POST', body: credentials })
    setUser(authenticatedUser)
    return authenticatedUser
  }

  const register = async details => {
    setAuthError('')
    const { user: registeredUser } = await apiRequest('/api/auth/register', { method: 'POST', body: details })
    setUser(registeredUser)
    return registeredUser
  }

  const googleLogin = async credential => {
    setAuthError('')
    const { user: authenticatedUser } = await apiRequest('/api/auth/google', { method: 'POST', body: { credential } })
    setUser(authenticatedUser)
    return authenticatedUser
  }

  const logout = async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST', body: {} }) }
    finally { setUser(null); setAuthError('') }
  }

  const updateUser = updated => setUser(current => current ? { ...current, ...updated } : current)

  const value = useMemo(() => ({ user, loading, authError, login, register, googleLogin, logout, updateUser }), [user, loading, authError])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider.')
  return context
}
