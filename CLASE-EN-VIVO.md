# Clase en vivo: Blog React + Supabase REST + LM Studio

Guía para el **instructor** (y alumnos).  
Indica **en qué orden** correr comandos, copiar archivos y configurar servicios.

| Símbolo | Significado |
|---------|-------------|
| ⌨️ **COMANDO** | Ejecutar en la terminal (alumnos copian y pegan) |
| 📄 **COPIAR ARCHIVO** | Crear/reemplazar el archivo con el contenido de esta guía o del repo de referencia |
| 🌐 **DASHBOARD** | Acción en el navegador (Supabase / Vercel / LM Studio) |
| ✅ **CHECK** | Pausa: todos deben ver lo mismo antes de seguir |
| 💬 **HABLAR** | Explicación corta (no copiar código) |

**Duración estimada:** 90–120 min (con recortes se puede en 75 min).

**Producto final:** app React que lista/crea/borra posts en Supabase y un asistente IA local con LM Studio.

---

## Antes de la clase (instructor, 15 min)

- [ ] Tener un proyecto Supabase Free listo (o crear uno en vivo en el Módulo 2).
- [ ] SQL de `posts` probado (sección Módulo 2).
- [ ] Repo de referencia o carpeta con archivos finales (para rescatar a quien se atrase).
- [ ] LM Studio instalado en tu máquina + un modelo pequeño ya descargado.
- [ ] Node.js 20+ y `npm` en la sala (o Codespaces).
- [ ] Proyectar terminal + navegador en dos paneles.

**Archivos del proyecto de referencia (orden de aparición en clase):**

```
src/utils/supabase.js
src/api/postsApi.js
src/App.jsx          (versión mínima primero)
src/App.css
src/index.css
src/components/AuthForm.jsx     (opcional / módulo extra)
src/api/lmStudio.js
src/components/AiAssistant.jsx
vite.config.js       (proxy LM Studio)
.env.example
```

---

# Módulo 0 — Setup del proyecto (10 min)

### 0.1 💬 HABLAR

Hoy no montamos Express. El **backend es Supabase** (Postgres + REST).  
El front es **React + Vite**. La IA es **LM Studio** en tu laptop.

### 0.2 ⌨️ COMANDO — crear app

```bash
npm create vite@latest blog-supabase -- --template react
cd blog-supabase
npm install
npm install @supabase/supabase-js
npm run dev
```

✅ **CHECK:** abrir `http://localhost:5173` y ver la plantilla de Vite.

> Si alguien falla en `create vite`, comparte un zip del scaffold vacío o clona el repo base.

### 0.3 ⌨️ COMANDO — carpetas

En otra terminal (mismo proyecto, con el dev server corriendo o sin él):

```bash
mkdir -p src/utils src/api src/components
```

### 0.4 📄 COPIAR — variables de entorno

Crear archivo **`.env`** en la raíz del proyecto (junto a `package.json`):

```env
VITE_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=tu_anon_o_publishable_key
VITE_LM_STUDIO_BASE_URL=/lm-studio/v1
VITE_LM_STUDIO_MODEL=local-model
```

Y **`.env.example`** (sin secrets reales) con los mismos nombres de variables.

💬 **HABLAR:** todo lo que empieza con `VITE_` es público en el bundle.  
Nunca pongas la `service_role` de Supabase aquí.

✅ **CHECK:** el archivo `.env` existe; aún puede tener placeholders.

---

# Módulo 1 — Conexión a Supabase (10 min)

### 1.1 🌐 DASHBOARD — Supabase

