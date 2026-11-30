create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  artist text not null check (char_length(btrim(artist)) between 1 and 80),
  image_url text check (
    image_url is null or image_url ~* '^(https?://|/images/)'
  ),
  gradient text,
  tall boolean not null default false,
  likes integer not null default 0 check (likes >= 0),
  order_index integer not null default 0 check (order_index >= 0),
  approved boolean not null default false,
  submitted_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (image_url is not null or gradient is not null)
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artworks',
  'artworks',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can read artwork uploads" on storage.objects;
drop policy if exists "Users can upload artwork files" on storage.objects;
drop policy if exists "Users can delete their artwork uploads" on storage.objects;
drop policy if exists "Staff can manage artwork uploads" on storage.objects;

create policy "Anyone can read artwork uploads"
  on storage.objects for select
  using (bucket_id = 'artworks');

create policy "Users can upload artwork files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'artworks'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_staff()
    )
  );

create policy "Users can delete their artwork uploads"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'artworks'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_staff()
    )
  );

create policy "Staff can manage artwork uploads"
  on storage.objects for all to authenticated
  using (bucket_id = 'artworks' and public.is_staff())
  with check (bucket_id = 'artworks' and public.is_staff());

alter table public.artworks
  add column if not exists likes integer not null default 0,
  add column if not exists order_index integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'artworks_submission_image_url_check'
      and conrelid = 'public.artworks'::regclass
  ) then
    alter table public.artworks
      add constraint artworks_submission_image_url_check
      check (image_url is null or image_url ~* '^(https?://|/images/)') not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'artworks_image_or_gradient_check'
      and conrelid = 'public.artworks'::regclass
  ) then
    alter table public.artworks
      add constraint artworks_image_or_gradient_check
      check (image_url is not null or gradient is not null) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'artworks_likes_nonnegative_check'
      and conrelid = 'public.artworks'::regclass
  ) then
    alter table public.artworks
      add constraint artworks_likes_nonnegative_check check (likes >= 0) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'artworks_order_nonnegative_check'
      and conrelid = 'public.artworks'::regclass
  ) then
    alter table public.artworks
      add constraint artworks_order_nonnegative_check check (order_index >= 0) not valid;
  end if;
end;
$$;

create index if not exists artworks_approved_order_idx
  on public.artworks (approved, order_index, created_at desc);
create index if not exists artworks_submitter_created_idx
  on public.artworks (submitted_by, created_at desc);

drop trigger if exists set_artworks_updated_at on public.artworks;
create trigger set_artworks_updated_at
  before update on public.artworks
  for each row execute procedure public.set_phase_three_updated_at();

alter table public.artworks enable row level security;

revoke all on table public.artworks from anon, authenticated;
grant select on table public.artworks to anon, authenticated;
grant insert, update, delete on table public.artworks to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'artworks'
  loop
    execute format('drop policy %I on public.artworks', existing_policy.policyname);
  end loop;
end;
$$;

create policy "Anyone can read approved artworks"
  on public.artworks for select to anon, authenticated
  using (approved);

create policy "Submitters can read their own artworks"
  on public.artworks for select to authenticated
  using ((select auth.uid())::text = submitted_by::text);

create policy "Users can submit pending artworks"
  on public.artworks for insert to authenticated
  with check (
    (select auth.uid())::text = submitted_by::text
    and not approved
    and char_length(btrim(title)) between 1 and 120
    and char_length(btrim(artist)) between 1 and 80
    and image_url ~* '^https://'
    and gradient is null
    and likes = 0
    and order_index = 0
  );

create policy "Users can delete their own pending artworks"
  on public.artworks for delete to authenticated
  using ((select auth.uid())::text = submitted_by::text and not approved);

create policy "Staff can manage artworks"
  on public.artworks for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

with seed(title, artist, image_url, tall, likes, order_index) as (
  values
  ('EXPULSADO.', '@parce', '/images/artwork-expulsado.svg', true, 512, 0),
  ('Amor Greninja', '@parce', '/images/artwork-greninja.svg', true, 342, 1),
  ('¡Obedezcan!', '@parce', '/images/artwork-obedezcan.svg', false, 289, 2),
  ('La Funa a SOFF', '@parce', '/images/artwork-funa.svg', false, 415, 3),
  ('Komala dormilón', '@pnwims', '/images/artwork-komala.svg', false, 234, 4),
  ('Charizard flamígero', '@pnwims', '/images/artwork-charizard.svg', false, 398, 5),
  ('Hex Maniac', '@pnwims', '/images/artwork-hex.svg', true, 356, 6),
  ('Koraidon shiny', '@pnwims', '/images/artwork-koraidon.svg', true, 412, 7),
  ('Juegan con las patas', '@andueza', '/images/artwork-patas.svg', false, 187, 8),
  ('Tan malos van a ser', '@andueza', '/images/artwork-malos.svg', false, 205, 9),
  ('Soff, la mejor entrenadora', '@andueza', '/images/artwork-soff.svg', false, 268, 10)
)
update public.artworks as artwork
set tall = seed.tall,
    likes = seed.likes,
    order_index = seed.order_index,
    approved = true
from seed
where artwork.title = seed.title
  and artwork.artist = seed.artist
  and artwork.image_url = seed.image_url
  and artwork.submitted_by is null;

insert into public.artworks (
  title, artist, image_url, tall, likes, order_index, approved
)
select seed.title, seed.artist, seed.image_url, seed.tall, seed.likes, seed.order_index, true
from (values
  ('EXPULSADO.', '@parce', '/images/artwork-expulsado.svg', true, 512, 0),
  ('Amor Greninja', '@parce', '/images/artwork-greninja.svg', true, 342, 1),
  ('¡Obedezcan!', '@parce', '/images/artwork-obedezcan.svg', false, 289, 2),
  ('La Funa a SOFF', '@parce', '/images/artwork-funa.svg', false, 415, 3),
  ('Komala dormilón', '@pnwims', '/images/artwork-komala.svg', false, 234, 4),
  ('Charizard flamígero', '@pnwims', '/images/artwork-charizard.svg', false, 398, 5),
  ('Hex Maniac', '@pnwims', '/images/artwork-hex.svg', true, 356, 6),
  ('Koraidon shiny', '@pnwims', '/images/artwork-koraidon.svg', true, 412, 7),
  ('Juegan con las patas', '@andueza', '/images/artwork-patas.svg', false, 187, 8),
  ('Tan malos van a ser', '@andueza', '/images/artwork-malos.svg', false, 205, 9),
  ('Soff, la mejor entrenadora', '@andueza', '/images/artwork-soff.svg', false, 268, 10)
) as seed(title, artist, image_url, tall, likes, order_index)
where not exists (
  select 1
  from public.artworks as existing
  where existing.title = seed.title
    and existing.artist = seed.artist
    and existing.approved
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'artworks'
    ) then
    alter publication supabase_realtime add table public.artworks;
  end if;
end;
$$;
