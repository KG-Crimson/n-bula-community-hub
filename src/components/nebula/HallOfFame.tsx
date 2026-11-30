import { useCallback, useEffect, useState } from "react";
import solgaleo from "@/assets/const-solgaleo.png";
import lunala from "@/assets/const-lunala.png";
import {
  ChevronDown,
  Crown,
  ExternalLink,
  Gamepad2,
  Medal,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

const PMD_PORTRAIT = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type HallEntry = Database["public"]["Tables"]["hall_of_fame"]["Row"];
type ChampionTeam = Database["public"]["Tables"]["champion_teams"]["Row"];
type TeamMemberRow = Database["public"]["Tables"]["team_members"]["Row"];

type TeamMember = { id: number | null; name: string };
type TeamPaste = { label: string; url: string | null; members: TeamMember[] };
type Champion = {
  id: string;
  volume: string;
  handle: string;
  avatarSeed: string;
  avatarUrl: string | null;
  logoSrc: string | null;
  game: string;
  playersCount: number;
  status: Tournament["status"];
  teams: TeamPaste[];
  runnerUp: { handle: string; teams: TeamPaste[] } | null;
};

function playersLabel(count: number) {
  return `${count} ${count === 1 ? "persona" : "personas"}`;
}

export function HallOfFame() {
  const [champs, setChamps] = useState<Champion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHallOfFame = useCallback(async (isActive: () => boolean) => {
    if (!supabase) {
      if (isActive()) {
        setError(supabaseConfigurationError);
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError(null);
    const [hallResult, tournamentResult, teamResult, memberResult] = await Promise.all([
      supabase.from("hall_of_fame").select("*").order("order_index", { ascending: true }),
      supabase.from("tournaments").select("*"),
      supabase.from("champion_teams").select("*").order("order_index", { ascending: true }),
      supabase.from("team_members").select("*").order("order_index", { ascending: true }),
    ]);

    if (!isActive()) return;
    const queryError =
      hallResult.error ?? tournamentResult.error ?? teamResult.error ?? memberResult.error;
    if (queryError) {
      console.error("No se pudo cargar el Salón de la Fama de Supabase.", queryError);
      setError("No se pudo cargar el Salón de la Fama. Comprueba que la migración esté aplicada.");
      setLoading(false);
      return;
    }

    const tournamentsById = new Map(
      (tournamentResult.data as Tournament[]).map((tournament) => [tournament.id, tournament]),
    );
    const membersByTeam = new Map<string, TeamMemberRow[]>();
    for (const member of memberResult.data as TeamMemberRow[]) {
      const members = membersByTeam.get(member.champion_team_id) ?? [];
      members.push(member);
      membersByTeam.set(member.champion_team_id, members);
    }

    const teamsByEntry = new Map<string, Array<ChampionTeam & { members: TeamMember[] }>>();
    for (const team of teamResult.data as ChampionTeam[]) {
      const teams = teamsByEntry.get(team.hall_of_fame_id) ?? [];
      teams.push({
        ...team,
        members: (membersByTeam.get(team.id) ?? []).map((member) => ({
          id: member.pokedex_id,
          name: member.nickname,
        })),
      });
      teamsByEntry.set(team.hall_of_fame_id, teams);
    }

    const rows = hallResult.data as HallEntry[];
    setChamps(
      rows.map((row) => {
        const tournament = tournamentsById.get(row.tournament_id);
        const teams = teamsByEntry.get(row.id) ?? [];
        const toTeamPaste = (team: (typeof teams)[number]): TeamPaste => ({
          label: team.label,
          url: team.paste_url,
          members: team.members,
        });
        const championTeams = teams.filter((team) => team.owner === "champion").map(toTeamPaste);
        const runnerUpTeams = teams.filter((team) => team.owner === "runner_up").map(toTeamPaste);

        return {
          id: row.id,
          volume: tournament?.volume ?? row.volume,
          handle: row.champion_handle,
          avatarSeed: row.avatar_seed ?? row.champion_handle.replace(/^@/, ""),
          avatarUrl: row.avatar_url,
          logoSrc: row.logo_src,
          game: tournament?.game ?? row.game,
          playersCount: row.players_count,
          status: tournament?.status ?? "completed",
          teams: championTeams,
          runnerUp: row.runner_up_handle
            ? { handle: row.runner_up_handle, teams: runnerUpTeams }
            : null,
        };
      }),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    const load = () => {
      if (active) void loadHallOfFame(() => active);
    };
    const scheduleReload = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        reloadTimer = null;
        load();
      }, 300);
    };

    load();
    const channel = supabase
      ?.channel("public-hall-of-fame")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hall_of_fame" },
        scheduleReload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        scheduleReload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "champion_teams" },
        scheduleReload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "team_members" },
        scheduleReload,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(`La suscripción en tiempo real del Salón terminó con estado ${status}.`);
        }
      });

    return () => {
      active = false;
      if (reloadTimer) clearTimeout(reloadTimer);
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [loadHallOfFame]);

  return (
    <section id="salon" className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
      <img
        src={solgaleo}
        alt=""
        aria-hidden
        loading="lazy"
        width={512}
        height={512}
        className="pointer-events-none absolute -left-12 top-20 z-0 w-40 animate-float-slow opacity-15 sm:left-0 sm:top-24 sm:w-48 sm:opacity-20 md:top-32 md:w-64 lg:top-40 lg:w-72 lg:opacity-25"
      />
      <img
        src={lunala}
        alt=""
        aria-hidden
        loading="lazy"
        width={512}
        height={512}
        className="pointer-events-none absolute -right-12 top-32 z-0 w-44 animate-float-slow opacity-15 sm:right-0 sm:top-40 sm:w-52 sm:opacity-20 md:top-56 md:w-72 lg:top-72 lg:w-80 lg:opacity-25"
        style={{ animationDelay: "2s" }}
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold">
            <Crown className="h-3.5 w-3.5" /> LEGADO
          </div>
          <h2 className="mb-4 font-display text-3xl text-gold-gradient sm:text-4xl md:text-6xl">
            SALÓN DE LA FAMA
          </h2>
          <p className="px-4 text-sm text-muted-foreground md:text-base">
            Toca una tarjeta para ver los detalles del torneo.
          </p>
        </div>

        {loading && (
          <p className="text-center text-sm text-muted-foreground" aria-live="polite">
            Cargando Salón de la Fama...
          </p>
        )}
        {error && (
          <p
            className="card-nebula mx-auto max-w-2xl rounded-2xl p-5 text-sm text-pink"
            role="alert"
          >
            {error}
          </p>
        )}
        {!loading && !error && champs.length === 0 && (
          <p className="card-nebula mx-auto max-w-2xl rounded-2xl p-5 text-center text-sm text-muted-foreground">
            Todavía no hay ediciones en el Salón de la Fama.
          </p>
        )}
        {!error && champs.length > 0 && (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 sm:gap-6">
            {champs.map((champ) => (
              <ChampionCard key={champ.id} champ={champ} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function TournamentLogo({ champ }: { readonly champ: Champion }) {
  if (champ.logoSrc) {
    return (
      <img
        src={champ.logoSrc}
        alt={`Logo Copa Nebula ${champ.volume}`}
        width={160}
        height={160}
        loading="lazy"
        decoding="async"
        onError={(event) => {
          event.currentTarget.src = "/images/copa-nebula-v5.svg";
        }}
        className="h-full w-full object-cover object-center"
      />
    );
  }

  return (
    <div className="relative grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_30%,oklch(0.55_0.22_305/0.9),oklch(0.15_0.05_290)_70%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,oklch(0.83_0.16_85/0.4),transparent_60%)] opacity-40" />
      <Sparkles className="absolute left-2 top-2 h-3 w-3 text-gold/70" />
      <Sparkles className="absolute bottom-3 right-3 h-2.5 w-2.5 text-pink/70" />
      <div className="relative text-center">
        <div className="text-[9px] font-bold tracking-[0.3em] text-gold/90">COPA</div>
        <div className="font-display text-2xl leading-none text-gold-gradient sm:text-3xl">
          {champ.volume}
        </div>
        <div className="mt-0.5 text-[8px] tracking-[0.25em] text-white/70">NEBULA</div>
      </div>
    </div>
  );
}

function TeamRoster({ members }: { readonly members: TeamMember[] }) {
  return (
    <div className="grid grid-cols-6 place-items-center gap-1.5 sm:gap-2">
      {members.map((member, index) => (
        <div
          key={`${member.id ?? "pokemon"}-${index}`}
          className="group/poke flex flex-col items-center"
        >
          <div
            title={member.name}
            className="relative inline-flex items-center justify-center overflow-hidden rounded-md bg-background/60 transition-all hover:shadow-[0_0_16px_oklch(0.83_0.16_85/0.5)]"
          >
            {member.id ? (
              <img
                src={`${PMD_PORTRAIT}/${String(member.id).padStart(4, "0")}/Normal.png`}
                alt={member.name}
                loading="lazy"
                decoding="async"
                width={40}
                height={40}
                onError={(event) => {
                  event.currentTarget.src = "/images/tezcat-winner.svg";
                }}
                style={{ imageRendering: "pixelated" }}
                className="block h-10 w-10 object-contain sm:h-12 sm:w-12"
              />
            ) : (
              <span className="grid h-10 w-10 place-items-center font-display text-gold sm:h-12 sm:w-12">
                {member.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] border border-gold/30 group-hover/poke:border-gold" />
          </div>
          <div className="mt-1 max-w-16 truncate text-center text-[9px] text-muted-foreground">
            {member.name}
          </div>
        </div>
      ))}
    </div>
  );
}

function TeamPasteList({
  heading,
  teams,
}: {
  readonly heading: string;
  readonly teams: TeamPaste[];
}) {
  return (
    <section className="space-y-5">
      <h3 className="text-[10px] font-bold tracking-[0.3em] text-gold/80">{heading}</h3>
      {teams.map((team) => (
        <div key={team.label}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10px] font-bold tracking-[0.3em] text-gold/80">
              {team.label.toUpperCase()}
            </div>
            {team.url && (
              <a
                href={team.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-3 py-1.5 text-[10px] font-bold tracking-wider text-gold transition-colors hover:bg-gold/10"
              >
                VER EN {team.url.includes("pokepast.es") ? "POKÉPASTE" : "POKÉMON SHOWDOWN"}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          {team.members.length > 0 ? (
            <TeamRoster members={team.members} />
          ) : (
            <p className="text-xs italic text-muted-foreground">
              Abre el enlace para ver el equipo completo.
            </p>
          )}
        </div>
      ))}
    </section>
  );
}

function ChampionCard({ champ }: { readonly champ: Champion }) {
  const [open, setOpen] = useState(false);
  const isOngoing = champ.status === "ongoing";
  const avatarSrc =
    champ.avatarUrl ||
    `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(champ.avatarSeed)}&backgroundColor=6b21a8,7c3aed,9333ea`;

  return (
    <article
      className={`group card-nebula relative overflow-hidden rounded-2xl transition-all duration-500 ${
        open
          ? "ring-2 ring-gold/60 shadow-[0_0_40px_oklch(0.83_0.16_85/0.25)]"
          : "hover:-translate-y-1"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/40" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-primary/30 blur-3xl" />

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="relative w-full rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:p-6"
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
          <div className="relative shrink-0">
            <div className="btn-gold h-16 w-16 rounded-xl p-[2px] sm:h-20 sm:w-20">
              <div className="h-full w-full overflow-hidden rounded-[10px] bg-background">
                <TournamentLogo champ={champ} />
              </div>
            </div>
            {isOngoing && (
              <span className="absolute -right-1 -top-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-pink" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.3em] text-gold/80">
                COPA NEBULA
              </span>
              <span className="text-[10px] font-black text-gold">{champ.volume}</span>
            </div>
            <div className="truncate font-display text-lg text-foreground sm:text-xl">
              {champ.game}
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {playersLabel(champ.playersCount)}
              </span>
              {isOngoing ? (
                <span className="font-bold tracking-wider text-pink">EN CURSO</span>
              ) : (
                <span className="flex min-w-0 items-center gap-1 truncate text-gold">
                  <Trophy className="h-3 w-3 shrink-0" />
                  <span className="truncate">{champ.handle}</span>
                </span>
              )}
            </div>
          </div>

          <ChevronDown
            className={`h-5 w-5 shrink-0 text-gold transition-transform duration-500 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows] duration-500 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="relative px-4 pb-5 pt-1 sm:px-6 sm:pb-6">
            <div className="mb-4 h-px w-full bg-gradient-to-r from-transparent via-gold/50 to-transparent" />

            <div
              className={`mb-5 grid grid-cols-1 gap-3 ${
                champ.runnerUp ? "sm:grid-cols-3" : "sm:grid-cols-2"
              }`}
            >
              <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80">
                  <Trophy className="h-3 w-3" /> GANADOR
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-gold/40 bg-background">
                    <img
                      src={avatarSrc}
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.src = "/images/tezcat-winner.svg";
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="truncate font-display text-base text-foreground">
                    {champ.handle}
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80">
                  <Gamepad2 className="h-3 w-3" /> JUEGO
                </div>
                <div className="truncate font-display text-base text-foreground">{champ.game}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {playersLabel(champ.playersCount)}
                </div>
              </div>
              {champ.runnerUp && (
                <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80">
                    <Medal className="h-3 w-3" /> SUBCAMPEÓN
                  </div>
                  <div className="truncate font-display text-base text-foreground">
                    {champ.runnerUp.handle}
                  </div>
                </div>
              )}
            </div>

            {champ.teams.length > 0 ? (
              <TeamPasteList
                heading={champ.teams.length === 1 ? "EQUIPO DEL CAMPEÓN" : "EQUIPOS DEL CAMPEÓN"}
                teams={champ.teams}
              />
            ) : (
              <div className="py-3 text-center text-xs italic text-muted-foreground">
                {isOngoing
                  ? "El torneo aún está en curso. ¡Pronto conoceremos al equipo campeón!"
                  : "Equipo campeón pendiente de añadir."}
              </div>
            )}
            {champ.runnerUp && (
              <div className="mt-6 border-t border-gold/20 pt-5">
                <TeamPasteList
                  heading={`EQUIPOS DEL SUBCAMPEÓN · ${champ.runnerUp.handle}`}
                  teams={champ.runnerUp.teams}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
