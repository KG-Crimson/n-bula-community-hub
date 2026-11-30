create table public.combat_rule_groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  icon_name text not null default 'swords'
    check (icon_name in ('swords', 'shield', 'gauge', 'sparkles', 'gavel')),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, title),
  unique (tournament_id, order_index)
);

create table public.combat_rules (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null
    references public.combat_rule_groups (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1600),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (group_id, order_index)
);

create table public.combat_reward_groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  icon_name text not null default 'trophy'
    check (icon_name in ('trophy', 'skull', 'shield-check')),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, title),
  unique (tournament_id, order_index)
);

create table public.combat_rewards (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null
    references public.combat_reward_groups (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (group_id, order_index)
);

create table public.combat_roulette_items (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, order_index)
);

create table public.combat_settings (
  tournament_id uuid primary key
    references public.tournaments (id) on delete cascade,
  absence_reward_note text not null
    check (char_length(btrim(absence_reward_note)) between 1 and 1000),
  updated_at timestamptz not null default now()
);

create index combat_rules_group_order_idx
  on public.combat_rules (group_id, order_index);
create index combat_rewards_group_order_idx
  on public.combat_rewards (group_id, order_index);
create index combat_roulette_tournament_order_idx
  on public.combat_roulette_items (tournament_id, order_index);

create trigger set_combat_settings_updated_at
  before update on public.combat_settings
  for each row execute procedure public.set_phase_three_updated_at();

alter table public.combat_rule_groups enable row level security;
alter table public.combat_rules enable row level security;
alter table public.combat_reward_groups enable row level security;
alter table public.combat_rewards enable row level security;
alter table public.combat_roulette_items enable row level security;
alter table public.combat_settings enable row level security;

revoke all on table public.combat_rule_groups, public.combat_rules,
  public.combat_reward_groups, public.combat_rewards,
  public.combat_roulette_items, public.combat_settings from anon, authenticated;
grant select on table public.combat_rule_groups, public.combat_rules,
  public.combat_reward_groups, public.combat_rewards,
  public.combat_roulette_items, public.combat_settings to anon, authenticated;
grant insert, update, delete on table public.combat_rule_groups, public.combat_rules,
  public.combat_reward_groups, public.combat_rewards,
  public.combat_roulette_items, public.combat_settings to authenticated;

create policy "Anyone can read combat rule groups"
  on public.combat_rule_groups for select to anon, authenticated using (true);
create policy "Staff can manage combat rule groups"
  on public.combat_rule_groups for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read combat rules"
  on public.combat_rules for select to anon, authenticated using (true);
create policy "Staff can manage combat rules"
  on public.combat_rules for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read combat reward groups"
  on public.combat_reward_groups for select to anon, authenticated using (true);
create policy "Staff can manage combat reward groups"
  on public.combat_reward_groups for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read combat rewards"
  on public.combat_rewards for select to anon, authenticated using (true);
create policy "Staff can manage combat rewards"
  on public.combat_rewards for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read combat roulette items"
  on public.combat_roulette_items for select to anon, authenticated using (true);
create policy "Staff can manage combat roulette items"
  on public.combat_roulette_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read combat settings"
  on public.combat_settings for select to anon, authenticated using (true);
create policy "Staff can manage combat settings"
  on public.combat_settings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

insert into public.combat_rule_groups (tournament_id, title, icon_name, order_index)
select tournament.id, seed.title, seed.icon_name, seed.order_index
from public.tournaments as tournament
cross join (values
  ('Reglas generales', 'swords', 0),
  ('Restricciones de combate', 'shield', 1),
  ('Reglas de boosteo', 'gauge', 2),
  ('Pokémon especiales', 'sparkles', 3),
  ('Penalizaciones', 'gavel', 4)
) as seed(title, icon_name, order_index)
where tournament.volume = 'V8'
on conflict (tournament_id, title) do nothing;