1. [https://supabase.com](https://supabase.com) → login.
2. **New project** (o abrir el del taller).
3. **Project Settings → API**:
   - copiar **Project URL**
   - copiar **anon public** / **publishable** key
4. Pegar en el `.env` de cada alumno.

### 1.2 📄 COPIAR ARCHIVO — `src/utils/supabase.js`

```js
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en .env'
  )
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
export { SUPABASE_URL, SUPABASE_KEY }
```

### 1.3 ⌨️ COMANDO — reiniciar Vite si ya estaba corriendo

Vite solo lee `.env` al arrancar:

```bash
# Ctrl+C en la terminal del dev server, luego:
npm run dev
```

✅ **CHECK:** la app sigue cargando (aún no usa Supabase en la UI).

---

# Módulo 2 — Tabla `posts` + RLS (15 min)

### 2.1 💬 HABLAR

PostgREST expone cada tabla como:

```
GET/POST/DELETE  {URL}/rest/v1/posts
```

Necesitamos la tabla y **políticas RLS** (si RLS está on y no hay policies → 0 filas o error).

### 2.2 🌐 DASHBOARD — SQL Editor

Supabase → **SQL Editor** → New query → pegar y **Run**:

```sql
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  title text not null,
  content text not null,
  author text default 'Anónimo',
  created_at timestamptz default now()
);

alter table public.posts enable row level security;

drop policy if exists "posts_select_public" on public.posts;
create policy "posts_select_public"
  on public.posts for select
  to anon, authenticated
  using (true);

drop policy if exists "posts_insert_anon" on public.posts;
create policy "posts_insert_anon"
  on public.posts for insert
  to anon, authenticated
  with check (true);

drop policy if exists "posts_delete_anon" on public.posts;
create policy "posts_delete_anon"
  on public.posts for delete
  to anon, authenticated
  using (true);

create index if not exists posts_created_at_idx
  on public.posts (created_at desc);
```

### 2.3 ✅ CHECK — Table Editor

**Table Editor → posts** → Insert manual de una fila de prueba  
(`title`: `Hola clase`, `content`: `Primer post`).

### 2.4 ⌨️ COMANDO — probar REST con curl (opcional, instructor)

```bash
# Reemplaza URL y KEY
curl -s "https://TU_REF.supabase.co/rest/v1/posts?select=*" \
  -H "apikey: TU_KEY" \
  -H "Authorization: Bearer TU_KEY"
```

Debe devolver un JSON array con el post.

💬 **HABLAR:** headers `apikey` + `Authorization: Bearer` son obligatorios en PostgREST.

---

# Módulo 3 — API REST en el front (15 min)

### 3.1 📄 COPIAR ARCHIVO — `src/api/postsApi.js`

```js
/**
 * Posts API — Supabase REST (PostgREST)
 * GET / POST / DELETE  →  /rest/v1/posts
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
```

### 3.2 💬 HABLAR — puntos clave

| Método | URL / detalle |
|--------|----------------|
| GET | `?select=*&order=created_at.desc` |
| POST | body JSON + `Prefer: return=representation` (devuelve la fila) |
| DELETE | filtro PostgREST: `?id=eq.3` |

No usamos un backend Node: el browser habla **directo** con Supabase (protegido por RLS + anon key).

✅ **CHECK:** archivo guardado, sin errores rojos del linter por imports rotos (App aún no lo usa).

---

# Módulo 4 — UI: listar, crear, borrar (20 min)

### 4.1 📄 COPIAR ARCHIVO — `src/App.jsx` (versión sin auth ni IA)

> Copia **completa** de este bloque (reemplaza el App.jsx de Vite).

```jsx
import { useState, useEffect, useCallback } from 'react'
import { getPosts, createPost, deletePost } from './api/postsApi'
import './App.css'

export default function App() {
  const [posts, setPosts] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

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
  }, [loadPosts])

  async function handleCreate(e) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      const created = await createPost({
        title: title.trim(),
        content: content.trim(),
        author: 'Anónimo',
      })
      setPosts((prev) => [created, ...prev])
      setTitle('')
      setContent('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('¿Eliminar este post?')) return
    setError(null)
    try {
      await deletePost(id)
      setPosts((prev) => prev.filter((p) => p.id !== id))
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
        <h1>Blog DevF</h1>
        <p className="subtitle">Posts con Supabase REST API</p>
      </header>

      <section className="compose">
        <h2>Nuevo post</h2>
        <form onSubmit={handleCreate} className="compose-form">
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
              rows={4}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Publicando…' : 'Publicar'}
          </button>
        </form>
      </section>

      {error && <p className="msg msg-error banner">{error}</p>}

      <section className="feed">
        <div className="feed-head">
          <h2>Posts</h2>
          <button type="button" className="btn btn-ghost" onClick={loadPosts}>
            Actualizar
          </button>
        </div>

        {loading && <p className="muted">Cargando…</p>}
        {!loading && posts.length === 0 && (
          <p className="muted">No hay posts todavía.</p>
        )}

        <ul className="post-list">
          {posts.map((post) => (
            <li key={post.id} className="post-card">
              <div className="post-card__head">
                <h3>{post.title}</h3>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDelete(post.id)}
                >
                  Eliminar
                </button>
              </div>
              <p className="post-content">{post.content}</p>
              <footer className="post-meta">
                <span>{post.author || 'Anónimo'}</span>
                <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
              </footer>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
```

### 4.2 📄 COPIAR ARCHIVO — estilos

**Opción A (rápida):** copiar del repo de referencia:

- `src/App.css`
- `src/index.css`

**Opción B (mínima en clase):** si no hay tiempo de CSS completo, deja estilos mínimos en `App.css`:

```css
.app { max-width: 720px; margin: 0 auto; padding: 24px; font-family: system-ui, sans-serif; }
.header h1 { margin-bottom: 4px; }
.subtitle { color: #666; margin-top: 0; }
.compose, .post-card { border: 1px solid #ddd; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
.compose-form { display: flex; flex-direction: column; gap: 10px; }
.compose-form input, .compose-form textarea { padding: 8px; font: inherit; }
.btn { padding: 8px 14px; border-radius: 8px; border: 1px solid #ccc; cursor: pointer; font: inherit; }
.btn-primary { background: #7c3aed; color: #fff; border-color: #7c3aed; }
.btn-danger { color: #b91c1c; background: transparent; }
.post-list { list-style: none; padding: 0; }
.post-card__head { display: flex; justify-content: space-between; gap: 8px; }
.post-content { white-space: pre-wrap; }
.post-meta { display: flex; justify-content: space-between; font-size: 0.85rem; color: #666; }
.msg-error { color: #b91c1c; }
.banner { padding: 8px; background: #fee2e2; border-radius: 8px; }
.feed-head { display: flex; justify-content: space-between; align-items: center; }
```

Y en `index.css` deja solo:

```css
body { margin: 0; background: #faf9f7; }
```

### 4.3 ✅ CHECK — demo en vivo (punto de control principal)

1. Recargar `localhost:5173`.
2. Debe verse el post de prueba del SQL.
3. **Publicar** un post nuevo → aparece arriba.
4. **Eliminar** → desaparece.
5. Abrir Table Editor en Supabase y confirmar.

Si falla:

| Error | Causa típica |
|-------|----------------|
| `Failed to fetch` | URL mal copiada / sin internet |
| 401 | key incorrecta |
| Array vacío siempre | RLS sin policy de SELECT |
| POST 401/403 | policy INSERT |
| Variables `undefined` | no reiniciaron Vite tras crear `.env` |

---

# Módulo 5 — Auth email opcional (10–15 min)

> **Recortable:** si vas corto de tiempo, salta al Módulo 6 y deja Auth de tarea.

### 5.1 🌐 DASHBOARD

Supabase → **Authentication → Providers → Email** → Enabled.  
Para la clase: desactivar *Confirm email* si no quieres ir al correo.

### 5.2 📄 COPIAR ARCHIVO — `src/components/AuthForm.jsx`

Copiar del **repo de referencia** (archivo completo):

`src/components/AuthForm.jsx`

### 5.3 📄 EDITAR — `src/App.jsx`

Añadir imports y estado de sesión (resumen de cambios):

1. Imports:

```jsx
import { supabase } from './utils/supabase'
import AuthForm from './components/AuthForm'
```

2. Estado: `const [user, setUser] = useState(null)`

3. En el `useEffect` (después de `loadPosts()`):

```jsx
supabase.auth.getSession().then(({ data: { session } }) => {
  setUser(session?.user ?? null)
})
const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
  setUser(session?.user ?? null)
})
return () => subscription.unsubscribe()
```

4. En `handleCreate`, author:

```jsx
const author = user?.email ?? 'Anónimo'
```

5. En el JSX, debajo del header:

```jsx
<AuthForm user={user} onAuthChange={setUser} />
```

### 5.4 ✅ CHECK

Registro + login; publicar y ver el email como `author`.

---

# Módulo 6 — IA con LM Studio (20 min)

### 6.1 💬 HABLAR

LM Studio expone una API **compatible con OpenAI** en `http://localhost:1234/v1`.  
El front llama a `chat/completions`; las respuestas pueden **rellenar el formulario** y luego se publican a Supabase.

```
React → proxy Vite /lm-studio → LM Studio :1234
              ↓
        onApplyDraft → form → createPost → Supabase
```

### 6.2 🌐 DASHBOARD / App de escritorio — LM Studio

1. Abrir **LM Studio**.
2. Descargar un modelo pequeño (si no hay).
3. Cargarlo.
4. **Developer → Start Server** → puerto **1234**.

### 6.3 📄 COPIAR ARCHIVO — proxy en `vite.config.js`

Reemplazar por:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/lm-studio': {
        target: 'http://127.0.0.1:1234',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/lm-studio/, ''),
      },
    },
  },
})
```

### 6.4 ⌨️ COMANDO — reiniciar Vite

```bash
# Ctrl+C
npm run dev
```

### 6.5 📄 COPIAR ARCHIVO — en este orden

1. `src/api/lmStudio.js` ← del repo de referencia  
2. `src/components/AiAssistant.jsx` ← del repo de referencia  

### 6.6 📄 EDITAR — `src/App.jsx` (enganchar IA)

1. Import:

```jsx
import AiAssistant from './components/AiAssistant'
```

2. Función:

```jsx
function applyAiDraft({ title: t, content: c }) {
  if (t) setTitle(t)
  if (c) setContent(c)
  document.querySelector('.compose')?.scrollIntoView({ behavior: 'smooth' })
}
```

3. Debajo del bloque `compose` (formulario):

```jsx
<AiAssistant
  title={title}
  content={content}
  posts={posts}
  onApplyDraft={applyAiDraft}
