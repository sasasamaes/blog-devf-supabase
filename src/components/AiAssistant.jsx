import { useState, useEffect, useRef, useCallback } from 'react'
import {
  checkLmStudioHealth,
  chatCompletionStream,
  parsePostDraft,
  LM_SYSTEM_WRITER,
} from '../api/lmStudio'

const QUICK_ACTIONS = [
  {
    id: 'idea',
    label: '💡 Idea de post',
    prompt:
      'Sugiere una idea original de post para un blog de desarrollo web/IA. Devuélvela como JSON {"title","content"} con un borrador de ~120 palabras.',
  },
  {
    id: 'tutorial',
    label: '📚 Mini tutorial',
    prompt:
      'Escribe un mini-tutorial de 3 pasos sobre React + APIs REST para principiantes. Formato JSON {"title","content"}.',
  },
  {
    id: 'fun',
    label: '😄 Post divertido',
    prompt:
      'Escribe un post corto y humorístico sobre la vida de un dev junior. JSON {"title","content"}.',
  },
]

/**
 * Panel interactivo con LM Studio.
 * Puede rellenar el formulario de posts (title/content).
 */
export default function AiAssistant({
  title,
  content,
  onApplyDraft,
  posts = [],
}) {
  const [status, setStatus] = useState({ online: false, models: [], error: null })
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hola. Soy tu copiloto local (LM Studio). Pídeme ideas, que mejore tu borrador o que genere un post completo. Usa los atajos o escribe abajo.',
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [streamText, setStreamText] = useState('')
  const listRef = useRef(null)
  const abortRef = useRef(null)

  const refreshHealth = useCallback(async () => {
    const h = await checkLmStudioHealth()
    setStatus(h)
    return h
  }, [])

  useEffect(() => {
    refreshHealth()
    const id = setInterval(refreshHealth, 15000)
    return () => clearInterval(id)
  }, [refreshHealth])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, streamText])

  async function runChat(userText, { applyAsPost = false, applyAsTitle = false } = {}) {
    if (!userText.trim() || busy) return

    const health = await refreshHealth()
    if (!health.online) {
      setMessages((m) => [
        ...m,
        { role: 'user', content: userText },
        {
          role: 'assistant',
          content:
            '⚠️ LM Studio no está disponible.\n\n1. Abre **LM Studio**\n2. Carga un modelo\n3. Developer → **Start Server** (puerto 1234)\n4. Pulsa «Reintentar conexión»',
        },
      ])
      return
    }

    const model = health.models[0] || import.meta.env.VITE_LM_STUDIO_MODEL || 'local-model'
    const history = [
      { role: 'system', content: LM_SYSTEM_WRITER },
      ...messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-8)
        .map(({ role, content: c }) => ({ role, content: c })),
      { role: 'user', content: userText },
    ]

    setMessages((m) => [...m, { role: 'user', content: userText }])
    setInput('')
    setBusy(true)
    setStreamText('')
    abortRef.current = new AbortController()

    try {
      const full = await chatCompletionStream({
        messages: history,
        model,
        temperature: 0.75,
        signal: abortRef.current.signal,
        onDelta: (delta) => setStreamText((t) => t + delta),
      })

      setMessages((m) => [...m, { role: 'assistant', content: full }])
      setStreamText('')

      if (applyAsTitle) {
        const clean = full.replace(/^["'«]|["'»]$/g, '').split('\n')[0].trim()
        if (clean) onApplyDraft?.({ title: clean.slice(0, 120) })
      } else if (applyAsPost || looksLikePost(full)) {
        const draft = parsePostDraft(full)
        if (draft.title || draft.content) {
          onApplyDraft?.(draft)
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages((m) => [
          ...m,
          { role: 'assistant', content: '(Generación cancelada)' },
        ])
      } else {
        setMessages((m) => [
          ...m,
          { role: 'assistant', content: `Error: ${err.message}` },
        ])
      }
      setStreamText('')
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    runChat(input, { applyAsPost: false })
  }

  function handleQuick(action) {
    runChat(action.prompt, { applyAsPost: true })
  }

  function handleImprove() {
    if (!title.trim() && !content.trim()) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: 'Escribe primero un título o contenido en el formulario de arriba.',
        },
      ])
      return
    }
    runChat(
      `Mejora este borrador de post. Devuelve JSON {"title","content"} con una versión más clara y atractiva.\nTítulo actual: ${title || '(vacío)'}\nContenido actual:\n${content || '(vacío)'}`,
      { applyAsPost: true }
    )
  }

  function handleSuggestTitle() {
    if (!content.trim()) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: 'Necesito el contenido del post para proponer un título.' },
      ])
      return
    }
    runChat(
      `Propón un solo título corto y atractivo (máx 80 caracteres) para este contenido. Responde solo con el título, sin comillas:\n\n${content}`,
      { applyAsTitle: true }
    )
  }

  function handleSummarizeFeed() {
    if (!posts.length) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: 'Aún no hay posts en el feed para resumir.' },
      ])
      return
    }
    const summary = posts
      .slice(0, 8)
      .map((p, i) => `${i + 1}. ${p.title} — ${(p.content || '').slice(0, 100)}`)
      .join('\n')
    runChat(
      `Resume en 3 bullets el tema general de estos posts del blog y sugiere un siguiente post en JSON {"title","content"}:\n${summary}`,
      { applyAsPost: true }
    )
  }

  function stop() {
    abortRef.current?.abort()
  }

  function applyLastAsPost() {
    const last = [...messages].reverse().find((m) => m.role === 'assistant')
    if (!last) return
    const draft = parsePostDraft(last.content)
    onApplyDraft?.(draft)
  }

  return (
    <section className="ai-panel" aria-label="Asistente LM Studio">
      <div className="ai-panel__head">
        <div>
          <h2>Asistente IA · LM Studio</h2>
          <p className="ai-panel__sub">
            Chat local + acciones que rellenan el formulario de posts
          </p>
        </div>
        <div className={`ai-status ${status.online ? 'ai-status--on' : 'ai-status--off'}`}>
          <span className="ai-status__dot" aria-hidden />
          {status.online
            ? `Online · ${status.models[0] || 'modelo'}`
            : 'Offline'}
        </div>
      </div>

      {!status.online && (
        <div className="ai-offline">
          <p>
            Inicia el servidor en <strong>LM Studio</strong> (Developer → Start Server,
            puerto <code>1234</code>) y carga un modelo.
          </p>
          <button type="button" className="btn btn-ghost" onClick={refreshHealth}>
            Reintentar conexión
          </button>
        </div>
      )}

      <div className="ai-actions">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.id}
            type="button"
            className="btn btn-chip"
            disabled={busy}
            onClick={() => handleQuick(a)}
          >
            {a.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-chip"
          disabled={busy}
          onClick={handleImprove}
        >
          ✨ Mejorar borrador
        </button>
        <button
          type="button"
          className="btn btn-chip"
          disabled={busy}
          onClick={handleSuggestTitle}
        >
          🏷️ Sugerir título
        </button>
        <button
          type="button"
          className="btn btn-chip"
          disabled={busy}
          onClick={handleSummarizeFeed}
        >
          📊 Resumir feed
        </button>
      </div>

      <div className="ai-chat" ref={listRef}>
        {messages.map((m, i) => (
          <div key={i} className={`ai-msg ai-msg--${m.role}`}>
            <span className="ai-msg__role">
              {m.role === 'user' ? 'Tú' : 'IA'}
            </span>
            <div className="ai-msg__body">{m.content}</div>
          </div>
        ))}
        {streamText && (
          <div className="ai-msg ai-msg--assistant ai-msg--stream">
            <span className="ai-msg__role">IA</span>
            <div className="ai-msg__body">{streamText}</div>
          </div>
        )}
      </div>

      <form className="ai-input-row" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ej: escribe un post sobre hooks en React…"
          disabled={busy}
          aria-label="Mensaje al asistente"
        />
        {busy ? (
          <button type="button" className="btn btn-ghost" onClick={stop}>
            Detener
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
            Enviar
          </button>
        )}
      </form>

      <div className="ai-footer-actions">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={applyLastAsPost}
        >
          Usar última respuesta en el formulario
        </button>
      </div>
    </section>
  )
}

function looksLikePost(text) {
  return (
    /\{[\s\S]*"title"[\s\S]*\}/.test(text) ||
    /t[ií]tulo\s*[:\-]/i.test(text)
  )
}
