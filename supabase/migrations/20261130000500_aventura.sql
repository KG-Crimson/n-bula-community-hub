create table public.adventure_stages (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  number integer not null check (number > 0),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, number),
  unique (tournament_id, order_index)
);

create table public.stage_milestones (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null
    references public.adventure_stages (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  level_cap integer not null check (level_cap between 1 and 100),
  order_index integer not null default 0 check (order_index >= 0),
  unique (stage_id, order_index)
);

create table public.stage_routes (
  id uuid primary key default gen_random_uuid(),
  stage_id uuid not null
    references public.adventure_stages (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  order_index integer not null default 0 check (order_index >= 0),
  unique (stage_id, order_index)
);

create table public.playoff_zones (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, name),
  unique (tournament_id, order_index)
);

create table public.rule_groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null
    references public.tournaments (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  icon_name text not null default 'shield'
    check (icon_name in ('shield', 'swords', 'ban', 'shield-alert', 'sparkles', 'gavel', 'trophy')),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, title),
  unique (tournament_id, order_index)
);

create table public.rules (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null
    references public.rule_groups (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1200),
  order_index integer not null default 0 check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (group_id, order_index)
);

create index adventure_stages_tournament_order_idx
  on public.adventure_stages (tournament_id, order_index);
create index stage_milestones_stage_order_idx
  on public.stage_milestones (stage_id, order_index);
create index stage_routes_stage_order_idx
  on public.stage_routes (stage_id, order_index);
create index rules_group_order_idx
  on public.rules (group_id, order_index);

alter table public.adventure_stages enable row level security;
alter table public.stage_milestones enable row level security;
alter table public.stage_routes enable row level security;
alter table public.playoff_zones enable row level security;
alter table public.rule_groups enable row level security;
alter table public.rules enable row level security;

revoke all on table public.adventure_stages, public.stage_milestones,
  public.stage_routes, public.playoff_zones, public.rule_groups, public.rules
  from anon, authenticated;
grant select on table public.adventure_stages, public.stage_milestones,
  public.stage_routes, public.playoff_zones, public.rule_groups, public.rules
  to anon, authenticated;
grant insert, update, delete on table public.adventure_stages, public.stage_milestones,
  public.stage_routes, public.playoff_zones, public.rule_groups, public.rules
  to authenticated;

create policy "Anyone can read adventure stages"
  on public.adventure_stages for select to anon, authenticated using (true);
create policy "Staff can manage adventure stages"
  on public.adventure_stages for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read stage milestones"
  on public.stage_milestones for select to anon, authenticated using (true);
create policy "Staff can manage stage milestones"
  on public.stage_milestones for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read stage routes"
  on public.stage_routes for select to anon, authenticated using (true);
create policy "Staff can manage stage routes"
  on public.stage_routes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read playoff zones"
  on public.playoff_zones for select to anon, authenticated using (true);
create policy "Staff can manage playoff zones"
  on public.playoff_zones for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read rule groups"
  on public.rule_groups for select to anon, authenticated using (true);
create policy "Staff can manage rule groups"
  on public.rule_groups for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "Anyone can read adventure rules"
  on public.rules for select to anon, authenticated using (true);
create policy "Staff can manage adventure rules"
  on public.rules for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

insert into public.adventure_stages (tournament_id, number, order_index)
select t.id, seed.number, seed.number - 1
from public.tournaments as t
join (values ('V8', 1), ('V8', 2), ('V8', 3), ('V8', 4))
  as seed(volume, number) on seed.volume = t.volume
on conflict (tournament_id, number) do nothing;

with seed(volume, number, milestones) as (
  values
  ('V8', 1, '[{"name":"Kaudan","level_cap":23,"order_index":0},{"name":"Combate","level_cap":24,"order_index":1}]'::jsonb),
  ('V8', 2, '[{"name":"Colina Saltagua","level_cap":30,"order_index":0},{"name":"\u00c1rea Volc\u00e1nica Wela","level_cap":33,"order_index":1},{"name":"Jungla Umbr\u00eda","level_cap":36,"order_index":2},{"name":"Mayla","level_cap":41,"order_index":3},{"name":"Combate","level_cap":42,"order_index":4}]'::jsonb),
  ('V8', 3, '[{"name":"Observatorio de Hokulani","level_cap":44,"order_index":0},{"name":"S\u00faper Ultraganga","level_cap":50,"order_index":1},{"name":"Denio","level_cap":59,"order_index":2},{"name":"Combate","level_cap":60,"order_index":3}]'::jsonb),
  ('V8', 4, '[{"name":"Hela","level_cap":72,"order_index":0},{"name":"Ca\u00f1\u00f3n de Poni","level_cap":75,"order_index":1},{"name":"Liga Pok\u00e9mon","level_cap":100,"order_index":2},{"name":"Combate","level_cap":100,"order_index":3}]'::jsonb)
)
insert into public.stage_milestones (stage_id, name, level_cap, order_index)
select stage.id, milestone.name, milestone.level_cap, milestone.order_index
from seed
join public.tournaments as tournament on tournament.volume = seed.volume
join public.adventure_stages as stage
  on stage.tournament_id = tournament.id and stage.number = seed.number