/>
```

4. (Opcional) estilos del panel AI: copiar secciones `.ai-panel` de `App.css` del repo.

### 6.7 ✅ CHECK

1. Badge del asistente: **Online · &lt;modelo&gt;**.
2. Clic en **Idea de post** → se rellenan título y contenido.
3. **Publicar** → el post aparece en Supabase.

Si Offline: el server de LM Studio no está en 1234, o no reiniciaron Vite tras el proxy.

---

# Módulo 7 — Deploy gratis (15 min, opcional al final)

### 7.1 💬 HABLAR

| Capa | Free |
|------|------|
| Front | Vercel Hobby |
| API/DB | Supabase Free |
| IA local | Solo en tu PC (no en Vercel) |

### 7.2 ⌨️ COMANDO — Git

```bash
# Asegúrate de que .env está en .gitignore
echo -e "\n.env\n.env.local" >> .gitignore

git init
git add .
git commit -m "Blog React + Supabase + LM Studio"
# crear repo en GitHub y:
# git remote add origin https://github.com/USER/REPO.git
# git branch -M main
# git push -u origin main
```

### 7.3 🌐 DASHBOARD — Vercel

1. [vercel.com/new](https://vercel.com/new) → Import repo.
2. Framework: **Vite**, output: `dist`.
3. Environment variables:

| Name | Value |
|------|--------|
| `VITE_SUPABASE_URL` | `https://....supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | key pública |

