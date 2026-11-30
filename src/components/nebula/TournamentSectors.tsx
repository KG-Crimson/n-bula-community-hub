import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Crown, Users } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type TournamentRecord = Database["public"]["Tables"]["tournaments"]["Row"];
type SectorRecord = Database["public"]["Tables"]["sectors"]["Row"];
type ParticipantRecord = Database["public"]["Tables"]["sector_participants"]["Row"];
type SectorItem = Database["public"]["Tables"]["sector_championship_items"]["Row"];
type SectorView = SectorRecord & { participants: ParticipantRecord[]; points: number };
type SectorTournament = TournamentRecord & { sectors: SectorView[] };

const SECTOR_LIMIT = 20;

export function TournamentSectors() {
  const [tournaments, setTournaments] = useState<SectorTournament[]>([]);
  const [items, setItems] = useState<SectorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (showLoading = true) => {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    if (showLoading) setLoading(true);
    setError(null);
    const [tournamentResult, sectorResult, participantResult, standingResult, itemResult] =
      await Promise.all([
        client.from("tournaments").select("*").order("created_at", { ascending: false }),
        client.from("sectors").select("*").order("order_index", { ascending: true }),
        client.from("sector_participants").select("*").order("order_index", { ascending: true }),
        client.from("sector_standings").select("*"),
        client
          .from("sector_championship_items")
          .select("*")
          .order("order_index", { ascending: true }),
      ]);

    const queryError =
      tournamentResult.error ??
      sectorResult.error ??
      participantResult.error ??
      standingResult.error ??
      itemResult.error;
    if (
      queryError ||
      !tournamentResult.data ||
      !sectorResult.data ||
      !participantResult.data ||
      !standingResult.data ||
      !itemResult.data
    ) {
      console.error(
        "No se pudieron cargar los sectores.",
        queryError ?? new Error("Supabase devolvió datos incompletos."),
      );
      setError(
        "No se pudieron cargar los sectores. Comprueba que la migración de Sectores esté aplicada.",
      );
      setLoading(false);
      return;
    }

    const participantsBySector = new Map<string, ParticipantRecord[]>();
    for (const participant of participantResult.data) {
      const participants = participantsBySector.get(participant.sector_id) ?? [];
      participants.push(participant);
      participantsBySector.set(participant.sector_id, participants);
    }
    const pointsBySector = new Map(
      standingResult.data.map((standing) => [standing.sector_id, Number(standing.points)]),
    );
    const sectorViews: SectorView[] = sectorResult.data.map((sector) => ({
      ...sector,
      participants: participantsBySector.get(sector.id) ?? [],
      points: pointsBySector.get(sector.id) ?? 0,
    }));
    const sectorsByTournament = new Map<string, SectorView[]>();
    for (const sector of sectorViews) {
      const sectors = sectorsByTournament.get(sector.tournament_id) ?? [];
      sectors.push(sector);
      sectorsByTournament.set(sector.tournament_id, sectors);
    }

    setTournaments(
      [...tournamentResult.data]
        .sort((left, right) =>
          left.volume.localeCompare(right.volume, undefined, {
            numeric: true,
            sensitivity: "base",
          }),
        )
        .map((tournament) => ({
          ...tournament,
          sectors: sectorsByTournament.get(tournament.id) ?? [],
        }))
        .filter((tournament) => tournament.sectors.length > 0),
    );
    setItems(itemResult.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
    const client = supabase;
    if (!client) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void loadData(false), 300);
    };
    const channel = client
      .channel("public-sectors")
      .on("postgres_changes", { event: "*", schema: "public", table: "tournaments" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "sectors" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sector_participants" },
        refresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "sector_standings" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sector_championship_items" },
        refresh,
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [loadData]);

  const championshipTournament =
    tournaments.find((tournament) => tournament.status === "ongoing") ??
    tournaments.find((tournament) => tournament.status === "upcoming") ??
    tournaments[0];
  const championshipItems = championshipTournament
    ? items.filter((item) => item.tournament_id === championshipTournament.id)
    : [];

  return (
    <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold">
            <Users className="h-3.5 w-3.5" />
            COMUNIDAD
          </div>
          <h1 className="mb-4 font-display text-3xl text-gold-gradient sm:text-4xl md:text-6xl">
            SECTORES
          </h1>
          <p className="px-4 text-sm text-muted-foreground md:text-base">
            Conoce los sectores y sus participantes en cada torneo.
          </p>
        </header>

        {error && (
          <p
            className="mb-6 rounded-xl border border-pink/30 bg-pink/5 p-3 text-sm text-pink"
            role="alert"
          >
            {error}
          </p>
        )}
        {loading && (
          <p className="text-center text-sm text-muted-foreground">Cargando sectores...</p>
        )}
        {!loading && !error && tournaments.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            Todavía no hay sectores registrados.
          </p>
        )}
        {!error && tournaments.length > 0 && (
          <div className="space-y-8">
            {tournaments.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
        )}

        <SectorChampionshipInfo tournament={championshipTournament} items={championshipItems} />
      </div>
    </section>
  );
}
function SectorChampionshipInfo({
  tournament,
  items,
}: {
  tournament: SectorTournament | undefined;
  items: SectorItem[];
}) {
  const scoreItems = items.filter((item) => item.category === "scoring");
  const missionItems = items.filter((item) => item.category === "mission");
  const collaborationItems = items.filter((item) => item.category === "collaboration");
  const recognitionItems = items.filter((item) => item.category === "recognition");
  const rewardGroups = items
    .filter((item) => item.category === "reward")
    .reduce<{ place: string; rewards: string[] }[]>((groups, item) => {
      const group = groups.find((candidate) => candidate.place === item.title);
      if (group) {
        group.rewards.push(item.description ?? "");
      } else {
        groups.push({ place: item.title, rewards: [item.description ?? ""] });
      }
      return groups;
    }, []);
  const ranking = [...(tournament?.sectors ?? [])].sort(
    (left, right) => right.points - left.points || left.order_index - right.order_index,
  );

  return (
    <section className="mt-14 space-y-8">
      <header className="text-center">
        <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">
          COPA NÉBULA {tournament?.volume}
        </div>
        <h2 className="font-display text-2xl text-gold-gradient sm:text-3xl md:text-4xl">
          CAMPEONATO DE SECTORES
        </h2>
        <p className="mx-auto mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
          Cada participante tendrá un sector asignado y permanecerá en él durante toda la
          competición.
        </p>
      </header>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">
          ¿QUÉ SIGNIFICA PERTENECER A UN SECTOR?
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Aunque la Copa Nébula es individual, los resultados de cada participante también afectan a
          su sector. Ganar combates de Showdown, clasificar a Playoffs y conservar vidas aporta al
          rendimiento del equipo; por eso, cada integrante tiene motivos para ayudar a que su sector
          logre el mejor resultado.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <div className="mb-5">
          <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">PUNTUACIÓN</div>
          <h3 className="font-display text-xl text-gold sm:text-2xl">
            ¿CÓMO SUMAN PUNTOS LOS SECTORES?
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gold/20 text-xs uppercase tracking-wider text-gold">
                <th className="px-3 py-3 font-bold">Acción</th>
                <th className="px-3 py-3 text-right font-bold">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {scoreItems.map((item) => (
                <tr key={item.id} className="border-b border-gold/10 last:border-0">
                  <td className="px-3 py-3 text-foreground/90">{item.title}</td>
                  <td className="px-3 py-3 text-right font-bold text-gold">{item.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="mt-5 rounded-xl border border-pink/25 bg-pink/5 p-4">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-pink">IMPORTANTE</h4>
          <p className="text-sm leading-relaxed text-foreground/85">
            El campeonato de sectores no cambia los combates de Showdown: siguen siendo individuales
            y todos deben competir normalmente. Está prohibido dejarse ganar, perder
            intencionalmente o alterar un resultado para beneficiar a un sector.
          </p>
        </aside>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">SISTEMA DE VIDAS</h3>
        <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <li>Cada participante comienza el Locke con 20 vidas.</li>
          <li>
            Cada sector puede reunir como máximo 400 vidas entre sus 20 participantes. Cada 5 vidas
            conservadas otorgan 1 punto, por lo que el máximo del sector en este apartado es de 80
            puntos.
          </li>
          <li>Las vidas se contabilizarán al cierre de cada tramo.</li>
        </ul>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">MISIONES Y EVENTOS ESPECIALES</h3>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          Durante el Locke podrán aparecer misiones especiales relacionadas con el S.S. NOVA para
          que los integrantes de los sectores colaboren. También serán una forma importante de
          conseguir puntos; su valor dependerá de la dificultad.
        </p>
        <ul className="mb-5 grid gap-2 sm:grid-cols-2">
          {missionItems.map((mission) => (
            <li
              key={mission.id}
              className="rounded-xl border border-gold/10 bg-background/50 px-3 py-2 text-sm text-foreground/85"
            >
              {mission.title}
            </li>
          ))}
        </ul>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Cada misión indicará claramente su objetivo, el tiempo disponible, la recompensa y las
          reglas específicas.
        </p>
        <div className="mt-5 rounded-xl border border-gold/10 bg-background/50 p-4">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-gold">COMBATES ALEATORIOS</h4>
          <p className="text-sm leading-relaxed text-muted-foreground">
            El jugador podrá recibir ayuda de sus compañeros. Cada luchador estará en un canal de
            voz individual junto a un administrador que supervisará la llamada. Los compañeros
            pueden ayudar a analizar la situación, tomar decisiones y elegir estrategias, pero el
            jugador debe ejecutar las acciones dentro del juego.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
          <h3 className="mb-3 font-display text-xl text-gold">COLABORACIÓN ENTRE INTEGRANTES</h3>
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
            Los integrantes de un mismo sector pueden ayudarse durante el Locke, siempre que la
            colaboración esté permitida por las reglas generales.
          </p>
          <ul className="space-y-2 text-sm text-foreground/85">
            {collaborationItems.map((option) => (
              <li key={option.id} className="flex gap-2">
                <span className="text-gold">•</span>
                <span>{option.title}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
          <h3 className="mb-3 font-display text-xl text-gold">INTERCAMBIOS</h3>
          <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>
              Cada jugador puede realizar un máximo de 2 intercambios por tramo —objetos o Pokémon—,
              hasta un total de 8 durante el torneo. Los intercambios no son acumulables y cada
              especie de Pokémon solo puede intercambiarse una vez entre todos los tramos.
            </li>
            <li>
              Los intercambios son definitivos: no se pueden revertir ni recuperar los Pokémon
              entregados.
            </li>
            <li>
              El intercambio de objetos no tiene límite de cantidad, pero ambos objetos deben
              pertenecer a la misma categoría. Por ejemplo: bayas por bayas, objetos competitivos
              por competitivos, objetos evolutivos por evolutivos y objetos curativos por curativos.
              No se permite intercambiar objetos de categorías diferentes.
            </li>
            <li>Todos los intercambios deben quedar registrados en un Excel o en una página.</li>
          </ul>
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">COMPARTIR INFORMACIÓN</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Se puede compartir información sobre rivales a los que los integrantes podrían
          enfrentarse, siempre que se haya obtenido de manera legal y legítima durante el torneo.
          Compartir información de un rival al que no se enfrentó el jugador o que se obtuvo
          ilegalmente puede causar una resta de puntos al sector. La confianza, la honestidad y el
          juego limpio son fundamentales.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-pink/25 bg-pink/5 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-pink">REGLAS IMPORTANTES</h3>
        <p className="mb-4 text-sm leading-relaxed text-foreground/85">
          El Campeonato de Sectores no reemplaza ni modifica el reglamento principal de la Copa
          Nébula. Todas las reglas del Locke y de Showdown siguen siendo obligatorias.
        </p>
        <p className="mb-2 text-sm font-semibold text-foreground">Está prohibido:</p>
        <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          {[
            "Dejarse ganar o perder intencionalmente para beneficiar a un sector.",
            "Alterar resultados o manipular combates.",
            "Romper las reglas del Locke para conseguir puntos.",
            "Utilizar información obtenida de forma prohibida.",
            "Realizar cualquier acción que perjudique deliberadamente la competición.",
          ].map((rule) => (
            <li key={rule} className="flex gap-2">
              <span className="text-pink">•</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <div className="mb-5">
          <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">CLASIFICACIÓN</div>
          <h3 className="font-display text-xl text-gold sm:text-2xl">TABLA GENERAL DE SECTORES</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gold/20 text-xs uppercase tracking-wider text-gold">
                <th className="px-3 py-3">Posición</th>
                <th className="px-3 py-3">Sector</th>
                <th className="px-3 py-3 text-right">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((sector, index) => (
                <tr key={sector.id} className="border-b border-gold/10 last:border-0">
                  <td className="px-3 py-3 font-mono text-gold">{index + 1}</td>
                  <td className="px-3 py-3 font-semibold text-foreground/90">{sector.name}</td>
                  <td className="px-3 py-3 text-right text-muted-foreground">{sector.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          La tabla se actualizará periódicamente para mostrar el rendimiento de cada sector.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-5 font-display text-xl text-gold sm:text-2xl">RECOMPENSAS POR SECTOR</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {rewardGroups.map((group) => (
            <RewardCard key={group.place} place={group.place} rewards={group.rewards} />
          ))}
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-5 font-display text-xl text-gold sm:text-2xl">
          RECONOCIMIENTOS INDIVIDUALES
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Además de la clasificación por sectores, puede haber reconocimientos individuales:
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recognitionItems.map(({ id, title, description }) => (
            <div key={id} className="rounded-xl border border-gold/10 bg-background/50 p-4">
              <h4 className="mb-2 text-xs font-bold tracking-wider text-gold">{title}</h4>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">BENEFICIO PARA LOS PRIMEROS LUGARES</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Quienes finalicen entre el 1.º y el 4.º lugar del torneo podrán elegir el sector en el que
          competirán en el próximo torneo. Además, cada uno podrá seleccionar hasta 2 participantes
          para que se unan a su sector antes de la distribución general.
        </p>
      </section>
    </section>
  );
}

function RewardCard({ place, rewards }: { place: string; rewards: string[] }) {
  return (
    <div className="rounded-xl border border-gold/10 bg-background/50 p-4">
      <h4 className="mb-3 text-xs font-bold tracking-wider text-gold">{place}</h4>
      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        {rewards.map((reward) => (
          <li key={reward} className="flex gap-2">
            <span className="text-gold">•</span>
            <span>{reward}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TournamentCard({ tournament }: { tournament: SectorTournament }) {
  const [open, setOpen] = useState(false);
  const detailsId = `tournament-${tournament.volume.toLowerCase()}-sectors`;

  return (
    <article className="card-nebula relative overflow-hidden rounded-2xl p-4 sm:p-6">
      <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/40" />
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={detailsId}
          className="flex w-full items-center justify-between gap-4 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80">
                COPA NÉBULA
                <span className="text-gold">{tournament.volume}</span>
              </div>
              <h2 className="font-display text-xl text-foreground sm:text-2xl">
                {tournament.game}
              </h2>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-2 text-[10px] font-bold tracking-wider text-gold">
              <Crown className="h-3.5 w-3.5" />
              {tournament.champion_sector
                ? `SECTOR CAMPEÓN: ${tournament.champion_sector.toUpperCase()}`
                : "SECTOR CAMPEÓN: POR DEFINIR"}
            </div>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-gold transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        <div
          id={detailsId}
          aria-hidden={!open}
          className={`grid transition-[grid-template-rows] duration-500 ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-3 pt-6 sm:grid-cols-2">
              {tournament.sectors.map((sector) => {
                const isChampion = sector.name === tournament.champion_sector;

                return (
                  <section
                    key={sector.name}
                    className={`rounded-xl border bg-background/40 p-4 ${
                      isChampion ? "border-gold/60 shadow-[0_0_20px_-8px_var(--gold-bright)]" : ""
                    }`}
                    style={isChampion ? undefined : { borderColor: sector.color }}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3
                        className={`font-display text-lg ${isChampion ? "text-gold" : ""}`}
                        style={isChampion ? undefined : { color: sector.color }}
                      >
                        SECTOR {sector.name.toUpperCase()}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        {sector.participants.length}/20
                      </span>
                    </div>
                    {isChampion && (
                      <div className="mb-3 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-gold">
                        <Crown className="h-3 w-3" />
                        SECTOR CAMPEÓN
                      </div>
                    )}
                    {sector.participants.length > 0 ? (
                      <ul className="space-y-1">
                        {sector.participants.map((participant) => (
                          <li
                            key={participant.code}
                            className="flex items-center gap-3 rounded-md bg-background/40 px-2 py-1.5 text-xs"
                          >
                            <span className="w-10 shrink-0 font-mono text-[10px] text-gold/70">
                              {participant.code}
                            </span>
                            <span className="min-w-0 break-words text-foreground/90 uppercase">
                              {participant.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">Participantes: por definir.</p>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