cross join lateral jsonb_to_recordset(seed.milestones)
  as milestone(name text, level_cap integer, order_index integer)
on conflict (stage_id, order_index) do nothing;

with seed(volume, number, routes) as (
  values
  ('V8', 1, '[{"name":"Ruta 1","order_index":0},{"name":"Afueras de Hauoli","order_index":1},{"name":"Escuela de Entrenadores","order_index":2},{"name":"Ciudad Hauoli","order_index":3},{"name":"Ruta 2","order_index":4},{"name":"Cementerio de Hauoli","order_index":5},{"name":"Cueva Sotobosque","order_index":6},{"name":"Ruta 3","order_index":7},{"name":"Jardines de Melemele","order_index":8},{"name":"Gruta Unemar","order_index":9},{"name":"Colina Dequilate","order_index":10},{"name":"Caldera Remota","order_index":11}]'::jsonb),
  ('V8', 2, '[{"name":"Ruta 4 (captura extra Showdown)","order_index":0},{"name":"Pueblo Ohana","order_index":1},{"name":"Rancho Ohana","order_index":2},{"name":"Ruta 5","order_index":3},{"name":"Colina Saltagua","order_index":4},{"name":"Colina Saltagua (Sala dominante)","order_index":5},{"name":"Mar de Melemele (surf o ca\u00f1a)","order_index":6},{"name":"Ciudad Hauoli Paseo Mar\u00edtimo","order_index":7},{"name":"Bah\u00eda Kalae","order_index":8},{"name":"Ruta 6","order_index":9},{"name":"Ruta 7","order_index":10},{"name":"\u00c1rea Volc\u00e1nica Wela","order_index":11},{"name":"Ruta 8","order_index":12},{"name":"Wimpod","order_index":13},{"name":"Jungla Umbr\u00eda","order_index":14},{"name":"T\u00fanel Diglett","order_index":15},{"name":"Ruta 9","order_index":16},{"name":"Colina Recuerdo","order_index":17},{"name":"Afueras de Akala","order_index":18},{"name":"Playa de Hanohano","order_index":19}]'::jsonb),
  ('V8', 3, '[{"name":"Parque Mal\u00ede (captura extra Showdown)","order_index":0},{"name":"Ruta 10","order_index":1},{"name":"Cabo de las Afueras","order_index":2},{"name":"Pico Hokulani","order_index":3},{"name":"Ruta 11","order_index":4},{"name":"Ruta 12","order_index":5},{"name":"Monte Rubor","order_index":6},{"name":"Ruta 13","order_index":7},{"name":"Aldea Tapu","order_index":8},{"name":"Ruta 14","order_index":9},{"name":"Ruta 15","order_index":10},{"name":"Supermercado Ultraganga","order_index":11},{"name":"Desierto de Haina","order_index":12},{"name":"Ruta 16","order_index":13},{"name":"Jardines de Ula Ula","order_index":14},{"name":"Ruta 17","order_index":15}]'::jsonb),
  ('V8', 4, '[{"name":"Aldea Marina (captura extra Showdown)","order_index":0},{"name":"Prado de Poni","order_index":1},{"name":"Wimpod","order_index":2},{"name":"Antiguo Paso Poni","order_index":3},{"name":"Arrecife de Poni","order_index":4},{"name":"Isla Exeggutor","order_index":5},{"name":"Exeggutor","order_index":6},{"name":"Ca\u00f1\u00f3n de Poni","order_index":7},{"name":"Legendario","order_index":8},{"name":"Monte Lanakila \u2014 Ladera de la monta\u00f1a","order_index":9},{"name":"Monte Lanakila \u2014 Cueva","order_index":10}]'::jsonb)
)
insert into public.stage_routes (stage_id, name, order_index)
select stage.id, route.name, route.order_index
from seed
join public.tournaments as tournament on tournament.volume = seed.volume
join public.adventure_stages as stage
  on stage.tournament_id = tournament.id and stage.number = seed.number
