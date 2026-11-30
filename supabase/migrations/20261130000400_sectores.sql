create table public.sectors (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color text not null default '#8B5CF6'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, name)
);

create table public.sector_participants (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  sector_id uuid not null
    references public.sectors (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  code text not null check (char_length(btrim(code)) between 1 and 30),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  slot integer not null check (slot between 1 and 20),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (sector_id, code),
  unique (sector_id, slot)
);

create unique index sector_participants_tournament_profile_idx
  on public.sector_participants (tournament_id, profile_id)
  where profile_id is not null;
create index sector_participants_sector_order_idx
  on public.sector_participants (sector_id, order_index);

create table public.sector_standings (
  id uuid primary key default gen_random_uuid(),
  sector_id uuid not null unique
    references public.sectors (id) on delete cascade,
  points numeric(10, 2) not null default 0,
  updated_at timestamptz not null default now()
);

create table public.sector_championship_items (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  category text not null
    check (category in ('scoring', 'mission', 'collaboration', 'recognition', 'reward')),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (description is null or char_length(description) <= 1000),
  points text check (points is null or char_length(points) <= 40),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  check (category <> 'scoring' or points is not null),
  unique (tournament_id, category, order_index)
);

create index sectors_tournament_order_idx
  on public.sectors (tournament_id, order_index);

create function public.guard_sector_participant()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  expected_tournament_id uuid;
  participant_count integer;
begin
  select s.tournament_id
  into expected_tournament_id
  from public.sectors as s
  where s.id = new.sector_id
  for update;

  if not found then
    raise exception 'No se encontró el sector seleccionado.';
  end if;

  if new.tournament_id <> expected_tournament_id then
    raise exception 'El torneo no corresponde al sector seleccionado.';
  end if;

  select count(*)
  into participant_count
  from public.sector_participants as sp
  where sp.sector_id = new.sector_id
    and sp.id <> new.id;

  if participant_count >= 20 then
    raise exception 'Cada sector puede tener un máximo de 20 participantes.';
  end if;

  return new;
end;
$$;

create trigger guard_sector_participant
  before insert or update of tournament_id, sector_id on public.sector_participants
  for each row execute procedure public.guard_sector_participant();

create function public.set_sector_standing_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_sector_standing_updated_at
  before update on public.sector_standings
  for each row execute procedure public.set_sector_standing_updated_at();

create function public.sync_tournament_champion_sector()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.tournaments
    set champion_sector = null
    where id = old.tournament_id and champion_sector = old.name;
    return old;
  end if;

  if old.name is distinct from new.name then
    update public.tournaments
    set champion_sector = new.name
    where id = new.tournament_id and champion_sector = old.name;
  end if;
  return new;
end;
$$;

create trigger sync_tournament_champion_sector_name
  after update of name on public.sectors
  for each row execute procedure public.sync_tournament_champion_sector();

create trigger sync_tournament_champion_sector_delete
  after delete on public.sectors
  for each row execute procedure public.sync_tournament_champion_sector();

create function public.list_sector_profiles()
returns table (id uuid, username text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Solo el staff puede consultar los perfiles para asignar sectores.'
      using errcode = '42501';
  end if;

  return query
  select p.id, p.username
  from public.profiles as p
  where p.role = 'pokenauta'::public.user_role
  order by lower(p.username);
end;
$$;

revoke all on function public.list_sector_profiles() from public, anon;
grant execute on function public.list_sector_profiles() to authenticated;

alter table public.sectors enable row level security;
alter table public.sector_participants enable row level security;
alter table public.sector_standings enable row level security;
alter table public.sector_championship_items enable row level security;

revoke all on table public.sectors, public.sector_participants,
  public.sector_standings, public.sector_championship_items from anon, authenticated;
grant select on table public.sectors, public.sector_participants,
  public.sector_standings, public.sector_championship_items to anon, authenticated;
grant insert, update, delete on table public.sectors, public.sector_participants,
  public.sector_standings, public.sector_championship_items to authenticated;

create policy "Anyone can read sectors"
  on public.sectors for select to anon, authenticated using (true);
create policy "Staff can manage sectors"
  on public.sectors for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read sector participants"
  on public.sector_participants for select to anon, authenticated using (true);
create policy "Staff can manage sector participants"
  on public.sector_participants for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read sector standings"
  on public.sector_standings for select to anon, authenticated using (true);
create policy "Staff can manage sector standings"
  on public.sector_standings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read sector championship items"
  on public.sector_championship_items for select to anon, authenticated using (true);
create policy "Staff can manage sector championship items"
  on public.sector_championship_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

insert into public.sectors (tournament_id, name, color, order_index)
select t.id, seed.name, seed.color, seed.order_index
from public.tournaments as t
join (values
  ('V6', 'Orbita', '#8B5CF6', 0),
  ('V6', 'Cometa', '#EAB308', 1),
  ('V6', 'Eclipse', '#0EA5E9', 2),
  ('V6', 'Vortice', '#EC4899', 3),
  ('V7', 'Zero', '#64748B', 0),
  ('V7', 'Cénit', '#F97316', 1),
  ('V7', 'Origen', '#22C55E', 2),
  ('V7', 'Abismo', '#A855F7', 3),
  ('V8', 'Arkan', '#8B5CF6', 0),
  ('V8', 'Nexum', '#06B6D4', 1),
  ('V8', 'Galax', '#F97316', 2),
  ('V8', 'Xenon', '#EC4899', 3)
) as seed(volume, name, color, order_index) on seed.volume = t.volume
on conflict (tournament_id, name) do nothing;

with seed(volume, sector_name, participants, sector_order) as (
  values
  ('V6', 'Orbita', '[{"code":"A-01","name":"Eddo","order_index":0},{"code":"A-02","name":"Santi","order_index":1},{"code":"A-03","name":"Joacoyts","order_index":2},{"code":"A-04","name":"Alexis","order_index":3},{"code":"A-05","name":"Apocalypse","order_index":4},{"code":"A-06","name":"Patricio","order_index":5},{"code":"A-07","name":"Just_tkz","order_index":6},{"code":"A-08","name":"Dante","order_index":7},{"code":"A-09","name":"Banixo","order_index":8},{"code":"A-10","name":"Xzel","order_index":9},{"code":"A-11","name":"Fher-mrtz","order_index":10},{"code":"A-12","name":"Yoni","order_index":11},{"code":"A-13","name":"Noa","order_index":12},{"code":"A-14","name":"Uyitooo","order_index":13},{"code":"A-15","name":"Valusd","order_index":14},{"code":"A-16","name":"Papito","order_index":15},{"code":"A-17","name":"Yan","order_index":16},{"code":"A-18","name":"Metal","order_index":17},{"code":"A-19","name":"Gokugod","order_index":18},{"code":"A-20","name":"Lanfier","order_index":19}]'::jsonb, 0),
  ('V6', 'Cometa', '[{"code":"B-01","name":"Atomic03","order_index":0},{"code":"B-02","name":"Southmario","order_index":1},{"code":"B-03","name":"Cacatua Carmesi (Dani)","order_index":2},{"code":"B-04","name":"Crimson","order_index":3},{"code":"B-05","name":"Vestaiden","order_index":4},{"code":"B-06","name":"Emi","order_index":5},{"code":"B-07","name":"Brunensher","order_index":6},{"code":"B-08","name":"wolf...","order_index":7},{"code":"B-09","name":"Cooler","order_index":8},{"code":"B-10","name":"val","order_index":9},{"code":"B-11","name":"Niconi1451","order_index":10},{"code":"B-12","name":"Mr. Dino","order_index":11},{"code":"B-13","name":"nico","order_index":12},{"code":"B-14","name":"Topo_Miope","order_index":13},{"code":"B-15","name":"Adri","order_index":14},{"code":"B-16","name":"JoseEduby02","order_index":15},{"code":"B-17","name":"Pokenobots","order_index":16},{"code":"B-18","name":"Tiosanto","order_index":17},{"code":"B-19","name":"Bigcy","order_index":18},{"code":"B-20","name":"\u0d9eRudy","order_index":19}]'::jsonb, 1),
  ('V6', 'Eclipse', '[{"code":"C-01","name":"Soff","order_index":0},{"code":"C-02","name":"Clover","order_index":1},{"code":"C-03","name":"Angel","order_index":2},{"code":"C-04","name":"Ral","order_index":3},{"code":"C-05","name":"Markumics","order_index":4},{"code":"C-06","name":"Bryan13","order_index":5},{"code":"C-07","name":"Aroyuuki","order_index":6},{"code":"C-08","name":"Kiiri","order_index":7},{"code":"C-09","name":"Cris011","order_index":8},{"code":"C-10","name":"Andueza","order_index":9},{"code":"C-11","name":"Sebax","order_index":10},{"code":"C-12","name":"Nikolas","order_index":11},{"code":"C-13","name":"Carckack","order_index":12},{"code":"C-14","name":"Nepherite","order_index":13},{"code":"C-15","name":"Timy","order_index":14},{"code":"C-16","name":"Malevolo","order_index":15},{"code":"C-17","name":"Mr.molla","order_index":16},{"code":"C-18","name":"Daren","order_index":17},{"code":"C-19","name":"Hex","order_index":18},{"code":"C-20","name":"Tezcat","order_index":19}]'::jsonb, 2),
  ('V6', 'Vortice', '[{"code":"D-01","name":"Heartless","order_index":0},{"code":"D-02","name":"Zihul","order_index":1},{"code":"D-03","name":"Sir Patho","order_index":2},{"code":"D-04","name":"NecroxHD","order_index":3},{"code":"D-05","name":"Brix","order_index":4},{"code":"D-06","name":"Yoru","order_index":5},{"code":"D-07","name":"Jynloas","order_index":6},{"code":"D-08","name":"Bullet","order_index":7},{"code":"D-09","name":"Alastor","order_index":8},{"code":"D-10","name":"El Stefano Pe","order_index":9},{"code":"D-11","name":"Easysergio","order_index":10},{"code":"D-12","name":"Yomi","order_index":11},{"code":"D-13","name":"Josema","order_index":12},{"code":"D-14","name":"Desca","order_index":13},{"code":"D-15","name":"Ryutatsu","order_index":14},{"code":"D-16","name":"Chrismolli","order_index":15},{"code":"D-17","name":"Zanenuss","order_index":16},{"code":"D-18","name":"Miqui","order_index":17},{"code":"D-19","name":"Rodry","order_index":18},{"code":"D-20","name":"Parce","order_index":19}]'::jsonb, 3),
  ('V7', 'Zero', '[{"code":"Z-01","name":"zihul","order_index":0},{"code":"Z-02","name":"rudy","order_index":1},{"code":"Z-03","name":"zanenuss","order_index":2},{"code":"Z-04","name":"just","order_index":3},{"code":"Z-05","name":"patricio","order_index":4},{"code":"Z-06","name":"timy","order_index":5},{"code":"Z-07","name":"soff","order_index":6},{"code":"Z-08","name":"yomi","order_index":7},{"code":"Z-09","name":"dani","order_index":8},{"code":"Z-10","name":"brix","order_index":9},{"code":"Z-11","name":"sir patho","order_index":10},{"code":"Z-12","name":"crimson","order_index":11},{"code":"Z-13","name":"daren","order_index":12},{"code":"Z-14","name":"adr1","order_index":13},{"code":"Z-15","name":"griffith","order_index":14},{"code":"Z-16","name":"parce","order_index":15},{"code":"Z-17","name":"ryutatsu","order_index":16},{"code":"Z-18","name":"osamabin tonto","order_index":17},{"code":"Z-19","name":"sebax","order_index":18},{"code":"Z-20","name":"apocalypsefalso","order_index":19}]'::jsonb, 0),
  ('V7', 'Cénit', '[{"code":"C-01","name":"JOSEMA","order_index":0},{"code":"C-02","name":"JYNLOAS","order_index":1},{"code":"C-03","name":"VALUSD","order_index":2},{"code":"C-04","name":"ALEXIS","order_index":3},{"code":"C-05","name":"YORU","order_index":4},{"code":"C-06","name":"DUQUE","order_index":5},{"code":"C-07","name":"EASYSERGIO","order_index":6},{"code":"C-08","name":"CARRERA","order_index":7},{"code":"C-09","name":"COOLER","order_index":8},{"code":"C-10","name":"ALASTOR","order_index":9},{"code":"C-11","name":"SHIMIGO","order_index":10},{"code":"C-12","name":"SOUL","order_index":11},{"code":"C-13","name":"DERIUR","order_index":12},{"code":"C-14","name":"MAXIMO","order_index":13},{"code":"C-15","name":"MARKUMICS","order_index":14},{"code":"C-16","name":"THEROBERT","order_index":15},{"code":"C-17","name":"ALEE","order_index":16},{"code":"C-18","name":"YOYOWAAIMO","order_index":17},{"code":"C-19","name":"POKEFAN","order_index":18},{"code":"C-20","name":"JOSK","order_index":19}]'::jsonb, 1),
  ('V7', 'Origen', '[{"code":"O-01","name":"Uyitooo","order_index":0},{"code":"O-02","name":"Lanfirer","order_index":1},{"code":"O-03","name":"Xzel","order_index":2},{"code":"O-04","name":"Luxoportuano","order_index":3},{"code":"O-05","name":"Desca","order_index":4},{"code":"O-06","name":"Bryan13","order_index":5},{"code":"O-07","name":"Civ","order_index":6},{"code":"O-08","name":"SirSkeleton","order_index":7},{"code":"O-09","name":"Angel","order_index":8},{"code":"O-10","name":"LuckyGap","order_index":9},{"code":"O-11","name":"Atomic03","order_index":10},{"code":"O-12","name":"PadLauncher","order_index":11},{"code":"O-13","name":"Frionixo","order_index":12},{"code":"O-14","name":"Stefano","order_index":13},{"code":"O-15","name":"Val","order_index":14},{"code":"O-16","name":"Yoni","order_index":15},{"code":"O-17","name":"Wolf","order_index":16},{"code":"O-18","name":"Darex","order_index":17},{"code":"O-19","name":"Necrox","order_index":18},{"code":"O-20","name":"Hex","order_index":19}]'::jsonb, 2),
  ('V7', 'Abismo', '[{"code":"A-01","name":"TEZCAT","order_index":0},{"code":"A-02","name":"NIKOLAS","order_index":1},{"code":"A-03","name":"HEARTLESS","order_index":2},{"code":"A-04","name":"SOUTHSEBASS","order_index":3},{"code":"A-05","name":"FHER","order_index":4},{"code":"A-06","name":"CLOVER","order_index":5},{"code":"A-07","name":"JOSEEDUBY","order_index":6},{"code":"A-08","name":"NICO","order_index":7},{"code":"A-09","name":"SOUTHTOTO","order_index":8},{"code":"A-10","name":"YAN","order_index":9},{"code":"A-11","name":"AROYUUKI","order_index":10},{"code":"A-12","name":"KIIRI","order_index":11},{"code":"A-13","name":"DARK REVIVAL","order_index":12},{"code":"A-14","name":"GERCK","order_index":13},{"code":"A-15","name":"RIZZO","order_index":14},{"code":"A-16","name":"METAL","order_index":15},{"code":"A-17","name":"DANTE","order_index":16},{"code":"A-18","name":"EDDO","order_index":17},{"code":"A-19","name":"LIZU","order_index":18},{"code":"A-20","name":"SHARKOT25","order_index":19}]'::jsonb, 3)
), expanded as (
  select s.volume, s.sector_name, participant.code,
    participant.name, participant.order_index
  from seed as s
  cross join lateral jsonb_to_recordset(s.participants)
    as participant(code text, name text, order_index integer)
)
insert into public.sector_participants (
  tournament_id, sector_id, code, name, slot, order_index
)
select t.id, s.id, e.code, e.name, e.order_index + 1, e.order_index
from expanded as e
join public.tournaments as t on t.volume = e.volume
join public.sectors as s
  on s.tournament_id = t.id and s.name = e.sector_name
on conflict (sector_id, code) do nothing;

insert into public.sector_standings (sector_id)
select s.id
from public.sectors as s
on conflict (sector_id) do nothing;

insert into public.sector_championship_items (
  tournament_id, category, title, description, points, order_index
)
select t.id, seed.category, seed.title, seed.description, seed.points, seed.order_index
from public.tournaments as t
cross join (values
  ('scoring', 'Victoria en Showdown', null::text, '+5', 0),
  ('scoring', 'Cada 5 vidas conservadas', null::text, '+1', 1),
  ('scoring', 'Clasificar a Playoffs', null::text, '+10', 2),
  ('scoring', 'Pasar una ronda de Playoffs', null::text, '+5', 3),
  ('scoring', 'Misiones especiales', null::text, 'Variable', 4),
  ('mission', 'Resolver acertijos o misterios.', null::text, null::text, 0),
  ('mission', 'Encontrar información.', null::text, null::text, 1),
  ('mission', 'Conseguir determinados objetos.', null::text, null::text, 2),
  ('mission', 'Completar objetivos dentro del Locke.', null::text, null::text, 3),
  ('mission', 'Participar en combates aleatorios.', null::text, null::text, 4),
  ('mission', 'Asistir a eventos especiales y cumplir desafíos colectivos.', null::text, null::text, 5),
  ('collaboration', 'Intercambiar objetos y Pokémon según las reglas.', null::text, null::text, 0),
  ('collaboration', 'Compartir recursos e información obtenida legalmente.', null::text, null::text, 1),
  ('collaboration', 'Dar consejos y ayudarse con misiones.', null::text, null::text, 2),
  ('collaboration', 'Resolver acertijos en conjunto.', null::text, null::text, 3),
  ('recognition', 'MVP DEL SECTOR', 'Participante que más puntos haya generado para su sector.', null::text, 0),
  ('recognition', 'MEJOR COMBATIENTE', 'Participante con más victorias en Showdown.', null::text, 1),
  ('recognition', 'ÚLTIMO EN CAER', 'Participante que sea subcampeón del torneo principal.', null::text, 2),
  ('recognition', 'MEJOR COMPAÑERO', 'Participante que más destaque por ayudar a los integrantes de su sector.', null::text, 3),
  ('recognition', 'SORPRESA DEL TORNEO', 'Participante poco conocido o con malas rachas anteriores que logre llegar a Playoffs.', null::text, 4),
  ('reward', 'PRIMER LUGAR — SECTOR CAMPEÓN', 'Rol exclusivo de Sector Campeón V8.', null::text, 0),
  ('reward', 'PRIMER LUGAR — SECTOR CAMPEÓN', '1 ticket de reserva para V9, sorteado entre los 20 integrantes.', null::text, 1),
  ('reward', 'PRIMER LUGAR — SECTOR CAMPEÓN', 'Reconocimiento dentro del S.S. NOVA.', null::text, 2),
  ('reward', 'SEGUNDO LUGAR', 'Título de Subcampeón de Sectores V8.', null::text, 3),
  ('reward', 'SEGUNDO LUGAR', '1 ticket de reserva para V9, sorteado entre 5 integrantes que el sector deberá seleccionar.', null::text, 4),
  ('reward', 'TERCER LUGAR', 'Reconocimiento de tercer lugar.', null::text, 5),
  ('reward', 'CUARTO LUGAR', 'Reconocimiento por participar en el Campeonato de Sectores.', null::text, 6)
) as seed(category, title, description, points, order_index)
where t.volume = 'V8'
on conflict (tournament_id, category, order_index) do nothing;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'sectors', 'sector_participants', 'sector_standings',
      'sector_championship_items'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format(
          'alter publication supabase_realtime add table public.%I',
          table_name
        );
      end if;
    end loop;
  end if;
end;
$$;