4. Deploy.
5. Probar create/delete en la URL `*.vercel.app`.

💬 **HABLAR:** en Vercel el asistente LM Studio estará **Offline** (localhost no es tu laptop). Los posts sí funcionan.

### 7.4 ⌨️ COMANDO — alternativa CLI

```bash
npx vercel login
npx vercel env add VITE_SUPABASE_URL
npx vercel env add VITE_SUPABASE_PUBLISHABLE_KEY
npx vercel --prod
```

---

# Orden maestro (cheat sheet para proyectar)

```
1.  ⌨️  npm create vite + npm i @supabase/supabase-js
2.  ⌨️  mkdir src/utils src/api src/components
3.  📄  .env  (+ reiniciar Vite)
4.  🌐  Supabase: proyecto + keys
5.  📄  src/utils/supabase.js
6.  🌐  SQL: tabla posts + RLS
7.  📄  src/api/postsApi.js
8.  📄  src/App.jsx (CRUD) + CSS
9.  ✅  demo GET/POST/DELETE
10. 📄  AuthForm + wire App          [opcional]
11. 🌐  LM Studio Start Server
12. 📄  vite.config.js proxy
13. 📄  lmStudio.js → AiAssistant.jsx → wire App
14. ✅  generar post con IA y publicar
15. 🌐  Vercel env + deploy          [opcional]
```

---

# Si un alumno se atrasa (plan de rescate)

| Momento | Qué darle |
|---------|-----------|
| Tras Módulo 0 | Zip del scaffold + `.env.example` |
| Tras Módulo 3 | Carpeta `src/utils` + `src/api/postsApi.js` |
| Tras Módulo 4 | `App.jsx` + CSS listos (CRUD completo) |
| Módulo 6 | Solo copiar `lmStudio.js` + `AiAssistant.jsx` + 5 líneas en App |

**Regla de la clase:** nadie se queda; se copia el archivo del instructor y se sigue el concepto.

---

# Checklist final del alumno

- [ ] `.env` con URL y key de Supabase  
- [ ] Tabla `posts` con RLS  
- [ ] Ve posts, crea y borra desde la UI  
- [ ] (Opcional) login email  
- [ ] (Opcional) LM Studio Online y rellena el form  
- [ ] (Opcional) app en Vercel  

---

# Recursos

| Recurso | URL / path |
|---------|------------|
| Supabase docs REST | https://supabase.com/docs/guides/api |
| LM Studio | https://lmstudio.ai |
| Vercel | https://vercel.com |
| README deploy | `README.md` en este repo |
| SQL migración | `supabase/migrations/20260717000000_posts.sql` |
| Código final | carpeta `src/` de este proyecto |

---

# Tiempo sugerido por módulo

| Módulo | Min | ¿Obligatorio? |
|--------|-----|----------------|
| 0 Setup Vite | 10 | Sí |
| 1 Cliente Supabase | 10 | Sí |
| 2 Tabla + RLS | 15 | Sí |
| 3 postsApi REST | 15 | Sí |
| 4 UI CRUD | 20 | Sí |
| 5 Auth | 10–15 | No |
| 6 LM Studio | 20 | Recomendado |
| 7 Vercel | 15 | No |

**Mínimo viable de clase (≈70 min):** módulos 0 → 4.  
**Clase completa con wow-factor (≈110 min):** 0 → 4 + 6.  
**Con auth y deploy:** sumar 5 y 7.