with seed(title, items) as (
  values
  ('Reglas generales', array[
    'Cada participante jugará 4 combates en total. Los cruces serán aleatorios y únicamente contra jugadores de su propio grupo.',
    'Los combates se disputarán los viernes y sábados a las 19:00 (hora de Chile).',
    'El Poképaste debe enviarse como máximo 1 hora antes del combate.',
    'Puntuación: victoria, 3 puntos; derrota, 1 punto; no presentarse, 0 puntos.',
    'El equipo de Showdown debe tener exactamente los mismos movimientos y naturalezas que el equipo de la ROM al completar el tramo. Puede ser distinto al de la aventura.',
    'Estadísticas fijas: IVs en 31 y EVs en 1.',
    'Se debe respetar estrictamente el límite de nivel establecido para la jornada.'
  ]),
  ('Restricciones de combate', array[
    'Se permite un máximo de 2 Pokémon especiales por equipo. La lista de Pokémon restringidos se detallará más adelante.',
    'Sleep Clause: pierde automáticamente quien duerma directamente a 2 Pokémon del rival. No cuentan los Pokémon que se duerman por sí mismos (como con Descanso) ni los que se duerman debido a una habilidad.',
    'Todos los Pokémon deben tener al menos 1 ataque de daño directo.',
    'Tambor es válido siempre que el Pokémon no tenga equipada una baya Zidra ni posea el movimiento Relevo.',
    'Un combate solo puede terminar 6-0 si un jugador derrota a todos los Pokémon del rival o si este se rinde.',
    'Habilidades no permitidas por estar desbalanceadas: superguarda y veleta. Los Pokémon que tengan estas habilidades no podrán usarse.',
    'MTs: la MT esquema no se puede utilizar.',
    '1 hit KO: movimientos como frío polar, guillotina o fisura no se pueden utilizar.'
  ]),
  ('Reglas de boosteo', array[
    'Un Pokémon solo puede subir o bajar una misma estadística un máximo de +2 o -2 niveles mediante movimientos que cambian estadísticas directamente. Danza Espada (+2 Ataque) se puede usar 1 vez; Danza Dragón (+1 Ataque) hasta 2 veces. Llanto Falso (-2 Defensa Especial) se puede usar 1 vez sobre el mismo objetivo; Látigo (-1 Defensa), hasta 2 veces.',
    'Los cambios de estadísticas que sean efectos secundarios de ataques no cuentan para ese límite. Por ejemplo, Puño Meteoro puede subir el Ataque y Psíquico puede bajar la Defensa Especial del rival, aunque se haya alcanzado el límite.',
    'Simple duplica los cambios de estadísticas causados por movimientos directos, pero el máximo sigue siendo +2 o -2. Danza Dragón llega al límite con un uso; Danza Espada no se permite con Simple. La misma regla se aplica a las reducciones.',
    'Respondón invierte los cambios de estadísticas. Abocajarro aumenta en +1 la Defensa y la Defensa Especial por uso, y solo puede usarse 2 veces. Sofoco aumenta en +2 el Ataque Especial por uso, y solo puede usarse 1 vez.',
    'El límite de Respondón no aplica cuando el rival usa Intimidación o baja alguna estadística.',
    'Superar el límite de boost establecido mediante movimientos o efectos directos causa la derrota automática.'
  ]),
  ('Pokémon especiales', array[
    'Para que la competencia sea lo más justa posible, se permiten ciertos Pokémon ''especiales'' que pueden ocupar desde 1 hasta 2 espacios permitidos.',
    'Pseudos: Dragonite, Tyranitar, Salamence, Metagross, Garchomp.',
    'Singulares: Celebi, Manaphy, Shaymin.',
    'Excepciones que cuentan como 2 especiales: Slaking, Darkrai, Mew, Jirachi, Shaymin (Forma Cielo), Deoxys (Forma Velocidad).'
  ]),
  ('Penalizaciones', array[
    'Infracción leve: se dará un aviso y se exigirá que no vuelva a ocurrir. La reincidencia eleva la infracción a moderada.',
    'Infracción moderada: penalización en el torneo, que puede ir desde la reducción de puntos hasta perder el combate por default. La reincidencia eleva la infracción a grave.',
    'Infracción grave: expulsión del torneo o shadow ban en Discord.',
    'Ban: la reincidencia de una infracción grave o cualquier acto irremediable conllevará la expulsión definitiva del servidor.'
  ])
)
insert into public.combat_rules (group_id, body, order_index)
select rule_group.id, item.body, item.ordinality - 1
from seed
join public.tournaments as tournament on tournament.volume = 'V8'
join public.combat_rule_groups as rule_group
  on rule_group.tournament_id = tournament.id and rule_group.title = seed.title
cross join lateral unnest(seed.items) with ordinality as item(body, ordinality)
on conflict (group_id, order_index) do nothing;

insert into public.combat_reward_groups (tournament_id, title, icon_name, order_index)
select tournament.id, seed.title, seed.icon_name, seed.order_index
from public.tournaments as tournament
cross join (values
  ('Ganador', 'trophy', 0),
  ('Perdedor', 'skull', 1),
  ('No participar', 'shield-check', 2)
) as seed(title, icon_name, order_index)
where tournament.volume = 'V8'
on conflict (tournament_id, title) do nothing;

with seed(title, items) as (
  values
  ('Ganador', array[
    '1 captura extra en la siguiente ruta',
    '1 captura extra a elección del tramo anterior',
    '1 giro de la ruleta'
  ]),
  ('Perdedor', array[
    '2 capturas extra en la siguiente ruta'
  ]),
  ('No participar', array[
    'No obtienes nada'
  ])
)
insert into public.combat_rewards (group_id, body, order_index)
select reward_group.id, item.body, item.ordinality - 1
from seed
join public.tournaments as tournament on tournament.volume = 'V8'
join public.combat_reward_groups as reward_group
  on reward_group.tournament_id = tournament.id and reward_group.title = seed.title
cross join lateral unnest(seed.items) with ordinality as item(body, ordinality)
on conflict (group_id, order_index) do nothing;

insert into public.combat_roulette_items (tournament_id, body, order_index)
select tournament.id, item.body, item.ordinality - 1
from public.tournaments as tournament
cross join lateral unnest(array[
  'Nada',
  'Cambio de naturaleza',
  'Objeto competitivo',
  'Elegir 1 de las 3 habilidades de la ROM',
  'Nada',
  'Objeto evolutivo',
  'Pokémon inicial',
  'Pokémon Pseudo',
  'Nada',
  'Elegir próximo rival',
  'Quitarle un Pokémon a tu rival (de los 6 que utilizó en el combate)',
  'Captura extra',
  'Escudo: protege a un Pokémon de morir, pero cuenta la vida perdida',
  'Liberarle un Pokémon de la caja al rival',
  'Megapiedra'
]) with ordinality as item(body, ordinality)
where tournament.volume = 'V8'
on conflict (tournament_id, order_index) do nothing;

insert into public.combat_settings (tournament_id, absence_reward_note)
select tournament.id,
  'En caso de victoria por ausencia, el ganador obtiene un resultado de 3-0 y las recompensas de combate correspondientes.'
from public.tournaments as tournament
where tournament.volume = 'V8'
on conflict (tournament_id) do nothing;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'combat_rule_groups', 'combat_rules', 'combat_reward_groups',
      'combat_rewards', 'combat_roulette_items', 'combat_settings'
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
