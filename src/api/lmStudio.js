/**
 * Cliente para LM Studio (API compatible con OpenAI).
 *
 * En local: LM Studio → Developer → Start Server (puerto 1234).
 * Vite proxy: /lm-studio → http://localhost:1234 (evita CORS).
 *
 * Docs: https://lmstudio.ai/docs
 */

const DEFAULT_BASE =
  import.meta.env.VITE_LM_STUDIO_BASE_URL || '/lm-studio/v1'
const DEFAULT_MODEL =
  import.meta.env.VITE_LM_STUDIO_MODEL || 'local-model'

function baseUrl() {
  return DEFAULT_BASE.replace(/\/$/, '')
}

/**
 * Lista modelos cargados en LM Studio.
 * @returns {Promise<{ id: string }[]>}
 */
export async function listModels() {
  const res = await fetch(`${baseUrl()}/models`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error(
      `LM Studio no responde (${res.status}). Abre LM Studio → Start Server.`
    )
  }
  const data = await res.json()
  return data.data ?? []
}

/**
 * Comprueba si el servidor local está activo.
 * @returns {Promise<{ online: boolean, models: string[], error?: string }>}
 */
export async function checkLmStudioHealth() {
  try {
    const models = await listModels()
    return {
      online: true,
      models: models.map((m) => m.id),
    }
  } catch (err) {
    return {
      online: false,
      models: [],
      error: err.message,
    }
  }
}

/**
 * Chat completions (no streaming).
 * @param {object} opts
 * @param {{ role: 'system'|'user'|'assistant', content: string }[]} opts.messages
 * @param {string} [opts.model]
 * @param {number} [opts.temperature]
 * @param {AbortSignal} [opts.signal]
 */
export async function chatCompletion({
  messages,
  model = DEFAULT_MODEL,
  temperature = 0.7,
  signal,
}) {
  const res = await fetch(`${baseUrl()}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      stream: false,
    }),
    signal,
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`LM Studio error (${res.status}): ${body}`)
  }

  const data = await res.json()
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('LM Studio devolvió respuesta vacía')
  return { text, raw: data, model: data.model ?? model }
}

/**
 * Streaming chat (SSE / data: chunks estilo OpenAI).
 * @param {object} opts
 * @param {(delta: string) => void} opts.onDelta — cada trozo de texto
 * @returns {Promise<string>} texto completo
 */
export async function chatCompletionStream({
  messages,
  model = DEFAULT_MODEL,
  temperature = 0.7,
  signal,
  onDelta,
}) {
  const res = await fetch(`${baseUrl()}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      stream: true,
    }),
    signal,
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`LM Studio error (${res.status}): ${body}`)
  }

  if (!res.body) {
    // Fallback si el servidor no stream
    const data = await res.json()
    const text = data.choices?.[0]?.message?.content ?? ''
    onDelta?.(text)
    return text
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload)
        const delta = json.choices?.[0]?.delta?.content ?? ''
        if (delta) {
          full += delta
          onDelta?.(delta)
        }
      } catch {
        // ignore partial JSON
      }
    }
  }

  return full.trim()
}

/** Parsea un borrador de post "Título: ...\nContenido: ..." o JSON simple */
export function parsePostDraft(text) {
  // Intentar JSON
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const obj = JSON.parse(jsonMatch[0])
      if (obj.title || obj.content) {
        return {
          title: String(obj.title ?? '').trim(),
          content: String(obj.content ?? '').trim(),
        }
      }
    }
  } catch {
    /* fallthrough */
  }

  const titleMatch = text.match(/t[ií]tulo\s*[:\-]\s*(.+)/i)
  const contentMatch = text.match(
    /contenido\s*[:\-]\s*([\s\S]+)/i
  )

  if (titleMatch || contentMatch) {
    return {
      title: (titleMatch?.[1] ?? '').trim().split('\n')[0],
      content: (contentMatch?.[1] ?? '').trim(),
    }
  }

  // Si no hay estructura, todo va a contenido; primera línea como título corto
  const lines = text.trim().split('\n').filter(Boolean)
  if (lines.length === 0) return { title: '', content: '' }
  if (lines.length === 1) return { title: lines[0].slice(0, 80), content: lines[0] }
  return {
    title: lines[0].replace(/^#+\s*/, '').slice(0, 120),
    content: lines.slice(1).join('\n').trim(),
  }
}

export const LM_SYSTEM_WRITER = `Eres un asistente de escritura para un blog en español (DevF).
Respondes de forma clara, útil y creativa.
Cuando te pidan un post completo, responde SOLO en este formato JSON válido (sin markdown):
{"title":"...","content":"..."}
El content puede tener varios párrafos con \\n.
Si es una mejora o un chat normal, responde en texto plano en español.`
