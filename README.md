# Blog DevF — React + Supabase

Blog en producción con **CRUD de posts**, **auth email/password**, diseño **responsive** y deploy gratis.

| Requisito | Estado |
|-----------|--------|
| Blog funcional en producción | ✅ Vercel |
| CRUD posts (Supabase REST) | ✅ Create · Read · Update · Delete |
| Auth email/password | ✅ Supabase Auth |
| Responsive design | ✅ Mobile-first |
| README con instrucciones | ✅ Este archivo |
| Repo público en GitHub | ✅ (ver sección Deploy) |

---

## Stack

- **Front:** React 19 + Vite
- **API / DB:** Supabase (Postgres + PostgREST + Auth)
- **Hosting front:** Vercel (Hobby free)
- **IA opcional (local):** LM Studio

## Demo

| | Link |
|--|------|
| **App en producción** | https://blog-devf-supabase.vercel.app |
| **Repositorio (público)** | https://github.com/sasasamaes/blog-devf-supabase |

---

## Funcionalidades

### CRUD de posts

| Acción | Método REST | UI |
|--------|-------------|-----|
| Listar | `GET /rest/v1/posts` | Feed |
| Crear | `POST /rest/v1/posts` | Formulario “Nuevo post” |
| Editar | `PATCH /rest/v1/posts?id=eq.{id}` | Botón **Editar** |
| Eliminar | `DELETE /rest/v1/posts?id=eq.{id}` | Botón **Eliminar** |

### Auth email/password

- Registro e inicio de sesión con Supabase Auth
- Cerrar sesión
- Si hay sesión, el `author` del post es el email del usuario
- Sin sesión se puede leer y publicar como “Anónimo”

### Responsive

- Layout adaptable (móvil / tablet / desktop)
- Botones táctiles (≥ 44px)
- Tipografía con `clamp`, flex-wrap, badges y cards

---

## Setup local

### 1. Clonar

```bash
git clone https://github.com/sasasamaes/blog-devf-supabase.git
cd blog-devf-supabase
npm install
# o: git clone git@github.com:sasasamaes/blog-devf-supabase.git
```

### 2. Variables de entorno

```bash
cp .env.example .env
```

Edita `.env`:

```env
VITE_SUPABASE_URL=https://TU_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=tu_anon_key
```

> Nunca subas `.env` ni la `service_role` al repo.

### 3. Tabla en Supabase

SQL Editor → ejecuta el contenido de:

`supabase/migrations/20260717000000_posts.sql`

### 4. Auth

Supabase → **Authentication → Providers → Email** → Enabled.  
Para demos: desactiva *Confirm email* si no quieres validar correo.

### 5. Correr

```bash
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173).

---

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Desarrollo |
| `npm run build` | Build producción |
| `npm run preview` | Preview del build |
| `npm run lint` | Oxlint |

---

## Estructura

```
src/
├── api/postsApi.js          # CRUD REST
├── api/lmStudio.js          # IA local (opcional)
├── components/AuthForm.jsx  # Login / registro
├── components/AiAssistant.jsx
├── utils/supabase.js
├── App.jsx
├── App.css                  # Responsive
└── main.jsx
```

---

## Deploy a producción (gratis)

### Frontend → Vercel

```bash
npx vercel login
npx vercel env add VITE_SUPABASE_URL
npx vercel env add VITE_SUPABASE_PUBLISHABLE_KEY
npx vercel --prod
```

O: importar el repo en [vercel.com/new](https://vercel.com/new) y añadir las mismas env vars.

### Backend → Supabase Free

Ya está en la nube. No hace falta un server Express.

### Auth en producción

Supabase → **Authentication → URL Configuration**:

- **Site URL:** `https://tu-app.vercel.app`
- **Redirect URLs:** `https://tu-app.vercel.app/**`

---

## Entregar en Discord / Campus

Copia y pega:

```
📌 Blog DevF — React + Supabase

🔗 App:  https://blog-devf-supabase.vercel.app
📦 Repo: https://github.com/sasasamaes/blog-devf-supabase

✅ CRUD posts (Supabase REST: create, read, update, delete)
✅ Auth email/password (Supabase Auth)
✅ Responsive design
✅ README + deploy free (Vercel + Supabase Free)
```

---

## Licencia

Proyecto de práctica DevF. Solo usa keys **public** en el cliente.
