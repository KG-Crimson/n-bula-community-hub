import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Ban,
  BookOpenText,
  ChevronDown,
  Gavel,
  MapPin,
  Repeat,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Stage = Database["public"]["Tables"]["adventure_stages"]["Row"];
type Milestone = Database["public"]["Tables"]["stage_milestones"]["Row"];
type StageRoute = Database["public"]["Tables"]["stage_routes"]["Row"];
type PlayoffZone = Database["public"]["Tables"]["playoff_zones"]["Row"];
type RuleGroup = Database["public"]["Tables"]["rule_groups"]["Row"];
type Rule = Database["public"]["Tables"]["rules"]["Row"];
type AdventureStage = Stage & { milestones: Milestone[]; routes: StageRoute[] };
type AdventureTournament = Tournament & { stages: AdventureStage[] };
type AdventureRuleGroup = RuleGroup & { rules: Rule[] };

const RULE_ICONS: Record<RuleGroup["icon_name"], LucideIcon> = {
  shield: Shield,
  swords: Swords,
  ban: Ban,
  "shield-alert": ShieldAlert,
  sparkles: Sparkles,
  gavel: Gavel,
  trophy: Trophy,
};

export const Route = createFileRoute("/aventura")({
  head: () => ({
    meta: [
      { title: "Aventura — Nébula" },
      {
        name: "description",
        content: "Recorrido, levelcaps, rutas de captura y reglas de la aventura Nébula.",
      },
      { property: "og:title", content: "Aventura — Nébula" },
      {
        property: "og:description",
        content: "Consulta tramos, zonas de playoffs y reglamento de la aventura.",
      },
    ],
  }),
  component: AventuraPage,
});

