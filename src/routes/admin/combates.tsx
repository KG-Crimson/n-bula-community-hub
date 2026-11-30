import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenText, Gift, Gavel, Plus, Save, Swords, Trash2 } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type RuleGroup = Database["public"]["Tables"]["combat_rule_groups"]["Row"];
type CombatRule = Database["public"]["Tables"]["combat_rules"]["Row"];
type RewardGroup = Database["public"]["Tables"]["combat_reward_groups"]["Row"];
type CombatReward = Database["public"]["Tables"]["combat_rewards"]["Row"];
type RouletteItem = Database["public"]["Tables"]["combat_roulette_items"]["Row"];
type CombatSettings = Database["public"]["Tables"]["combat_settings"]["Row"];
type RuleIcon = RuleGroup["icon_name"];
type RewardIcon = RewardGroup["icon_name"];
type OrderedText = { id: string; body: string; order_index: number };
type GroupDraft = { title: string; icon_name: RuleIcon; order_index: string };
type RewardGroupDraft = { title: string; icon_name: RewardIcon; order_index: string };
type TextDraft = { body: string; order_index: string };

const RULE_ICONS: { value: RuleIcon; label: string }[] = [
  { value: "swords", label: "Espadas" },
  { value: "shield", label: "Escudo" },
  { value: "gauge", label: "Medidor" },
  { value: "sparkles", label: "Destellos" },
  { value: "gavel", label: "Mazo" },
];

const REWARD_ICONS: { value: RewardIcon; label: string }[] = [
  { value: "trophy", label: "Trofeo" },
  { value: "skull", label: "Calavera" },
  { value: "shield-check", label: "Escudo" },
];

const nextOrderIndex = (items: { order_index: number }[]) =>
  Math.max(-1, ...items.map((item) => item.order_index)) + 1;

export const Route = createFileRoute("/admin/combates")({
  component: AdminCombatesPage,
});

