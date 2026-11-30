import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Gift,
  Gavel,
  Gauge,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Swords,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type CombatRuleGroup = Database["public"]["Tables"]["combat_rule_groups"]["Row"];
type CombatRule = Database["public"]["Tables"]["combat_rules"]["Row"];
type CombatRewardGroup = Database["public"]["Tables"]["combat_reward_groups"]["Row"];
type CombatReward = Database["public"]["Tables"]["combat_rewards"]["Row"];
type RouletteItem = Database["public"]["Tables"]["combat_roulette_items"]["Row"];
type CombatRuleSection = CombatRuleGroup & { rules: CombatRule[] };
type CombatRewardSection = CombatRewardGroup & { rewards: CombatReward[] };

const RULE_ICONS: Record<CombatRuleGroup["icon_name"], LucideIcon> = {
  swords: Swords,
  shield: Shield,
  gauge: Gauge,
  sparkles: Sparkles,
  gavel: Gavel,
};

const REWARD_ICONS: Record<CombatRewardGroup["icon_name"], LucideIcon> = {
  trophy: Trophy,
  skull: Skull,
  "shield-check": ShieldCheck,
};

const REWARD_ICON_CLASSES: Record<CombatRewardGroup["icon_name"], string> = {
  trophy: "text-emerald-400",
  skull: "text-rose-400",
  "shield-check": "text-muted-foreground",
};

