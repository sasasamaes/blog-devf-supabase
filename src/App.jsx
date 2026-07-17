import { useState, useEffect, useCallback } from 'react'
import { supabase } from './utils/supabase'
import { getPosts, createPost, updatePost, deletePost } from './api/postsApi'
import AuthForm from './components/AuthForm'
import AiAssistant from './components/AiAssistant'
import './App.css'

export default function App() {
  const [posts, setPosts] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [user, setUser] = useState(null)
  const [showAi, setShowAi] = useState(false)

  function applyAiDraft({ title: t, content: c }) {
    if (t) setTitle(t)
    if (c) setContent(c)
    document
      .querySelector('.compose')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const loadPosts = useCallback(async () => {
    setError(null)
    try {
      const data = await getPosts()
      setPosts(data ?? [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPosts()

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [loadPosts])

  function clearForm() {
    setTitle('')
    setContent('')
    setEditingId(null)
  }

  function startEdit(post) {
    setEditingId(post.id)
    setTitle(post.title ?? '')
    setContent(post.content ?? '')
    setSuccess(null)
    setError(null)
    document
      .querySelector('.compose')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const author = user?.email ?? 'Anónimo'

      if (editingId != null) {
        const updated = await updatePost(editingId, {
          title: title.trim(),
          content: content.trim(),
          author,
        })
        setPosts((prev) =>
          prev.map((p) => (p.id === editingId ? updated : p))
        )
        setSuccess('Post actualizado.')
      } else {
        const created = await createPost({
          title: title.trim(),
          content: content.trim(),
          author,
        })
        setPosts((prev) => [created, ...prev])
        setSuccess('Post publicado.')
      }
      clearForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('¿Eliminar este post?')) return
    setError(null)
    setSuccess(null)
    try {
      await deletePost(id)
      setPosts((prev) => prev.filter((p) => p.id !== id))
      if (editingId === id) clearForm()
      setSuccess('Post eliminado.')
    } catch (err) {
      setError(err.message)
    }
  }

  function formatDate(iso) {
    if (!iso) return ''
    return new Date(iso).toLocaleString('es-MX', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header__brand">
          <h1>Blog DevF</h1>
          <p className="subtitle">
            CRUD en Supabase · Auth email · React + Vite
          </p>
        </div>
        <div className="header__badges">
          <span className="badge">REST API</span>
          <span className="badge badge--ok">Producción</span>
        </div>
      </header>

      <AuthForm user={user} onAuthChange={setUser} />

      <section className="compose" id="compose">
        <div className="compose__head">
          <h2>{editingId != null ? 'Editar post' : 'Nuevo post'}</h2>
          {editingId != null && (
            <button type="button" className="btn btn-ghost" onClick={clearForm}>
              Cancelar edición
            </button>
          )}
        </div>
        <p className="compose-hint muted">
          {user
            ? `Publicarás como ${user.email}`
            : 'Sin sesión se publica como “Anónimo”. Inicia sesión arriba para firmar con tu email.'}
        </p>
        <form onSubmit={handleSubmit} className="compose-form">
          <label>
            Título
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del post"
              required
              maxLength={200}
            />
          </label>
          <label>
            Contenido
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escribe algo…"
              required
              rows={5}
            />
          </label>
          <div className="compose-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? 'Guardando…'
                : editingId != null
                  ? 'Guardar cambios'
                  : 'Publicar'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowAi((v) => !v)}
            >
              {showAi ? 'Ocultar IA' : 'Asistente IA (local)'}
            </button>
          </div>
        </form>
      </section>

      {showAi && (
        <AiAssistant
          title={title}
          content={content}
          posts={posts}
          onApplyDraft={applyAiDraft}
        />
      )}

      {error && <p className="msg msg-error banner">{error}</p>}
      {success && <p className="msg msg-ok banner banner-ok">{success}</p>}

      <section className="feed">
        <div className="feed-head">
          <h2>Posts ({posts.length})</h2>
          <button type="button" className="btn btn-ghost" onClick={loadPosts}>
            Actualizar
          </button>
        </div>

        {loading && <p className="muted">Cargando…</p>}

        {!loading && posts.length === 0 && (
          <p className="muted empty-state">
            No hay posts todavía. ¡Crea el primero!
          </p>
        )}

        <ul className="post-list">
          {posts.map((post) => (
            <li
              key={post.id}
              className={`post-card${editingId === post.id ? ' post-card--editing' : ''}`}
            >
              <div className="post-card__head">
                <h3>{post.title}</h3>
                <div className="post-card__actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => startEdit(post)}
                    aria-label={`Editar ${post.title}`}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(post.id)}
                    aria-label={`Eliminar ${post.title}`}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
              <p className="post-content">{post.content}</p>
              <footer className="post-meta">
                <span>{post.author || 'Anónimo'}</span>
                <time dateTime={post.created_at}>
                  {formatDate(post.created_at)}
                </time>
              </footer>
            </li>
          ))}
        </ul>
      </section>

      <footer className="site-footer">
        <p>
          DevF · React + Vite · Supabase REST · Auth email/password
        </p>
      </footer>
    </div>
  )
}
