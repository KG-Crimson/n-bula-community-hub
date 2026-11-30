create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  volume text not null unique check (char_length(btrim(volume)) between 1 and 30),
  game text not null check (char_length(btrim(game)) > 0),
  champion_sector text,
  status text not null default 'upcoming'
    check (status in ('completed', 'ongoing', 'upcoming')),
  created_at timestamptz not null default now()
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  details text not null default '',
  players integer not null default 0 check (players >= 0),
  status text not null default 'upcoming'
    check (status in ('upcoming', 'active', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.hall_of_fame (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null unique
    references public.tournaments (id) on delete restrict,
  volume text not null,
  game text not null,
  champion_handle text not null check (char_length(btrim(champion_handle)) > 0),
  runner_up_handle text,
  players_count integer not null default 0 check (players_count >= 0),
  avatar_seed text,
  avatar_url text check (
    avatar_url is null or avatar_url ~* '^(https?://|/images/)'
  ),
  logo_src text check (logo_src is null or logo_src ~* '^(https?://|/images/)'),
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.champion_teams (
  id uuid primary key default gen_random_uuid(),
  hall_of_fame_id uuid not null
    references public.hall_of_fame (id) on delete cascade,
  owner text not null check (owner in ('champion', 'runner_up')),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  paste_url text check (paste_url is null or paste_url ~* '^https?://'),
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  unique (hall_of_fame_id, owner, label)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  champion_team_id uuid not null
    references public.champion_teams (id) on delete cascade,
  pokedex_id integer check (pokedex_id is null or pokedex_id between 1 and 2000),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 80),
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create index eventos_status_date_idx on public.eventos (status, date);
create index hall_of_fame_order_idx on public.hall_of_fame (order_index);
create index champion_teams_hall_order_idx
  on public.champion_teams (hall_of_fame_id, owner, order_index);
create index team_members_team_order_idx
  on public.team_members (champion_team_id, order_index);

create function public.set_phase_three_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_eventos_updated_at
  before update on public.eventos
  for each row execute procedure public.set_phase_three_updated_at();

create trigger set_hall_of_fame_updated_at
  before update on public.hall_of_fame
  for each row execute procedure public.set_phase_three_updated_at();

create function public.sync_hall_of_fame_tournament()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.hall_of_fame where tournament_id = new.id
  ) then
    if new.status <> 'completed' then
      raise exception 'Una edición del Salón de la Fama debe permanecer completada.';
    end if;
    update public.hall_of_fame
    set volume = new.volume, game = new.game
    where tournament_id = new.id;
  end if;
  return new;
end;
$$;

create trigger sync_hall_of_fame_tournament
  after update of volume, game, status on public.tournaments
  for each row execute procedure public.sync_hall_of_fame_tournament();

alter table public.tournaments enable row level security;
alter table public.eventos enable row level security;
alter table public.hall_of_fame enable row level security;
alter table public.champion_teams enable row level security;
alter table public.team_members enable row level security;

revoke all on table public.tournaments, public.eventos, public.hall_of_fame,
  public.champion_teams, public.team_members from anon, authenticated;
grant select on table public.tournaments, public.eventos, public.hall_of_fame,
  public.champion_teams, public.team_members to anon, authenticated;
grant insert, update, delete on table public.tournaments, public.eventos,
  public.hall_of_fame, public.champion_teams, public.team_members to authenticated;

create policy "Anyone can read tournaments"
  on public.tournaments for select to anon, authenticated using (true);
create policy "Staff can manage tournaments"
  on public.tournaments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read events"
  on public.eventos for select to anon, authenticated using (true);
create policy "Staff can manage events"
  on public.eventos for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read hall of fame"
  on public.hall_of_fame for select to anon, authenticated using (true);
create policy "Staff can manage hall of fame"
  on public.hall_of_fame for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read champion teams"
  on public.champion_teams for select to anon, authenticated using (true);
create policy "Staff can manage champion teams"
  on public.champion_teams for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read team members"
  on public.team_members for select to anon, authenticated using (true);
create policy "Staff can manage team members"
  on public.team_members for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'tournaments', 'eventos', 'hall_of_fame', 'champion_teams', 'team_members'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end;
$$;

insert into public.tournaments (id, volume, game, status)
values
  ('10000000-0000-4000-8000-000000000001', 'V1', 'Pokémon Negro', 'completed'),
  ('10000000-0000-4000-8000-000000000002', 'V2', 'Pokémon Platino', 'completed'),
  ('10000000-0000-4000-8000-000000000003', 'V3', 'Pokémon Ultra Sol', 'completed'),
  ('10000000-0000-4000-8000-000000000004', 'V4', 'Pokémon X', 'completed'),
  ('10000000-0000-4000-8000-000000000005', 'V5', 'Pokémon HeartGold', 'completed'),
  ('10000000-0000-4000-8000-000000000006', 'V6', 'Pokémon Zafiro Alfa', 'completed'),
  ('10000000-0000-4000-8000-000000000007', 'V7', 'Pokémon Negro 2', 'completed'),
  ('10000000-0000-4000-8000-000000000008', 'V8', 'Pokémon Sol y Luna', 'upcoming');

insert into public.eventos (date, title, details, players, status)
values (
  '2026-12-21',
  'Torneo Nébula V8 · Próxima edición',
  'Las dinámicas y actividades para conseguir cupo comienzan el 14 de diciembre.',
  80,
  'upcoming'
);

insert into public.hall_of_fame (
  tournament_id, volume, game, champion_handle, runner_up_handle,
  players_count, avatar_seed, avatar_url, logo_src, order_index
)
select
  t.id,
  t.volume,
  t.game,
  seed.champion_handle,
  seed.runner_up_handle,
  seed.players_count,
  seed.avatar_seed,
  seed.avatar_url,
  seed.logo_src,
  seed.order_index
from (values
  ('V1', '@Tezcat', null::text, 16, 'tezcat', '/images/tezcat-winner.svg', '/images/copa-nebula-v1.svg', 1),
  ('V2', '@Tezcat', null::text, 40, 'tezcat2', '/images/tezcat-winner.svg', '/images/copa-nebula-v2.svg', 2),
  ('V3', '@Tezcat', null::text, 60, 'tezcat3', '/images/tezcat-winner.svg', '/images/copa-nebula-v3.svg', 3),
  ('V4', 'Roll', null::text, 80, 'roll', null::text, '/images/copa-nebula-v4.svg', 4),
  ('V5', '@Atomic', null::text, 80, 'atomic', null::text, '/images/copa-nebula-v5.svg', 5),
  ('V6', '@Tezcat', '@uyitoo', 80, 'tezcat-v6', null::text, null::text, 6),
  ('V7', '@Hex', '@Rudy', 80, 'hex', null::text, null::text, 7)
) as seed(volume, champion_handle, runner_up_handle, players_count, avatar_seed, avatar_url, logo_src, order_index)
join public.tournaments t on t.volume = seed.volume;

with team_data(volume, owner, label, paste_url, order_index, members) as (
  values
    ('V1', 'champion', 'Equipo campeón', null::text, 0,
      '[{"pokedex_id":409,"nickname":"Leonardos"},{"pokedex_id":135,"nickname":"Wawito"},{"pokedex_id":9,"nickname":"Cumstoise"},{"pokedex_id":169,"nickname":"Shinji"},{"pokedex_id":230,"nickname":"Peni"},{"pokedex_id":625,"nickname":"Ilegal"}]'::jsonb),
    ('V2', 'champion', 'Equipo campeón', null::text, 0,
      '[{"pokedex_id":454,"nickname":"Tierrita"},{"pokedex_id":94,"nickname":"Voldemort"},{"pokedex_id":474,"nickname":"Red"},{"pokedex_id":475,"nickname":"Rosa"},{"pokedex_id":450,"nickname":"Gustavito"},{"pokedex_id":289,"nickname":"Val"}]'::jsonb),
    ('V3', 'champion', 'Equipo campeón', null::text, 0,
      '[{"pokedex_id":778,"nickname":"Yolito origin"},{"pokedex_id":289,"nickname":"Nemesio"},{"pokedex_id":567,"nickname":"Yolito 2"},{"pokedex_id":282,"nickname":"Royito"},{"pokedex_id":639,"nickname":"Volkner"},{"pokedex_id":260,"nickname":"Ulises"}]'::jsonb),
    ('V4', 'champion', 'Equipo 1', 'https://pokepast.es/3509e36d3b38540a', 0,
      '[{"pokedex_id":655,"nickname":"Sabio"},{"pokedex_id":567,"nickname":"Tobitaka"},{"pokedex_id":563,"nickname":"Brazitos"},{"pokedex_id":232,"nickname":"Ruedada"},{"pokedex_id":289,"nickname":"Chikawa"},{"pokedex_id":479,"nickname":"ROBO"}]'::jsonb),
    ('V4', 'champion', 'Equipo 2', 'https://pokepast.es/d0ffa2ce7242b114', 1,
      '[{"pokedex_id":65,"nickname":"Alastor"},{"pokedex_id":630,"nickname":"Yotra"},{"pokedex_id":149,"nickname":"Bai Long"},{"pokedex_id":308,"nickname":"Jakie Chan"},{"pokedex_id":609,"nickname":"Nelly"},{"pokedex_id":715,"nickname":"Sonico"}]'::jsonb),
    ('V4', 'champion', 'Equipo 3', 'https://pokepast.es/d865f30a065322d3', 2,
      '[{"pokedex_id":169,"nickname":"Dracula"},{"pokedex_id":465,"nickname":"Malicius"},{"pokedex_id":282,"nickname":"Yuno"},{"pokedex_id":242,"nickname":"Chansilla"},{"pokedex_id":34,"nickname":"El king"},{"pokedex_id":445,"nickname":"Drayano"}]'::jsonb),
    ('V5', 'champion', 'Equipo 1', 'https://pokepast.es/5a01f6689240174e', 0,
      '[{"pokedex_id":405,"nickname":"Higuain"},{"pokedex_id":6,"nickname":"Benzema"},{"pokedex_id":468,"nickname":"Modric"},{"pokedex_id":477,"nickname":"Caparazz"},{"pokedex_id":289,"nickname":"Neymar"},{"pokedex_id":474,"nickname":"Casemiro"}]'::jsonb),
    ('V5', 'champion', 'Equipo 2', 'https://pokepast.es/ff7c95a9cc586aa6', 1,
      '[{"pokedex_id":411,"nickname":"Saliba"},{"pokedex_id":395,"nickname":"Palacios"},{"pokedex_id":448,"nickname":"Koke"},{"pokedex_id":350,"nickname":"Rivaldo"},{"pokedex_id":130,"nickname":"Pele"},{"pokedex_id":197,"nickname":"Tchoameni"}]'::jsonb),
    ('V5', 'champion', 'Equipo 3', 'https://pokepast.es/43259d51b70eb6b8', 2,
      '[{"pokedex_id":143,"nickname":"Batistuta"},{"pokedex_id":372,"nickname":"Harry Kane"},{"pokedex_id":323,"nickname":"Gavi"},{"pokedex_id":452,"nickname":"Casillas"},{"pokedex_id":445,"nickname":"Lamine"},{"pokedex_id":472,"nickname":"Joao Felix"}]'::jsonb),
    ('V6', 'champion', 'Equipo 1', 'https://pokepast.es/4b313f7b46b17db2', 0,
      '[{"pokedex_id":398,"nickname":"Bryan13"},{"pokedex_id":563,"nickname":"Aro"},{"pokedex_id":130,"nickname":"MarcumicsCapi"},{"pokedex_id":428,"nickname":"Carcrackx"},{"pokedex_id":479,"nickname":"Clover"},{"pokedex_id":445,"nickname":"Ral"}]'::jsonb),
    ('V6', 'champion', 'Equipo 2', 'https://pokepast.es/089f4e1f800acc2e', 1,
      '[{"pokedex_id":466,"nickname":"Sebax"},{"pokedex_id":658,"nickname":"Daren"},{"pokedex_id":169,"nickname":"Molina"},{"pokedex_id":392,"nickname":"Timy 🐒"},{"pokedex_id":212,"nickname":"Clover 2"},{"pokedex_id":248,"nickname":"Kirii"}]'::jsonb),
    ('V6', 'champion', 'Equipo 3', 'https://pokepast.es/e744ccb841395102', 2,
      '[{"pokedex_id":242,"nickname":"Metal"},{"pokedex_id":395,"nickname":"Malevolo"},{"pokedex_id":356,"nickname":"AroYuuki"},{"pokedex_id":478,"nickname":"Nikolas"},{"pokedex_id":365,"nickname":"Soff"},{"pokedex_id":282,"nickname":"Nepherithe"}]'::jsonb),
    ('V6', 'runner_up', 'Equipo 1', 'https://pokepast.es/422aeddaffa5a3ae', 0,
      '[{"pokedex_id":55,"nickname":"As"},{"pokedex_id":477,"nickname":"Kammui"},{"pokedex_id":6,"nickname":"Julio"},{"pokedex_id":350,"nickname":"Mimicropene"},{"pokedex_id":445,"nickname":"Femchomp"},{"pokedex_id":671,"nickname":"Coma"}]'::jsonb),
    ('V6', 'runner_up', 'Equipo 2', 'https://pokepast.es/e1482fe9b3f76553', 1,
      '[{"pokedex_id":282,"nickname":"Femboy"},{"pokedex_id":479,"nickname":"Turrón"},{"pokedex_id":317,"nickname":"David"},{"pokedex_id":497,"nickname":"Guevo"},{"pokedex_id":160,"nickname":"Poploido"},{"pokedex_id":392,"nickname":"Baila Vini"}]'::jsonb),
    ('V6', 'runner_up', 'Equipo 3', 'https://pokepast.es/156b273df6beb2c9', 2,
      '[{"pokedex_id":681,"nickname":"Zangetsu"},{"pokedex_id":630,"nickname":"Coja sonica"},{"pokedex_id":142,"nickname":"Electromotor"},{"pokedex_id":254,"nickname":"Valusd"},{"pokedex_id":80,"nickname":"davosoyperua"},{"pokedex_id":257,"nickname":"Josecock"}]'::jsonb),
    ('V7', 'champion', 'Equipo 1', 'https://pokepast.es/52f85ba65b87df3d', 0,
      '[{"pokedex_id":637,"nickname":"Jesus"},{"pokedex_id":233,"nickname":"Epilepsia"},{"pokedex_id":452,"nickname":"Tapias"},{"pokedex_id":254,"nickname":"Sceptile"},{"pokedex_id":567,"nickname":"Guacamaya"},{"pokedex_id":115,"nickname":"DinoRey"}]'::jsonb),
    ('V7', 'champion', 'Equipo 2', 'https://pokepast.es/33087842d72a50f3', 1,
      '[{"pokedex_id":510,"nickname":"Velasco"},{"pokedex_id":121,"nickname":"Ginka"},{"pokedex_id":555,"nickname":"Daru"},{"pokedex_id":479,"nickname":"JeyD"},{"pokedex_id":149,"nickname":"Pitahaya"},{"pokedex_id":28,"nickname":"Towers"}]'::jsonb),
    ('V7', 'champion', 'Equipo 3', 'https://pokepast.es/9ade88e7e604e2d7', 2,
      '[{"pokedex_id":405,"nickname":"Sapo1"},{"pokedex_id":6,"nickname":"Chorizard"},{"pokedex_id":196,"nickname":"Solangel"},{"pokedex_id":593,"nickname":"Casper"},{"pokedex_id":373,"nickname":"Sapo2"},{"pokedex_id":227,"nickname":"Sarmaroit"}]'::jsonb),
    ('V7', 'runner_up', 'Equipo 1', 'https://teams.pokemonshowdown.com/view/2087538-89q2srdjsgv8u89jbrvw', 0, '[]'::jsonb),
    ('V7', 'runner_up', 'Equipo 2', 'https://teams.pokemonshowdown.com/view/2090710-qr1p6emio2w15rgt8rke', 1, '[]'::jsonb),
    ('V7', 'runner_up', 'Equipo 3', 'https://teams.pokemonshowdown.com/view/2090702-zq434eov6vkjkx4i8r0p', 2, '[]'::jsonb)
),
inserted_teams as (
  insert into public.champion_teams (hall_of_fame_id, owner, label, paste_url, order_index)
  select h.id, td.owner, td.label, td.paste_url, td.order_index
  from team_data td
  join public.hall_of_fame h on h.volume = td.volume
  returning id, hall_of_fame_id, owner, label, order_index
)
insert into public.team_members (champion_team_id, pokedex_id, nickname, order_index)
select
  it.id,
  (member.value ->> 'pokedex_id')::integer,
  member.value ->> 'nickname',
  (member.ordinality - 1)::integer
from inserted_teams it
join public.hall_of_fame h on h.id = it.hall_of_fame_id
join team_data td
  on td.volume = h.volume
  and td.owner = it.owner
  and td.label = it.label
cross join lateral jsonb_array_elements(td.members) with ordinality as member(value, ordinality);

create function public.save_hall_of_fame_entry(
  p_id uuid,
  p_tournament_id uuid,
  p_champion_handle text,
  p_runner_up_handle text,
  p_players_count integer,
  p_avatar_seed text,
  p_avatar_url text,
  p_logo_src text,
  p_teams jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  entry_id uuid;
  tournament_volume text;
  tournament_game text;
  team_record jsonb;
  member_record jsonb;
  team_id uuid;
  team_owner text;
  team_label text;
  paste_url text;
  team_order integer := 0;
  member_order integer;
begin
  if not public.is_staff() then
    raise exception 'Solo el staff puede gestionar el Salón de la Fama.';
  end if;

  if char_length(btrim(coalesce(p_champion_handle, ''))) = 0 then
    raise exception 'El nombre del campeón es obligatorio.';
  end if;
  if p_players_count is null or p_players_count < 0 then
    raise exception 'La cantidad de participantes no es válida.';
  end if;
  if jsonb_typeof(coalesce(p_teams, '[]'::jsonb)) <> 'array' then
    raise exception 'La lista de equipos no es válida.';
  end if;

  select volume, game
    into tournament_volume, tournament_game
  from public.tournaments
  where id = p_tournament_id and status = 'completed';

  if not found then
    raise exception 'Selecciona una edición completada existente.';
  end if;

  if p_id is null then
    insert into public.hall_of_fame (
      tournament_id, volume, game, champion_handle, runner_up_handle,
      players_count, avatar_seed, avatar_url, logo_src, order_index
    )
    values (
      p_tournament_id, tournament_volume, tournament_game, btrim(p_champion_handle),
      nullif(btrim(coalesce(p_runner_up_handle, '')), ''), p_players_count,
      nullif(btrim(coalesce(p_avatar_seed, '')), ''),
      nullif(btrim(coalesce(p_avatar_url, '')), ''),
      nullif(btrim(coalesce(p_logo_src, '')), ''),
      coalesce((select max(order_index) + 1 from public.hall_of_fame), 0)
    )
    returning id into entry_id;
  else
    update public.hall_of_fame
    set tournament_id = p_tournament_id,
        volume = tournament_volume,
        game = tournament_game,
        champion_handle = btrim(p_champion_handle),
        runner_up_handle = nullif(btrim(coalesce(p_runner_up_handle, '')), ''),
        players_count = p_players_count,
        avatar_seed = nullif(btrim(coalesce(p_avatar_seed, '')), ''),
        avatar_url = nullif(btrim(coalesce(p_avatar_url, '')), ''),
        logo_src = nullif(btrim(coalesce(p_logo_src, '')), '')
    where id = p_id
    returning id into entry_id;

    if not found then
      raise exception 'No se encontró la entrada del Salón de la Fama.';
    end if;

    delete from public.champion_teams where hall_of_fame_id = entry_id;
  end if;

  for team_record in
    select element
    from jsonb_array_elements(coalesce(p_teams, '[]'::jsonb)) as teams(element)
  loop
    team_owner := team_record ->> 'owner';
    team_label := btrim(coalesce(team_record ->> 'label', ''));
    paste_url := nullif(btrim(coalesce(team_record ->> 'paste_url', '')), '');

    if team_owner is null or team_owner not in ('champion', 'runner_up') then
      raise exception 'El propietario de un equipo no es válido.';
    end if;
    if char_length(team_label) = 0 then
      raise exception 'Todos los equipos deben tener una etiqueta.';
    end if;
    if team_owner = 'runner_up'
      and nullif(btrim(coalesce(p_runner_up_handle, '')), '') is null
    then
      raise exception 'Indica el subcampeón antes de guardar sus equipos.';
    end if;

    insert into public.champion_teams (
      hall_of_fame_id, owner, label, paste_url, order_index
    )
    values (entry_id, team_owner, team_label, paste_url, team_order)
    returning id into team_id;
    team_order := team_order + 1;
    member_order := 0;

    if jsonb_typeof(coalesce(team_record -> 'members', '[]'::jsonb)) <> 'array' then
      raise exception 'La lista de Pokémon de un equipo no es válida.';
    end if;

    for member_record in
      select element
      from jsonb_array_elements(coalesce(team_record -> 'members', '[]'::jsonb)) as members(element)
    loop
      if char_length(btrim(coalesce(member_record ->> 'nickname', ''))) = 0 then
        raise exception 'Cada Pokémon debe tener un nombre.';
      end if;

      insert into public.team_members (
        champion_team_id, pokedex_id, nickname, order_index
      )
      values (
        team_id,
        nullif(member_record ->> 'pokedex_id', '')::integer,
        btrim(member_record ->> 'nickname'),
        member_order
      );
      member_order := member_order + 1;
    end loop;
  end loop;

  return entry_id;
end;
$$;

revoke all on function public.save_hall_of_fame_entry(
  uuid, uuid, text, text, integer, text, text, text, jsonb
) from public;
grant execute on function public.save_hall_of_fame_entry(
  uuid, uuid, text, text, integer, text, text, text, jsonb
) to authenticated;
