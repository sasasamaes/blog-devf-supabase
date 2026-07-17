import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en .env'
  )
}

/** Cliente Supabase (auth + helpers). Las operaciones de posts usan REST en postsApi.js */
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export { SUPABASE_URL, SUPABASE_KEY }