cross join lateral jsonb_to_recordset(seed.routes)
  as route(name text, order_index integer)
on conflict (stage_id, order_index) do nothing;

insert into public.playoff_zones (tournament_id, name, order_index)
select tournament.id, zone.name, zone.order_index
from public.tournaments as tournament
cross join (values
  ('Ultraentes', 0),
  ('Tapus', 1),
  ('Árbol de Combate', 2),
  ('Bosque Poni', 3),
  ('Llanura Poni', 4)
) as zone(name, order_index)
where tournament.volume = 'V8'
on conflict (tournament_id, name) do nothing;

insert into public.rule_groups (tournament_id, title, icon_name, order_index)
select tournament.id, seed.title, seed.icon_name, seed.order_index
from public.tournaments as tournament
cross join (values
  ('VIDAS Y CAPTURAS', 'shield', 0),
  ('OBJETOS Y COMBATES', 'swords', 1),
  ('ACCIONES PROHIBIDAS', 'ban', 2),
  ('HABILIDADES Y MOVIMIENTOS PROHIBIDOS', 'shield-alert', 3),
  ('POKÉMON ESPECIALES', 'sparkles', 4),
  ('REGLAS DE MEGAEVOLUCIÓN', 'sparkles', 5),
  ('PENALIZACIONES', 'gavel', 6),
  ('CONDICIÓN DE DERROTA', 'trophy', 7),
  ('RESTRICCIÓN ADICIONAL', 'shield-alert', 8)
) as seed(title, icon_name, order_index)
where tournament.volume = 'V8'
on conflict (tournament_id, title) do nothing;

