/**
 * Posts API — Supabase REST (PostgREST)
 * CRUD completo:
 *   GET    /rest/v1/posts
 *   POST   /rest/v1/posts
 *   PATCH  /rest/v1/posts?id=eq.{id}
 *   DELETE /rest/v1/posts?id=eq.{id}
 */
import { SUPABASE_URL, SUPABASE_KEY } from '../utils/supabase'

const POSTS_URL = `${SUPABASE_URL}/rest/v1/posts`

function headers(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    ...extra,
  }
}

/** GET — listar posts (más recientes primero) */
export async function getPosts() {
  const response = await fetch(
    `${POSTS_URL}?select=*&order=created_at.desc`,
    { headers: headers({ Accept: 'application/json' }) }
  )

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`GET posts falló (${response.status}): ${body}`)
  }

  return response.json()
}

/**
 * POST — crear post
 * @param {{ title: string, content: string, author?: string }} post
 */
export async function createPost({ title, content, author }) {
  const response = await fetch(POSTS_URL, {
    method: 'POST',
    headers: headers({
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify({
      title,
      content,
      ...(author ? { author } : {}),
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`POST posts falló (${response.status}): ${body}`)
  }

  const data = await response.json()
  return Array.isArray(data) ? data[0] : data
}

/**
 * PATCH — actualizar post
 * @param {number|string} id
 * @param {{ title: string, content: string, author?: string }} post
 */
export async function updatePost(id, { title, content, author }) {
  const response = await fetch(`${POSTS_URL}?id=eq.${id}`, {
    method: 'PATCH',
    headers: headers({
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify({
      title,
      content,
      ...(author !== undefined ? { author } : {}),
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`PATCH posts falló (${response.status}): ${body}`)
  }

  const data = await response.json()
  return Array.isArray(data) ? data[0] : data
}

/** DELETE — eliminar post por id */
export async function deletePost(id) {
  const response = await fetch(`${POSTS_URL}?id=eq.${id}`, {
    method: 'DELETE',
    headers: headers({ Prefer: 'return=minimal' }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`DELETE posts falló (${response.status}): ${body}`)
  }
}