function RulesAccordion({ sections }: { sections: CombatRuleSection[] }) {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!initialized && sections.length > 0) {
      setOpenSection(sections[0].id);
      setInitialized(true);
    }
  }, [initialized, sections]);

  return (
    <div className="mt-10">
      <div className="mb-8 text-center">
        <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">NORMATIVA</div>
        <h3 className="font-display text-2xl text-purple-gradient sm:text-3xl md:text-4xl">
          REGLAS DE COMBATE
        </h3>
      </div>

      <div className="card-nebula rounded-3xl border border-gold/15 bg-background/40 p-4 shadow-xl md:p-8">
        <div className="space-y-3">
          {sections.map((section) => {
            const isOpen = openSection === section.id;
            const RuleIcon = RULE_ICONS[section.icon_name];
            return (
              <div
                key={section.id}
                className="overflow-hidden rounded-2xl border border-gold/10 bg-background/60"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenSection(isOpen ? null : section.id)}
                  className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-gold/5"
                >
                  <span className="flex items-center gap-3">
                    <RuleIcon className="h-5 w-5 text-gold" />
                    <span className="font-display text-base text-white sm:text-lg">
                      {section.title}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-gold transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-0">
                    <ul className="space-y-3">
                      {section.rules.map((rule) => (
                        <li
                          key={rule.id}
                          className="flex gap-3 text-sm leading-relaxed text-muted-foreground"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                          <span>{rule.body}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
          {sections.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">
              Todavía no hay reglas de combate publicadas para esta edición.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function RewardsSection({
  groups,
  rouletteItems,
  absenceRewardNote,
}: {
  groups: CombatRewardSection[];
  rouletteItems: RouletteItem[];
  absenceRewardNote: string;
}) {
  return (
    <div className="mt-10">
      <div className="mb-8 text-center">
        <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">PREMIOS</div>
        <h3 className="font-display text-2xl text-purple-gradient sm:text-3xl md:text-4xl">
          RECOMPENSAS DE COMBATE
        </h3>
      </div>

      <div className="card-nebula space-y-8 rounded-3xl border border-gold/15 bg-background/40 p-4 shadow-xl md:p-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {groups.map((group) => {
            const RewardIcon = REWARD_ICONS[group.icon_name];
            return (
              <div
                key={group.id}
                className="rounded-2xl border border-gold/10 bg-background/60 p-4"
              >
                <div className="mb-3 flex items-center gap-2">
                  <RewardIcon className={`h-5 w-5 ${REWARD_ICON_CLASSES[group.icon_name]}`} />
                  <span className="font-display text-base text-white sm:text-lg">
                    {group.title}
                  </span>
                </div>
                <ul className="space-y-2">
                  {group.rewards.map((reward) => (
                    <li
                      key={reward.id}
                      className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      <span>{reward.body}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Todavía no hay recompensas publicadas para esta edición.
            </p>
          )}
        </div>

        {absenceRewardNote && (
          <p className="rounded-xl border border-gold/10 bg-background/60 p-4 text-sm leading-relaxed text-muted-foreground">
            {absenceRewardNote}
          </p>
        )}

        <div className="rounded-2xl border border-gold/10 bg-background/60 p-4 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Gift className="h-5 w-5 text-gold" />
            <span className="font-display text-base text-white sm:text-lg">Ruleta</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rouletteItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-xl border border-gold/5 bg-background/40 px-3 py-2 text-sm text-muted-foreground"
              >
                <Target className="h-3.5 w-3.5 shrink-0 text-gold/70" />
                <span>{item.body}</span>
              </div>
            ))}
          </div>
          {rouletteItems.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Todavía no hay premios cargados en la ruleta.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function TournamentCalendar() {
  const [ruleSections, setRuleSections] = useState<CombatRuleSection[]>([]);
  const [rewardSections, setRewardSections] = useState<CombatRewardSection[]>([]);
  const [rouletteItems, setRouletteItems] = useState<RouletteItem[]>([]);
  const [absenceRewardNote, setAbsenceRewardNote] = useState("");
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCombatData = useCallback(async (showLoading = true) => {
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
      ruleGroupResult,
      ruleResult,
      rewardGroupResult,
      rewardResult,
      rouletteResult,
      settingsResult,
    ] = await Promise.all([
      client.from("tournaments").select("*").order("created_at", { ascending: false }),
      client.from("combat_rule_groups").select("*").order("order_index", { ascending: true }),
      client.from("combat_rules").select("*").order("order_index", { ascending: true }),
      client.from("combat_reward_groups").select("*").order("order_index", { ascending: true }),
      client.from("combat_rewards").select("*").order("order_index", { ascending: true }),
      client.from("combat_roulette_items").select("*").order("order_index", { ascending: true }),
      client.from("combat_settings").select("*"),
    ]);

    const queryError =
      tournamentResult.error ??
      ruleGroupResult.error ??
      ruleResult.error ??
      rewardGroupResult.error ??
      rewardResult.error ??
      rouletteResult.error ??
      settingsResult.error;
    if (
      queryError ||
      !tournamentResult.data ||
      !ruleGroupResult.data ||
      !ruleResult.data ||
      !rewardGroupResult.data ||
      !rewardResult.data ||
      !rouletteResult.data ||
      !settingsResult.data
    ) {
      console.error(
        "No se pudieron cargar las reglas y recompensas de combate.",
        queryError ?? new Error("Supabase devolvió datos incompletos."),
      );
      setError(
        "No se pudieron cargar las reglas y recompensas. Comprueba que la migración de Combates esté aplicada.",
      );
      setLoading(false);
      return;
    }

    const orderedTournaments = [...tournamentResult.data].sort((left, right) =>
      left.volume.localeCompare(right.volume, undefined, { numeric: true, sensitivity: "base" }),
    );
    const selectedTournament =
      orderedTournaments.find((item) => item.status === "ongoing") ??
      orderedTournaments.find((item) => item.status === "upcoming") ??
      orderedTournaments[0] ??
      null;
    setTournament(selectedTournament);
    setRuleSections(
      selectedTournament
        ? ruleGroupResult.data
            .filter((group) => group.tournament_id === selectedTournament.id)
            .map((group) => ({
              ...group,
              rules: ruleResult.data.filter((rule) => rule.group_id === group.id),
            }))
        : [],
    );
    setRewardSections(
      selectedTournament
        ? rewardGroupResult.data
            .filter((group) => group.tournament_id === selectedTournament.id)
            .map((group) => ({
              ...group,
              rewards: rewardResult.data.filter((reward) => reward.group_id === group.id),
            }))
        : [],
    );
    setRouletteItems(
      selectedTournament
        ? rouletteResult.data.filter((item) => item.tournament_id === selectedTournament.id)
        : [],
    );
    setAbsenceRewardNote(
      settingsResult.data.find((item) => item.tournament_id === selectedTournament?.id)
        ?.absence_reward_note ?? "",
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCombatData();
    const client = supabase;
    if (!client) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void loadCombatData(false), 300);
    };
    const channel = client
      .channel("public-combat-rules-rewards")
      .on("postgres_changes", { event: "*", schema: "public", table: "tournaments" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "combat_rule_groups" },
        refresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "combat_rules" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "combat_reward_groups" },
        refresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "combat_rewards" }, refresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "combat_roulette_items" },
        refresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "combat_settings" }, refresh)
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [loadCombatData]);

  return (
    <section id="calendario" className="relative px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center sm:mb-14">
          <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">COMBATES</div>
          <h2 className="mb-4 font-display text-3xl text-purple-gradient sm:text-4xl md:text-6xl">
            PRÓXIMAMENTE
          </h2>
          <p className="px-4 text-sm text-muted-foreground md:text-base">
            Los emparejamientos y la información de playoffs están por definirse.
          </p>
        </div>

        <div className="card-nebula rounded-3xl border border-gold/15 bg-background/40 p-8 text-center shadow-xl sm:p-12">
          <CalendarDays className="mx-auto mb-4 h-10 w-10 text-gold" />
          <p className="font-display text-lg text-gold sm:text-xl">Próximamente por definir</p>
          <p className="mt-2 text-sm text-muted-foreground">
            El calendario de enfrentamientos y la información de playoffs se publicarán más
            adelante.
          </p>
        </div>

        {error && (
          <p
            className="mt-6 rounded-xl border border-pink/30 bg-pink/5 p-3 text-sm text-pink"
            role="alert"
          >
            {error}
          </p>
        )}
        {loading && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Cargando reglas y recompensas...
          </p>
        )}
        {!loading && !error && !tournament && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Todavía no hay una edición de torneo configurada.
          </p>
        )}
        {tournament && (
          <p className="mt-6 text-center text-[10px] font-bold tracking-[0.3em] text-gold/70">
            EDICIÓN {tournament.volume} · {tournament.game}
          </p>
        )}

        <RulesAccordion sections={ruleSections} />
        <RewardsSection
          groups={rewardSections}
          rouletteItems={rouletteItems}
          absenceRewardNote={absenceRewardNote}
        />
      </div>
    </section>
  );
}