with seed(title, rules) as (
  values
  ('VIDAS Y CAPTURAS', '["Cada jugador contar\u00e1 con 20 vidas, m\u00e1s la vida 0. Perder la vida 0 significa la eliminaci\u00f3n definitiva del torneo.","Solo se permite atrapar el primer Pok\u00e9mon que aparezca por ruta. Una ruta nueva cuenta \u00fanicamente si cambia el nombre que aparece en pantalla.","Es obligatorio ponerle un mote a cada Pok\u00e9mon atrapado.","Si un Pok\u00e9mon se debilita en combate, se considera muerto y debe guardarse permanentemente en una caja del PC llamada \u201cMUERTOS\u201d. No se podr\u00e1 volver a usar.","El Shiny Hunt est\u00e1 estrictamente prohibido. Si aparece un Pok\u00e9mon variocolor de forma natural, se permite capturarlo como extra, con un m\u00e1ximo de uno por tramo."]'::jsonb),
  ('OBJETOS Y COMBATES', '["No se pueden comprar pociones ni objetos curativos. En combates contra Kahunas, Gladio, Guzm\u00e1n, el Alto Mando y el campe\u00f3n, solo se pueden usar objetos curativos encontrados durante la aventura y despu\u00e9s de que el rival use uno.","En cada tienda se permite solo una unidad de cada objeto, incluidas las bayas Zidra y Ziuela.","Se permite un m\u00e1ximo de una Master Ball.","Est\u00e1 prohibido comprar o usar objetos para atraer o atrapar Pok\u00e9mon, como mieles, flautas y similares.","Est\u00e1 prohibida la compra de Escamas Coraz\u00f3n."]'::jsonb),
  ('ACCIONES PROHIBIDAS', '["La crianza de Pok\u00e9mon est\u00e1 totalmente prohibida.","Est\u00e1 prohibido farmear objetos rompiendo rocas del mapa.","Est\u00e1 prohibido usar el movimiento Ladr\u00f3n o el robo de objetos (Prestidigitador) para farmear objetos de Pok\u00e9mon salvajes. Se permite usarlos en combates contra entrenadores.","Est\u00e1 prohibido capturar Pok\u00e9mon salvajes en hordas; no se pueden capturar Pok\u00e9mon aliados.","Est\u00e1 prohibido usar la habilidad Recogida para farmear objetos."]'::jsonb),
  ('HABILIDADES Y MOVIMIENTOS PROHIBIDOS', '["Superguarda y Veleta est\u00e1n prohibidas. No se pueden usar Pok\u00e9mon que posean estas habilidades.","Esquema (Sketch) est\u00e1 prohibido mediante MT o Recuerda Movimientos. S\u00ed se permite cuando el Pok\u00e9mon lo aprende y se puede usar una sola vez.","Est\u00e1n prohibidos los movimientos de K.O. directo: Fr\u00edo Polar, Guillotina, Fisura y Perforador.","R\u00e1faga est\u00e1 prohibido en los combates de Showdown porque aumenta una estad\u00edstica en +3 niveles.","Impostor est\u00e1 prohibido en Pok\u00e9mon con 100 PS base o m\u00e1s."]'::jsonb),
  ('POKÉMON ESPECIALES', '["Cada equipo puede ocupar un m\u00e1ximo de 2 espacios especiales.","Cuestan 1 espacio: pseudolegendarios (Dragonite, Tyranitar, Salamence, Garchomp, Metagross, Hydreigon, Goodra y Kommo-o); megaevoluciones de Pok\u00e9mon normales; Pok\u00e9mon con Potencia o Energ\u00eda Pura y Ataque base de 90 o m\u00e1s; Pok\u00e9mon con Pelaje Recio y Defensa Especial base de 80 o m\u00e1s y/o PS base de 95 o m\u00e1s; Pok\u00e9mon con Primer Auxilio y PS base de 100 o m\u00e1s; Dusclops y Porygon2 con Mineral Evolutivo.","Cuestan 2 espacios: megaevoluciones de Pok\u00e9mon pseudolegendarios.","Est\u00e1n prohibidos los Pok\u00e9mon legendarios, singulares y Slaking. Si el primer encuentro de una ruta es un Pok\u00e9mon prohibido, ign\u00f3ralo y busca el siguiente Pok\u00e9mon v\u00e1lido; ese ser\u00e1 la \u00fanica captura permitida en la zona."]'::jsonb),
  ('REGLAS DE MEGAEVOLUCIÓN', '["Las megaevoluciones se habilitan a partir de la tercera isla.","Si obtienes una Perma-Mega, debes destransformarla y jugar con el Pok\u00e9mon en su forma normal. Puedes pedir la Megapiedra.","No se permite usar la Perma-Mega durante la aventura."]'::jsonb),
  ('PENALIZACIONES', '["Quien incumpla las reglas establecidas recibir\u00e1 una penalizaci\u00f3n seg\u00fan la gravedad de la infracci\u00f3n.","Infracci\u00f3n leve: se dar\u00e1 un aviso y se exigir\u00e1 que no vuelva a ocurrir. La reincidencia pasa a moderada.","Leve: no enviar capturas de pantalla.","Leve: no enviar el Pok\u00e9paste antes del combate.","Leve: no avisar a tiempo que no se podr\u00e1 asistir al combate.","Infracci\u00f3n moderada: la penalizaci\u00f3n puede ir desde una reducci\u00f3n de puntos hasta perder el combate por default. La reincidencia pasa a grave.","Moderada: asignar EVs a los Pok\u00e9mon para combatir.","Moderada: llevar m\u00e1s de 2 Pok\u00e9mon especiales en el equipo de aventura o de combate.","Moderada: ver el equipo del rival antes de combatir.","Infracci\u00f3n grave: expulsi\u00f3n del torneo o shadow ban en el servidor.","Grave: cambiar habilidades o naturalezas de los Pok\u00e9mon con PKHAX u otra aplicaci\u00f3n.","Grave: escoger capturas a conveniencia en lugar de capturar el primer Pok\u00e9mon de la ruta.","Grave: fingir que un Pok\u00e9mon no muri\u00f3 porque era bueno.","Ban: reincidir en una infracci\u00f3n grave o cometer una falta irremediable implica la expulsi\u00f3n definitiva del servidor."]'::jsonb),
  ('CONDICIÓN DE DERROTA', '["Pierdes si te quedas sin Pok\u00e9mon en el equipo y en la caja, o si te quedas sin vidas."]'::jsonb),
  ('RESTRICCIÓN ADICIONAL', '["Est\u00e1 prohibido consultar las ROMs con aplicaciones externas para revisar habilidades, movimientos, objetos en las rutas o Pok\u00e9mon salvajes."]'::jsonb)
)
insert into public.rules (group_id, body, order_index)
select rule_group.id, rule.body, rule.ordinality - 1
from seed
join public.tournaments as tournament on tournament.volume = 'V8'
join public.rule_groups as rule_group
  on rule_group.tournament_id = tournament.id and rule_group.title = seed.title
cross join lateral jsonb_array_elements_text(seed.rules) with ordinality
  as rule(body, ordinality)
on conflict (group_id, order_index) do nothing;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'adventure_stages', 'stage_milestones', 'stage_routes',
      'playoff_zones', 'rule_groups', 'rules'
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
