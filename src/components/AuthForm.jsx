import { useState } from 'react'
import { supabase } from '../utils/supabase'

/**
 * Auth email + contraseña (Supabase Auth).
 * Dashboard: Authentication → Providers → Email activado.
 * Para demos: desactivar "Confirm email" si no quieres validar correo.
 */
export default function AuthForm({ user, onAuthChange }) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
        })
        if (err) throw err
        if (data.session) {
          onAuthChange?.(data.session.user)
          setMessage('Cuenta creada. Sesión iniciada.')
        } else {
          setMessage(
            'Cuenta creada. Revisa tu correo para confirmar (si el proyecto lo exige).'
          )
        }
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (err) throw err
        onAuthChange?.(data.user)
        setMessage('Sesión iniciada.')
      }
      setPassword('')
    } catch (err) {
      setError(err.message ?? 'Error de autenticación')
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    setLoading(true)
    setError(null)
    try {
      const { error: err } = await supabase.auth.signOut()
      if (err) throw err
      onAuthChange?.(null)
      setMessage('Sesión cerrada.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (user) {
    return (
      <div className="auth-panel auth-panel--signed-in">
        <p className="auth-user">
          Conectado como <strong>{user.email}</strong>
        </p>
        <button type="button" className="btn btn-ghost" onClick={handleLogout} disabled={loading}>
          Cerrar sesión
        </button>
      </div>
    )
  }

  return (
    <div className="auth-panel">
      <div className="auth-tabs">
        <button
          type="button"
          className={mode === 'login' ? 'active' : ''}
          onClick={() => setMode('login')}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          className={mode === 'signup' ? 'active' : ''}
          onClick={() => setMode('signup')}
        >
          Registrarse
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="tu@email.com"
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder="mín. 6 caracteres"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? '…' : mode === 'signup' ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>

      {message && <p className="msg msg-ok">{message}</p>}
      {error && <p className="msg msg-error">{error}</p>}
      <p className="auth-hint">
        Crea una cuenta con email y contraseña (mín. 6 caracteres). Sin sesión
        puedes leer y publicar como “Anónimo”.
      </p>
    </div>
  )
}