function AventuraPage() {
  const [tournaments, setTournaments] = useState<AdventureTournament[]>([]);
  const [playoffZones, setPlayoffZones] = useState<PlayoffZone[]>([]);
  const [ruleGroups, setRuleGroups] = useState<AdventureRuleGroup[]>([]);
  const [openRuleGroup, setOpenRuleGroup] = useState<string | null>(null);
  const [rulesInitialized, setRulesInitialized] = useState(false);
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
    const [
      tournamentResult,
      stageResult,
      milestoneResult,
      routeResult,
      zoneResult,
      groupResult,
      ruleResult,
    ] = await Promise.all([
      client.from("tournaments").select("*").order("created_at", { ascending: false }),
      client.from("adventure_stages").select("*").order("order_index", { ascending: true }),
      client.from("stage_milestones").select("*").order("order_index", { ascending: true }),
      client.from("stage_routes").select("*").order("order_index", { ascending: true }),
      client.from("playoff_zones").select("*").order("order_index", { ascending: true }),
      client.from("rule_groups").select("*").order("order_index", { ascending: true }),
      client.from("rules").select("*").order("order_index", { ascending: true }),
    ]);

    const queryError =
      tournamentResult.error ??
      stageResult.error ??
      milestoneResult.error ??
      routeResult.error ??
      zoneResult.error ??
      groupResult.error ??
      ruleResult.error;
    if (
      queryError ||
      !tournamentResult.data ||
      !stageResult.data ||
      !milestoneResult.data ||
      !routeResult.data ||
      !zoneResult.data ||
      !groupResult.data ||
      !ruleResult.data
    ) {
      console.error(
        "No se pudo cargar la aventura.",
        queryError ?? new Error("Supabase devolvió datos incompletos."),
      );
      setError(
        "No se pudo cargar la aventura. Comprueba que la migración correspondiente esté aplicada.",
      );
      setLoading(false);
      return;
    }

    const milestonesByStage = new Map<string, Milestone[]>();
    for (const milestone of milestoneResult.data) {
      const current = milestonesByStage.get(milestone.stage_id) ?? [];
      current.push(milestone);
      milestonesByStage.set(milestone.stage_id, current);
    }
    const routesByStage = new Map<string, StageRoute[]>();
    for (const route of routeResult.data) {
      const current = routesByStage.get(route.stage_id) ?? [];
      current.push(route);
      routesByStage.set(route.stage_id, current);
    }
    const stagesByTournament = new Map<string, AdventureStage[]>();
    for (const stage of stageResult.data) {
      const current = stagesByTournament.get(stage.tournament_id) ?? [];
      current.push({
        ...stage,
        milestones: milestonesByStage.get(stage.id) ?? [],
        routes: routesByStage.get(stage.id) ?? [],
      });
      stagesByTournament.set(stage.tournament_id, current);
    }
    const rulesByGroup = new Map<string, Rule[]>();
    for (const rule of ruleResult.data) {
      const current = rulesByGroup.get(rule.group_id) ?? [];
      current.push(rule);
      rulesByGroup.set(rule.group_id, current);
    }
    const groupsByTournament = new Map<string, AdventureRuleGroup[]>();
    for (const group of groupResult.data) {
      const current = groupsByTournament.get(group.tournament_id) ?? [];
      current.push({ ...group, rules: rulesByGroup.get(group.id) ?? [] });
      groupsByTournament.set(group.tournament_id, current);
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
          stages: stagesByTournament.get(tournament.id) ?? [],
        }))
        .filter((tournament) => tournament.stages.length > 0),
    );
    setPlayoffZones(zoneResult.data);
    setRuleGroups(
      groupResult.data.map((group) => ({
        ...group,
        rules: rulesByGroup.get(group.id) ?? [],
      })),
    );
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
      .channel("public-adventure")
      .on("postgres_changes", { event: "*", schema: "public", table: "tournaments" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "adventure_stages" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "stage_milestones" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "stage_routes" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "playoff_zones" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "rule_groups" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "rules" }, refresh)
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [loadData]);

  const tournament =
    tournaments.find((entry) => entry.status === "ongoing") ??
    tournaments.find((entry) => entry.status === "upcoming") ??
    tournaments[0];
  const tournamentZones = playoffZones.filter((zone) => zone.tournament_id === tournament?.id);
  const tournamentRuleGroups = ruleGroups.filter((group) => group.tournament_id === tournament?.id);

  useEffect(() => {
    if (!rulesInitialized && tournamentRuleGroups.length > 0) {
      setOpenRuleGroup(tournamentRuleGroups[0].id);
      setRulesInitialized(true);
    }
  }, [rulesInitialized, tournamentRuleGroups]);

  return (
    <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 text-center">
          <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold">
            <Sparkles className="h-3.5 w-3.5" />
            TORNEO {tournament?.volume}
          </div>
          <h1 className="font-display text-4xl text-purple-gradient sm:text-5xl md:text-6xl">
            RECORRIDO INSULAR
          </h1>
          {tournament && (
            <p className="mt-2 text-xs font-semibold tracking-widest text-gold/80">
              {tournament.game}
            </p>
          )}
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground">
            Sigue los tramos del recorrido, revisa los levelcaps y descubre las zonas disponibles
            para capturar.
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
          <p className="text-center text-sm text-muted-foreground">Cargando aventura...</p>
        )}
        {!loading && !error && !tournament && (
          <p className="text-center text-sm text-muted-foreground">
            Todavía no hay un recorrido registrado.
          </p>
        )}

        {tournament && (
          <>
            <div className="space-y-6">
              {tournament.stages.map((stage) => (
                <article
                  key={stage.id}
                  className="card-nebula relative overflow-hidden rounded-2xl p-4 sm:p-6"
                >
                  <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/30" />
                  <div className="relative">
                    <header className="mb-5 flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold/10 font-display text-lg text-gold">
                        {stage.number}
                      </span>
                      <h2 className="font-display text-2xl text-gold">TRAMO {stage.number}</h2>
                    </header>

                    <div className="grid gap-5 lg:grid-cols-[minmax(220px,0.7fr)_minmax(0,1.3fr)]">
                      <section className="rounded-xl border border-gold/20 bg-background/40 p-4">
                        <h3 className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.25em] text-gold/80">
                          <Swords className="h-3.5 w-3.5" />
                          LEVELCAPS
                        </h3>
                        <ul className="space-y-2">
                          {stage.milestones.map((milestone) => (
                            <li
                              key={milestone.id}
                              className="flex items-center justify-between gap-3 rounded-lg bg-background/50 px-3 py-2.5"
                            >
                              <span className="flex min-w-0 items-center gap-2 text-sm text-foreground/90">
                                {milestone.name === "Combate" ? (
                                  <Swords className="h-3.5 w-3.5 shrink-0 text-pink" />
                                ) : (
                                  <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
                                )}
                                <span className="truncate">{milestone.name}</span>
                              </span>
                              <span className="shrink-0 rounded-full border border-gold/30 px-2.5 py-1 text-[10px] font-bold tracking-wider text-gold">
                                Nv. {milestone.level_cap}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>

                      <section className="rounded-xl border border-gold/20 bg-background/40 p-4">
                        <h3 className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.25em] text-gold/80">
                          <MapPin className="h-3.5 w-3.5" />
                          RUTAS DISPONIBLES PARA CAPTURAR
                        </h3>
                        <ol className="grid gap-1.5 sm:grid-cols-2">
                          {stage.routes.map((route, index) => (
                            <li
                              key={route.id}
                              className="flex items-start gap-2 rounded-lg bg-background/50 px-2.5 py-2 text-xs text-foreground/85"
                            >
                              <span className="w-5 shrink-0 pt-0.5 text-right font-mono text-[10px] text-gold/65">
                                {index + 1}.
                              </span>
                              <span>{route.name}</span>
                            </li>
                          ))}
                        </ol>
                      </section>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <section className="card-nebula relative mt-8 overflow-hidden rounded-2xl p-4 sm:p-6">
              <div className="pointer-events-none absolute inset-0 rounded-2xl border border-pink/30" />
              <div className="relative">
                <h2 className="mb-4 flex items-center gap-2 font-display text-2xl text-pink">
                  <Trophy className="h-5 w-5" />
                  PLAYOFFS
                </h2>
                <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {tournamentZones.map((zone, index) => (
                    <li
                      key={zone.id}
                      className="flex items-center gap-3 rounded-xl border border-pink/20 bg-background/40 px-3 py-3 text-sm text-foreground/90"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pink/10 font-mono text-xs text-pink">
                        {index + 1}
                      </span>
                      {zone.name}
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <aside className="mt-5 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
              <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <p className="text-sm text-foreground/85">
                En el Centro Pokémon, los intercambios random están habilitados.
                <span className="ml-1 text-muted-foreground">Un NPC puede cambiar.</span>
              </p>
            </aside>

            <section className="card-nebula relative mt-8 overflow-hidden rounded-2xl p-4 sm:p-6">
              <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/30" />
              <div className="relative">
                <header className="mb-6 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold">
                    <BookOpenText className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">
                      AVENTURA · RANDOM NUZLOCKE
                    </div>
                    <h2 className="font-display text-xl text-gold sm:text-2xl">
                      REGLAMENTO DEL TORNEO
                    </h2>
                  </div>
                </header>

                <div className="space-y-3">
                  {tournamentRuleGroups.map((group) => {
                    const RuleIcon = RULE_ICONS[group.icon_name];
                    return (
                      <section
                        key={group.id}
                        className="overflow-hidden rounded-2xl border border-gold/10 bg-background/60"
                      >
                        <button
                          type="button"
                          aria-expanded={openRuleGroup === group.id}
                          onClick={() =>
                            setOpenRuleGroup(openRuleGroup === group.id ? null : group.id)
                          }
                          className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-gold/5"
                        >
                          <span className="flex items-center gap-3">
                            <RuleIcon className="h-5 w-5 text-gold" />
                            <span className="font-display text-base text-white sm:text-lg">
                              {group.title}
                            </span>
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 text-gold transition-transform duration-300 ${
                              openRuleGroup === group.id ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {openRuleGroup === group.id && (
                          <ul className="space-y-3 px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                            {group.rules.map((rule) => (
                              <li key={rule.id} className="flex gap-3">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                                <span>{rule.body}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>
                    );
                  })}
                  {!loading && tournamentRuleGroups.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Todavía no hay reglas registradas para esta edición.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </section>
  );
}
