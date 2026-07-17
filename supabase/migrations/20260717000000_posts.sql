-- Tabla posts + RLS (CRUD completo: select, insert, update, delete)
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

drop policy if exists "posts_update_anon" on public.posts;
create policy "posts_update_anon"
  on public.posts for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "posts_delete_anon" on public.posts;
create policy "posts_delete_anon"
  on public.posts for delete
  to anon, authenticated
  using (true);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