function OrderedTextEditor<T extends OrderedText>({
  title,
  addLabel,
  placeholder,
  maxLength,
  items,
  saving,
  onAdd,
  onSave,
  onDelete,
}: {
  title: string;
  addLabel: string;
  placeholder: string;
  maxLength: number;
  items: T[];
  saving: boolean;
  onAdd: (body: string, orderIndex: number) => Promise<boolean>;
  onSave: (item: T, body: string, orderIndex: number) => Promise<boolean>;
  onDelete: (item: T) => Promise<boolean>;
}) {
  const [drafts, setDrafts] = useState<Record<string, TextDraft>>({});
  const [newBody, setNewBody] = useState("");

  return (
    <div>
      <h3 className="mb-3 text-xs font-bold tracking-widest text-gold/80">{title}</h3>
      <div className="space-y-3">
        {items.map((item) => {
          const draft = drafts[item.id] ?? {
            body: item.body,
            order_index: String(item.order_index),
          };
          return (
            <div
              key={item.id}
              className="grid gap-2 rounded-xl border border-gold/10 p-3 sm:grid-cols-[1fr_80px_auto_auto]"
            >
              <textarea
                className="w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60"
                aria-label={title}
                maxLength={maxLength}
                value={draft.body}
                onChange={(event) =>
                  setDrafts({
                    ...drafts,
                    [item.id]: { ...draft, body: event.target.value },
                  })
                }
              />
              <input
                className="w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60"
                aria-label={`Orden de ${title.toLowerCase()}`}
                type="number"
                min="0"
                step="1"
                value={draft.order_index}
                onChange={(event) =>
                  setDrafts({
                    ...drafts,
                    [item.id]: { ...draft, order_index: event.target.value },
                  })
                }
              />
              <button
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gold/20 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:opacity-50"
                type="button"
                onClick={() => void onSave(item, draft.body, Number(draft.order_index))}
                disabled={saving}
                aria-label={`Guardar ${title.toLowerCase()}`}
              >
                <Save size={14} />
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-pink/20 px-3 py-2 text-xs font-semibold text-pink transition hover:bg-pink/10 disabled:opacity-50"
                type="button"
                onClick={() => void onDelete(item)}
                disabled={saving}
                aria-label={`Eliminar ${title.toLowerCase()}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay elementos.</p>
        )}
      </div>
      <form
        className="mt-3 space-y-2"
        onSubmit={async (event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const body = newBody.trim();
          if (!body) return;
          if (await onAdd(body, nextOrderIndex(items))) setNewBody("");
        }}
      >
        <textarea
          className="min-h-20 w-full resize-y rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60"
          placeholder={placeholder}
          maxLength={maxLength}
          value={newBody}
          onChange={(event) => setNewBody(event.target.value)}
          required
        />
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-gold/20 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:opacity-50"
          type="submit"
          disabled={saving}
        >
          <Plus size={14} />
          {addLabel}
        </button>
      </form>
    </div>
  );
}

function AdminCombatesPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [ruleGroups, setRuleGroups] = useState<RuleGroup[]>([]);
  const [rules, setRules] = useState<CombatRule[]>([]);
  const [rewardGroups, setRewardGroups] = useState<RewardGroup[]>([]);
  const [rewards, setRewards] = useState<CombatReward[]>([]);
  const [rouletteItems, setRouletteItems] = useState<RouletteItem[]>([]);
  const [settings, setSettings] = useState<CombatSettings[]>([]);
  const [ruleGroupDrafts, setRuleGroupDrafts] = useState<Record<string, GroupDraft>>({});
  const [rewardGroupDrafts, setRewardGroupDrafts] = useState<Record<string, RewardGroupDraft>>({});
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedRuleGroupId, setSelectedRuleGroupId] = useState("");
  const [selectedRewardGroupId, setSelectedRewardGroupId] = useState("");
  const [newRuleGroup, setNewRuleGroup] = useState({ title: "", icon_name: "swords" as RuleIcon });
  const [newRewardGroup, setNewRewardGroup] = useState({
    title: "",
    icon_name: "trophy" as RewardIcon,
  });
  const [absenceNoteDraft, setAbsenceNoteDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(
    async (showLoading = true) => {
      const client = supabase;
      if (!client) {
        setError(supabaseConfigurationError);
        setLoading(false);
        return false;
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
          "No se pudieron cargar las reglas y recompensas para el panel.",
          queryError ?? new Error("Supabase devolvió datos incompletos."),
        );
        setError(
          "No se pudieron cargar los datos. Comprueba que la migración de Combates esté aplicada y que tu cuenta tenga rol de staff.",
        );
        setLoading(false);
        return false;
      }

      setTournaments(tournamentResult.data);
      setRuleGroups(ruleGroupResult.data);
      setRules(ruleResult.data);
      setRewardGroups(rewardGroupResult.data);
      setRewards(rewardResult.data);
      setRouletteItems(rouletteResult.data);
      setSettings(settingsResult.data);
      setRuleGroupDrafts(
        Object.fromEntries(
          ruleGroupResult.data.map((group) => [
            group.id,
            {
              title: group.title,
              icon_name: group.icon_name,
              order_index: String(group.order_index),
            },
          ]),
        ),
      );
      setRewardGroupDrafts(
        Object.fromEntries(
          rewardGroupResult.data.map((group) => [
            group.id,
            {
              title: group.title,
              icon_name: group.icon_name,
              order_index: String(group.order_index),
            },
          ]),
        ),
      );
      const sortedTournaments = [...tournamentResult.data].sort((left, right) =>
        left.volume.localeCompare(right.volume, undefined, {
          numeric: true,
          sensitivity: "base",
        }),
      );
      const nextTournamentId =
        (selectedTournamentId && sortedTournaments.some((item) => item.id === selectedTournamentId)
          ? selectedTournamentId
          : null) ??
        sortedTournaments.find((item) => item.status === "ongoing")?.id ??
        sortedTournaments.find((item) => item.status === "upcoming")?.id ??
        sortedTournaments[0]?.id ??
        "";
      setSelectedTournamentId(nextTournamentId);
      setAbsenceNoteDraft(
        settingsResult.data.find((item) => item.tournament_id === nextTournamentId)
          ?.absence_reward_note ?? "",
      );
      setSelectedRuleGroupId((current) =>
        current &&
        ruleGroupResult.data.some(
          (group) => group.id === current && group.tournament_id === nextTournamentId,
        )
          ? current
          : (ruleGroupResult.data.find((group) => group.tournament_id === nextTournamentId)?.id ??
            ""),
      );
      setSelectedRewardGroupId((current) =>
        current &&
        rewardGroupResult.data.some(
          (group) => group.id === current && group.tournament_id === nextTournamentId,
        )
          ? current
          : (rewardGroupResult.data.find((group) => group.tournament_id === nextTournamentId)?.id ??
            ""),
      );
      setLoading(false);
      return true;
    },
    [selectedTournamentId],
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedTournament = tournaments.find((item) => item.id === selectedTournamentId);
  const tournamentRuleGroups = ruleGroups.filter(
    (group) => group.tournament_id === selectedTournamentId,
  );
  const tournamentRewardGroups = rewardGroups.filter(
    (group) => group.tournament_id === selectedTournamentId,
  );
  const selectedRuleGroup = tournamentRuleGroups.find((group) => group.id === selectedRuleGroupId);
  const selectedRewardGroup = tournamentRewardGroups.find(
    (group) => group.id === selectedRewardGroupId,
  );
  const selectedRules = selectedRuleGroup
    ? rules.filter((item) => item.group_id === selectedRuleGroup.id)
    : [];
  const selectedRewards = selectedRewardGroup
    ? rewards.filter((item) => item.group_id === selectedRewardGroup.id)
    : [];
  const tournamentRouletteItems = rouletteItems.filter(
    (item) => item.tournament_id === selectedTournamentId,
  );
  const tournamentSettings = settings.find((item) => item.tournament_id === selectedTournamentId);

  async function mutate(
    label: string,
    successMessage: string,
    action: (client: NonNullable<typeof supabase>) => PromiseLike<{
      error: { message: string } | null;
    }>,
  ) {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return false;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: mutationError } = await action(client);
    if (mutationError) {
      console.error(label, mutationError);
      setError("No se pudo guardar el cambio. Verifica los datos e inténtalo de nuevo.");
      setSaving(false);
      return false;
    }
    if (await loadData(false)) setNotice(successMessage);
    setSaving(false);
    return true;
  }

  function showInvalidInput(message: string) {
    setError(message);
    setNotice(null);
    return false;
  }

  async function addRuleGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newRuleGroup.title.trim();
    if (!title) return showInvalidInput("Escribe el nombre del grupo de reglas.");
    const success = await mutate(
      "No se pudo crear el grupo de reglas.",
      "Grupo de reglas creado.",
      (client) =>
        client.from("combat_rule_groups").insert({
          tournament_id: selectedTournamentId,
          title,
          icon_name: newRuleGroup.icon_name,
          order_index: nextOrderIndex(tournamentRuleGroups),
        }),
    );
    if (success) setNewRuleGroup({ title: "", icon_name: "swords" });
  }

  async function saveRuleGroup(group: RuleGroup) {
    const draft = ruleGroupDrafts[group.id];
    if (!draft?.title.trim()) return showInvalidInput("El título del grupo no puede estar vacío.");
    const orderIndex = Number(draft.order_index);
    if (!Number.isInteger(orderIndex) || orderIndex < 0) {
      return showInvalidInput("El orden del grupo debe ser un entero no negativo.");
    }
    return mutate(
      "No se pudo actualizar el grupo de reglas.",
      "Grupo de reglas actualizado.",
      (client) =>
        client
          .from("combat_rule_groups")
          .update({
            title: draft.title.trim(),
            icon_name: draft.icon_name,
            order_index: orderIndex,
          })
          .eq("id", group.id),
    );
  }

  async function deleteRuleGroup(group: RuleGroup) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar "${group.title}" y todas sus reglas?`)) return false;
    return mutate("No se pudo eliminar el grupo de reglas.", "Grupo eliminado.", (client) =>
      client.from("combat_rule_groups").delete().eq("id", group.id),
    );
  }

  async function addRule(body: string, orderIndex: number) {
    if (!selectedRuleGroup) return false;
    return mutate("No se pudo añadir la regla.", "Regla añadida.", (client) =>
      client.from("combat_rules").insert({
        group_id: selectedRuleGroup.id,
        body,
        order_index: orderIndex,
      }),
    );
  }

  async function saveRule(item: CombatRule, body: string, orderIndex: number) {
    if (!body.trim()) return showInvalidInput("El texto de la regla no puede estar vacío.");
    if (!Number.isInteger(orderIndex) || orderIndex < 0) {
      return showInvalidInput("El orden de la regla debe ser un entero no negativo.");
    }
    return mutate("No se pudo actualizar la regla.", "Regla actualizada.", (client) =>
      client
        .from("combat_rules")
        .update({ body: body.trim(), order_index: orderIndex })
        .eq("id", item.id),
    );
  }

  async function deleteRule(item: CombatRule) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return false;
    }
    if (!window.confirm("¿Eliminar esta regla de combate?")) return false;
    return mutate("No se pudo eliminar la regla.", "Regla eliminada.", (client) =>
      client.from("combat_rules").delete().eq("id", item.id),
    );
  }

  async function addRewardGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newRewardGroup.title.trim();
    if (!title) return showInvalidInput("Escribe el nombre del grupo de recompensas.");
    const success = await mutate(
      "No se pudo crear el grupo de recompensas.",
      "Grupo de recompensas creado.",
      (client) =>
        client.from("combat_reward_groups").insert({
          tournament_id: selectedTournamentId,
          title,
          icon_name: newRewardGroup.icon_name,
          order_index: nextOrderIndex(tournamentRewardGroups),
        }),
    );
    if (success) setNewRewardGroup({ title: "", icon_name: "trophy" });
  }

  async function saveRewardGroup(group: RewardGroup) {
    const draft = rewardGroupDrafts[group.id];
    if (!draft?.title.trim()) return showInvalidInput("El nombre del grupo no puede estar vacío.");
    const orderIndex = Number(draft.order_index);
    if (!Number.isInteger(orderIndex) || orderIndex < 0) {
      return showInvalidInput("El orden del grupo debe ser un entero no negativo.");
    }
    return mutate(
      "No se pudo actualizar el grupo de recompensas.",
      "Grupo de recompensas actualizado.",
      (client) =>
        client
          .from("combat_reward_groups")
          .update({
            title: draft.title.trim(),
            icon_name: draft.icon_name,
            order_index: orderIndex,
          })
          .eq("id", group.id),
    );
  }

  async function deleteRewardGroup(group: RewardGroup) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar "${group.title}" y todas sus recompensas?`)) return false;
    return mutate("No se pudo eliminar el grupo de recompensas.", "Grupo eliminado.", (client) =>
      client.from("combat_reward_groups").delete().eq("id", group.id),
    );
  }

  async function addReward(body: string, orderIndex: number) {
    if (!selectedRewardGroup) return false;
    return mutate("No se pudo añadir la recompensa.", "Recompensa añadida.", (client) =>
      client.from("combat_rewards").insert({
        group_id: selectedRewardGroup.id,
        body,
        order_index: orderIndex,
      }),
    );
  }

  async function saveReward(item: CombatReward, body: string, orderIndex: number) {
    if (!body.trim()) return showInvalidInput("El texto de la recompensa no puede estar vacío.");
    if (!Number.isInteger(orderIndex) || orderIndex < 0) {
      return showInvalidInput("El orden de la recompensa debe ser un entero no negativo.");
    }
    return mutate("No se pudo actualizar la recompensa.", "Recompensa actualizada.", (client) =>
      client
        .from("combat_rewards")
        .update({ body: body.trim(), order_index: orderIndex })
        .eq("id", item.id),
    );
  }

  async function deleteReward(item: CombatReward) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return false;
    }
    if (!window.confirm("¿Eliminar esta recompensa?")) return false;
    return mutate("No se pudo eliminar la recompensa.", "Recompensa eliminada.", (client) =>
      client.from("combat_rewards").delete().eq("id", item.id),
    );
  }

  async function addRouletteItem(body: string, orderIndex: number) {
    return mutate("No se pudo añadir el premio.", "Premio de ruleta añadido.", (client) =>
      client.from("combat_roulette_items").insert({
        tournament_id: selectedTournamentId,
        body,
        order_index: orderIndex,
      }),
    );
  }

  async function saveRouletteItem(item: RouletteItem, body: string, orderIndex: number) {
    if (!body.trim()) return showInvalidInput("El texto del premio no puede estar vacío.");
    if (!Number.isInteger(orderIndex) || orderIndex < 0) {
      return showInvalidInput("El orden del premio debe ser un entero no negativo.");
    }
    return mutate("No se pudo actualizar el premio.", "Premio de ruleta actualizado.", (client) =>
      client
        .from("combat_roulette_items")
        .update({ body: body.trim(), order_index: orderIndex })
        .eq("id", item.id),
    );
  }

  async function deleteRouletteItem(item: RouletteItem) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return false;
    }
    if (!window.confirm(`¿Eliminar "${item.body}" de la ruleta?`)) return false;
    return mutate("No se pudo eliminar el premio.", "Premio de ruleta eliminado.", (client) =>
      client.from("combat_roulette_items").delete().eq("id", item.id),
    );
  }

  async function saveAbsenceNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = absenceNoteDraft.trim();
    if (!note) return showInvalidInput("Escribe la nota de victoria por ausencia.");
    return mutate(
      "No se pudo actualizar la nota de victoria por ausencia.",
      "Nota de victoria por ausencia actualizada.",
      (client) =>
        client.from("combat_settings").upsert(
          {
            tournament_id: selectedTournamentId,
            absence_reward_note: note,
          },
          { onConflict: "tournament_id" },
        ),
    );
  }

  const inputClass =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60";
  const actionClass =
    "inline-flex items-center gap-2 rounded-lg border border-gold/20 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:opacity-50";
  const sectionClass = "card-nebula rounded-2xl border border-gold/15 p-5 sm:p-6";

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Swords size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">COMBATES</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Administra reglas, recompensas, premios de ruleta y la nota de inasistencia. El calendario
          sigue publicándose por separado.
        </p>
      </header>

      {error && (
        <p
          className="mb-5 rounded-xl border border-pink/30 bg-pink/5 p-3 text-sm text-pink"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="mb-5 rounded-xl border border-gold/30 bg-gold/5 p-3 text-sm text-gold"
          role="status"
        >
          {notice}
        </p>
      )}
      {loading && (
        <p className="mb-5 text-sm text-muted-foreground">Cargando datos de combate...</p>
      )}

      <label className="mb-8 block max-w-lg">
        <span className="mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80">
          Edición del torneo
        </span>
        <select
          className={inputClass}
          value={selectedTournamentId}
          onChange={(event) => {
            setSelectedTournamentId(event.target.value);
            setAbsenceNoteDraft(
              settings.find((item) => item.tournament_id === event.target.value)
                ?.absence_reward_note ?? "",
            );
            setSelectedRuleGroupId("");
            setSelectedRewardGroupId("");
          }}
          disabled={loading}
        >
          <option value="">Selecciona una edición</option>
          {tournaments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.volume} · {item.game}
            </option>
          ))}
        </select>
      </label>

      {!loading && tournaments.length === 0 && (
        <p className={`${sectionClass} text-sm text-muted-foreground`}>
          Crea primero una edición desde el panel de Torneos.
        </p>
      )}

      {selectedTournament && (
        <div className="space-y-8">
          <section className={sectionClass}>
            <header className="mb-5 flex items-center gap-3">
              <BookOpenText className="text-gold" size={19} />
              <h2 className="font-display text-lg text-gold">REGLAS DE COMBATE</h2>
            </header>
            <form onSubmit={addRuleGroup} className="mb-5 grid gap-3 sm:grid-cols-[1fr_170px_auto]">
              <input
                className={inputClass}
                placeholder="Nombre del grupo"
                maxLength={120}
                value={newRuleGroup.title}
                onChange={(event) =>
                  setNewRuleGroup({ ...newRuleGroup, title: event.target.value })
                }
                required
              />
              <select
                className={inputClass}
                aria-label="Icono del grupo de reglas"
                value={newRuleGroup.icon_name}
                onChange={(event) => {
                  const icon = RULE_ICONS.find((item) => item.value === event.target.value);
                  if (icon) setNewRuleGroup({ ...newRuleGroup, icon_name: icon.value });
                }}
              >
                {RULE_ICONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </select>
              <button className={actionClass} type="submit" disabled={saving}>
                <Plus size={14} />
                Añadir grupo
              </button>
            </form>
            <div className="grid gap-6 xl:grid-cols-[minmax(240px,0.65fr)_minmax(0,1.35fr)]">
              <div className="space-y-3">
                {tournamentRuleGroups.map((group) => {
                  const draft = ruleGroupDrafts[group.id] ?? {
                    title: group.title,
                    icon_name: group.icon_name,
                    order_index: String(group.order_index),
                  };
                  return (
                    <div
                      key={group.id}
                      className={`rounded-xl border p-3 ${
                        selectedRuleGroupId === group.id
                          ? "border-gold/40 bg-gold/5"
                          : "border-gold/10"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedRuleGroupId(group.id)}
                        className="mb-2 block w-full truncate text-left text-xs font-bold text-gold"
                      >
                        {group.title}
                      </button>
                      <input
                        className={`${inputClass} mb-2`}
                        aria-label="Título del grupo"
                        maxLength={120}
                        value={draft.title}
                        onChange={(event) =>
                          setRuleGroupDrafts({
                            ...ruleGroupDrafts,
                            [group.id]: { ...draft, title: event.target.value },
                          })
                        }
                      />
                      <div className="mb-2 grid grid-cols-[1fr_70px] gap-2">
                        <select
                          className={inputClass}
                          aria-label="Icono del grupo"
                          value={draft.icon_name}
                          onChange={(event) => {
                            const icon = RULE_ICONS.find(
                              (item) => item.value === event.target.value,
                            );
                            if (icon)
                              setRuleGroupDrafts({
                                ...ruleGroupDrafts,
                                [group.id]: { ...draft, icon_name: icon.value },
                              });
                          }}
                        >
                          {RULE_ICONS.map((icon) => (
                            <option key={icon.value} value={icon.value}>
                              {icon.label}
                            </option>
                          ))}
                        </select>
                        <input
                          className={inputClass}
                          aria-label="Orden del grupo"
                          type="number"
                          min="0"
                          step="1"
                          value={draft.order_index}
                          onChange={(event) =>
                            setRuleGroupDrafts({
                              ...ruleGroupDrafts,
                              [group.id]: { ...draft, order_index: event.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          className={actionClass}
                          type="button"
                          onClick={() => void saveRuleGroup(group)}
                          disabled={saving}
                          aria-label="Guardar grupo"
                        >
                          <Save size={14} />
                        </button>
                        <button
                          className={`${actionClass} border-pink/20 text-pink hover:bg-pink/10`}
                          type="button"
                          onClick={() => void deleteRuleGroup(group)}
                          disabled={saving}
                          aria-label="Eliminar grupo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {tournamentRuleGroups.length === 0 && (
                  <p className="text-sm text-muted-foreground">No hay grupos de reglas.</p>
                )}
              </div>

              {selectedRuleGroup ? (
                <OrderedTextEditor
                  key={selectedRuleGroup.id}
                  title={selectedRuleGroup.title}
                  addLabel="Añadir regla"
                  placeholder="Escribe una regla de combate"
                  maxLength={1600}
                  items={selectedRules}
                  saving={saving}
                  onAdd={addRule}
                  onSave={saveRule}
                  onDelete={deleteRule}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Selecciona un grupo para administrar sus reglas.
                </p>
              )}
            </div>
          </section>

          <section className={sectionClass}>
            <header className="mb-5 flex items-center gap-3">
              <Gift className="text-gold" size={19} />
              <h2 className="font-display text-lg text-gold">RECOMPENSAS DE COMBATE</h2>
            </header>
            <form
              onSubmit={addRewardGroup}
              className="mb-5 grid gap-3 sm:grid-cols-[1fr_170px_auto]"
            >
              <input
                className={inputClass}
                placeholder="Nombre del grupo (Ganador, Perdedor...)"
                maxLength={80}
                value={newRewardGroup.title}
                onChange={(event) =>
                  setNewRewardGroup({ ...newRewardGroup, title: event.target.value })
                }
                required
              />
              <select
                className={inputClass}
                aria-label="Icono del grupo de recompensas"
                value={newRewardGroup.icon_name}
                onChange={(event) => {
                  const icon = REWARD_ICONS.find((item) => item.value === event.target.value);
                  if (icon) setNewRewardGroup({ ...newRewardGroup, icon_name: icon.value });
                }}
              >
                {REWARD_ICONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </select>
              <button className={actionClass} type="submit" disabled={saving}>
                <Plus size={14} />
                Añadir grupo
              </button>
            </form>
            <div className="grid gap-6 xl:grid-cols-[minmax(240px,0.65fr)_minmax(0,1.35fr)]">
              <div className="space-y-3">
                {tournamentRewardGroups.map((group) => {
                  const draft = rewardGroupDrafts[group.id] ?? {
                    title: group.title,
                    icon_name: group.icon_name,
                    order_index: String(group.order_index),
                  };
                  return (
                    <div
                      key={group.id}
                      className={`rounded-xl border p-3 ${
                        selectedRewardGroupId === group.id
                          ? "border-gold/40 bg-gold/5"
                          : "border-gold/10"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedRewardGroupId(group.id)}
                        className="mb-2 block w-full truncate text-left text-xs font-bold text-gold"
                      >
                        {group.title}
                      </button>
                      <input
                        className={`${inputClass} mb-2`}
                        aria-label="Título del grupo de recompensas"
                        maxLength={80}
                        value={draft.title}
                        onChange={(event) =>
                          setRewardGroupDrafts({
                            ...rewardGroupDrafts,
                            [group.id]: { ...draft, title: event.target.value },
                          })
                        }
                      />
                      <div className="mb-2 grid grid-cols-[1fr_70px] gap-2">
                        <select
                          className={inputClass}
                          aria-label="Icono del grupo de recompensas"
                          value={draft.icon_name}
                          onChange={(event) => {
                            const icon = REWARD_ICONS.find(
                              (item) => item.value === event.target.value,
                            );
                            if (icon)
                              setRewardGroupDrafts({
                                ...rewardGroupDrafts,
                                [group.id]: { ...draft, icon_name: icon.value },
                              });
                          }}
                        >
                          {REWARD_ICONS.map((icon) => (
                            <option key={icon.value} value={icon.value}>
                              {icon.label}
                            </option>
                          ))}
                        </select>
                        <input
                          className={inputClass}
                          aria-label="Orden del grupo de recompensas"
                          type="number"
                          min="0"
                          step="1"
                          value={draft.order_index}
                          onChange={(event) =>
                            setRewardGroupDrafts({
                              ...rewardGroupDrafts,
                              [group.id]: { ...draft, order_index: event.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          className={actionClass}
                          type="button"
                          onClick={() => void saveRewardGroup(group)}
                          disabled={saving}
                          aria-label="Guardar grupo de recompensas"
                        >
                          <Save size={14} />
                        </button>
                        <button
                          className={`${actionClass} border-pink/20 text-pink hover:bg-pink/10`}
                          type="button"
                          onClick={() => void deleteRewardGroup(group)}
                          disabled={saving}
                          aria-label="Eliminar grupo de recompensas"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {tournamentRewardGroups.length === 0 && (
                  <p className="text-sm text-muted-foreground">No hay grupos de recompensas.</p>
                )}
              </div>
              {selectedRewardGroup ? (
                <OrderedTextEditor
                  key={selectedRewardGroup.id}
                  title={selectedRewardGroup.title}
                  addLabel="Añadir recompensa"
                  placeholder="Escribe una recompensa"
                  maxLength={500}
                  items={selectedRewards}
                  saving={saving}
                  onAdd={addReward}
                  onSave={saveReward}
                  onDelete={deleteReward}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Selecciona un grupo para administrar sus recompensas.
                </p>
              )}
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg text-gold">
              <Gavel size={18} />
              RULETA
            </h2>
            <OrderedTextEditor
              key={selectedTournamentId}
              title="Premios"
              addLabel="Añadir premio"
              placeholder="Escribe un premio de ruleta"
              maxLength={500}
              items={tournamentRouletteItems}
              saving={saving}
              onAdd={addRouletteItem}
              onSave={saveRouletteItem}
              onDelete={deleteRouletteItem}
            />
          </section>

          <section className={sectionClass}>
            <form onSubmit={saveAbsenceNote}>
              <h2 className="mb-3 font-display text-lg text-gold">VICTORIA POR AUSENCIA</h2>
              <p className="mb-3 text-sm text-muted-foreground">
                Nota que aparece debajo de las recompensas de combate.
              </p>
              <textarea
                className={`${inputClass} min-h-24 resize-y`}
                maxLength={1000}
                value={absenceNoteDraft}
                onChange={(event) => setAbsenceNoteDraft(event.target.value)}
                required
              />
              <button className={`${actionClass} mt-3`} type="submit" disabled={saving}>
                <Save size={14} />
                Guardar nota
              </button>
              {!tournamentSettings && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Todavía no hay una nota guardada para esta edición.
                </p>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
