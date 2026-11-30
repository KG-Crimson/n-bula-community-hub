create table public.anuncios (
  id uuid primary key default gen_random_uuid(),
  tag text not null check (char_length(btrim(tag)) between 1 and 40),
  icon_name text not null default 'Megaphone',
  date date not null default current_date,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null check (char_length(btrim(body)) > 0),
  pinned boolean not null default false,
  link text check (link is null or link ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index anuncios_pinned_date_idx on public.anuncios (pinned desc, date desc);

create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'staff'
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to authenticated;

create function public.set_anuncios_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_anuncios_updated_at
  before update on public.anuncios
  for each row execute procedure public.set_anuncios_updated_at();

alter table public.anuncios enable row level security;

revoke all on table public.anuncios from anon, authenticated;
grant select on table public.anuncios to anon, authenticated;
grant insert, update, delete on table public.anuncios to authenticated;

create policy "Anyone can read announcements"
  on public.anuncios
  for select
  to anon, authenticated
  using (true);

create policy "Staff can manage announcements"
  on public.anuncios
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'anuncios'
    )
  then
    execute 'alter publication supabase_realtime add table public.anuncios';
  end if;
end;
$$;

insert into public.anuncios (tag, icon_name, date, title, body, pinned, link)
values
  (
    'IMPORTANTE',
    'Pin',
    '2026-12-21',
    'Comunicado oficial: De camino al torneo V8 Pokémon Sol y Luna',
    'Hola, muy buenas a todos los participantes. Ya estamos de camino al torneo V8, que se llevará a cabo en la región de Alola. Estén atentos a las dinámicas y actividades que comenzarán el 14 de diciembre para que puedan ganar su lugar en esta nueva aventura.',
    true,
    null
  ),
  (
    'IMPORTANTE',
    'Pin',
    '2026-07-12',
    'Comunicado oficial: Juego limpio en el torneo',
    'Hemos detectado trampas en participantes que han modificado habilidades, añadido movimientos ilegales en la ROM base o ignorado las reglas de captura de ruta. Se han analizado las ROMs una por una y sabemos quiénes son. Si has cometido alguna ilegalidad, abre un ticket de forma sincera para evitar la expulsión inmediata; solo se aplicará una advertencia y la retirada de la presente edición. Buscamos una competencia justa y honesta para todos.',
    true,
    null
  ),
  (
    'TIKTOK',
    'Users',
    '2026-06-03',
    'CUENTA DE TIKTOK OFICIAL',
    'Por fin después de tanto tiempo tenemos cuenta. Desde ahora, se subirán clips de los torneos, batallas, eventos etc. Quiénes tengan ideas para videos no duden en comentarlo, nos encantaría saberlo. ¡Vayan a seguirla! Enlace:',
    false,
    'https://www.tiktok.com/@servernebula'
  );
