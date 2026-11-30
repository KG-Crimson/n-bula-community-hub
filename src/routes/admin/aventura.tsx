import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenText, Map, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Stage = Database["public"]["Tables"]["adventure_stages"]["Row"];
type Milestone = Database["public"]["Tables"]["stage_milestones"]["Row"];
type StageRoute = Database["public"]["Tables"]["stage_routes"]["Row"];
type PlayoffZone = Database["public"]["Tables"]["playoff_zones"]["Row"];
type RuleGroup = Database["public"]["Tables"]["rule_groups"]["Row"];
type Rule = Database["public"]["Tables"]["rules"]["Row"];
type RuleIcon = RuleGroup["icon_name"];

const RULE_ICONS: { value: RuleIcon; label: string }[] = [
  { value: "shield", label: "Escudo" },
  { value: "swords", label: "Espadas" },
  { value: "ban", label: "Prohibido" },
  { value: "shield-alert", label: "Alerta" },
  { value: "sparkles", label: "Destellos" },
  { value: "gavel", label: "Mazo" },
  { value: "trophy", label: "Trofeo" },
];

type StageDraft = { id: string | null; number: string };
type GroupDraft = { id: string | null; title: string; icon_name: RuleIcon };
type TextEdit = { value: string; order_index: string };
type MilestoneEdit = { name: string; level_cap: string; order_index: string };

const emptyStageDraft = (): StageDraft => ({ id: null, number: "" });
const emptyGroupDraft = (): GroupDraft => ({ id: null, title: "", icon_name: "shield" });
const nextOrderIndex = (items: { order_index: number }[]) =>
  Math.max(-1, ...items.map((item) => item.order_index)) + 1;

export const Route = createFileRoute("/admin/aventura")({
  component: AdminAventuraPage,
});

function AdminAventuraPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [routes, setRoutes] = useState<StageRoute[]>([]);
  const [zones, setZones] = useState<PlayoffZone[]>([]);
  const [groups, setGroups] = useState<RuleGroup[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [tournamentId, setTournamentId] = useState("");
  const [stageId, setStageId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [stageDraft, setStageDraft] = useState<StageDraft>(emptyStageDraft);
  const [groupDraft, setGroupDraft] = useState<GroupDraft>(emptyGroupDraft);
  const [newMilestone, setNewMilestone] = useState({ name: "", level_cap: "" });
  const [newRoute, setNewRoute] = useState("");
  const [newZone, setNewZone] = useState("");
  const [newRule, setNewRule] = useState("");
  const [milestoneEdits, setMilestoneEdits] = useState<Record<string, MilestoneEdit>>({});
  const [routeEdits, setRouteEdits] = useState<Record<string, TextEdit>>({});
  const [zoneEdits, setZoneEdits] = useState<Record<string, TextEdit>>({});
  const [ruleEdits, setRuleEdits] = useState<Record<string, TextEdit>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAdventure = useCallback(async () => {
    if (!supabase) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return false;
    }

    setLoading(true);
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
      supabase.from("tournaments").select("*").order("created_at", { ascending: false }),
      supabase.from("adventure_stages").select("*").order("order_index", { ascending: true }),
      supabase.from("stage_milestones").select("*").order("order_index", { ascending: true }),
      supabase.from("stage_routes").select("*").order("order_index", { ascending: true }),
      supabase.from("playoff_zones").select("*").order("order_index", { ascending: true }),
      supabase.from("rule_groups").select("*").order("order_index", { ascending: true }),
      supabase.from("rules").select("*").order("order_index", { ascending: true }),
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
        "No se pudo cargar la aventura para el panel.",
        queryError ?? new Error("Supabase devolvió datos incompletos."),
      );
      setError(
        "No se pudo cargar la aventura. Comprueba que la migración esté aplicada y que tu cuenta tenga rol de staff.",
      );
      setLoading(false);
      return false;
    }

    setTournaments(tournamentResult.data);
    setStages(stageResult.data);
    setMilestones(milestoneResult.data);
    setRoutes(routeResult.data);
    setZones(zoneResult.data);
    setGroups(groupResult.data);
    setRules(ruleResult.data);
    if (!tournamentId && tournamentResult.data.length > 0) {
      const preferred =
        tournamentResult.data.find((item) => item.status === "ongoing") ??
        tournamentResult.data.find((item) => item.status === "upcoming") ??
        tournamentResult.data[0];
      setTournamentId(preferred.id);
    }
    setLoading(false);
    return true;
  }, [tournamentId]);

  useEffect(() => {
    void loadAdventure();
  }, [loadAdventure]);

  const tournamentStages = stages.filter((stage) => stage.tournament_id === tournamentId);
  const tournamentZones = zones.filter((zone) => zone.tournament_id === tournamentId);
  const tournamentGroups = groups.filter((group) => group.tournament_id === tournamentId);
  const selectedStage = tournamentStages.find((stage) => stage.id === stageId);
  const selectedGroup = tournamentGroups.find((group) => group.id === groupId);
  const stageMilestones = selectedStage
    ? milestones.filter((item) => item.stage_id === selectedStage.id)
    : [];
  const stageRoutes = selectedStage
    ? routes.filter((item) => item.stage_id === selectedStage.id)
    : [];
  const selectedRules = selectedGroup
    ? rules.filter((item) => item.group_id === selectedGroup.id)
    : [];

  function showFailure(message: string, detail: unknown) {
    console.error(message, detail);
    setError("No se pudo guardar el cambio. Verifica los datos e inténtalo de nuevo.");
    setNotice(null);
  }

  async function refreshAfterSave(message: string) {
    setNotice(null);
    setError(null);
    if (await loadAdventure()) setNotice(message);
  }

  async function submitStage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    const number = Number(stageDraft.number);
    if (!Number.isInteger(number) || number < 1) {
      setError("El número del tramo debe ser un entero positivo.");
      return;
    }
    setSaving(true);
    const result = stageDraft.id
      ? await supabase.from("adventure_stages").update({ number }).eq("id", stageDraft.id)
      : await supabase.from("adventure_stages").insert({
          tournament_id: tournamentId,
          number,
          order_index: nextOrderIndex(tournamentStages),
        });
    if (result.error) {
      showFailure("No se pudo guardar el tramo.", result.error);
    } else {
      setStageDraft(emptyStageDraft());
      await refreshAfterSave(stageDraft.id ? "Tramo actualizado." : "Tramo creado.");
    }
    setSaving(false);
  }

  async function deleteStage(stage: Stage) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar el tramo ${stage.number} y todo su contenido?`)) return;
    setSaving(true);
    const { error: deleteError } = await supabase
      .from("adventure_stages")
      .delete()
      .eq("id", stage.id);
    if (deleteError) showFailure("No se pudo eliminar el tramo.", deleteError);
    else {
      if (stageId === stage.id) setStageId("");
      await refreshAfterSave("Tramo eliminado.");
    }
    setSaving(false);
  }

  async function addMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    const levelCap = Number(newMilestone.level_cap);
    if (!selectedStage || !Number.isInteger(levelCap) || levelCap < 1 || levelCap > 100) {
      setError("El levelcap debe ser un entero entre 1 y 100.");
      return;
    }
    setSaving(true);
    const { error: insertError } = await supabase.from("stage_milestones").insert({
      stage_id: selectedStage.id,
      name: newMilestone.name.trim(),
      level_cap: levelCap,
      order_index: nextOrderIndex(stageMilestones),
    });
    if (insertError) showFailure("No se pudo añadir el hito.", insertError);
    else {
      setNewMilestone({ name: "", level_cap: "" });
      await refreshAfterSave("Hito añadido.");
    }
    setSaving(false);
  }

  async function saveMilestone(item: Milestone) {
    if (!supabase) return setError(supabaseConfigurationError);
    const draft = milestoneEdits[item.id] ?? {
      name: item.name,
      level_cap: String(item.level_cap),
      order_index: String(item.order_index),
    };
    const levelCap = Number(draft.level_cap);
    if (!Number.isInteger(levelCap) || levelCap < 1 || levelCap > 100) {
      setError("El levelcap debe ser un entero entre 1 y 100.");
      return;
    }
    setSaving(true);
    const { error: updateError } = await supabase
      .from("stage_milestones")
      .update({
        name: draft.name.trim(),
        level_cap: levelCap,
        order_index: Number(draft.order_index),
      })
      .eq("id", item.id);
    if (updateError) showFailure("No se pudo actualizar el hito.", updateError);
    else await refreshAfterSave("Hito actualizado.");
    setSaving(false);
  }

  async function deleteMilestone(item: Milestone) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar el hito "${item.name}"?`)) return;
    setSaving(true);
    const { error: deleteError } = await supabase
      .from("stage_milestones")
      .delete()
      .eq("id", item.id);
    if (deleteError) showFailure("No se pudo eliminar el hito.", deleteError);
    else await refreshAfterSave("Hito eliminado.");
    setSaving(false);
  }

  async function addRoute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    if (!selectedStage || !newRoute.trim()) {
      setError("Escribe el nombre de la ruta.");
      return;
    }
    setSaving(true);
    const { error: insertError } = await supabase.from("stage_routes").insert({
      stage_id: selectedStage.id,
      name: newRoute.trim(),
      order_index: nextOrderIndex(stageRoutes),
    });
    if (insertError) showFailure("No se pudo añadir la ruta.", insertError);
    else {
      setNewRoute("");
      await refreshAfterSave("Ruta añadida.");
    }
    setSaving(false);
  }

  async function saveRoute(item: StageRoute) {
    if (!supabase) return setError(supabaseConfigurationError);
    const draft = routeEdits[item.id] ?? {
      value: item.name,
      order_index: String(item.order_index),
    };
    setSaving(true);
    const { error: updateError } = await supabase
      .from("stage_routes")
      .update({ name: draft.value.trim(), order_index: Number(draft.order_index) })
      .eq("id", item.id);
    if (updateError) showFailure("No se pudo actualizar la ruta.", updateError);
    else await refreshAfterSave("Ruta actualizada.");
    setSaving(false);
  }

  async function deleteRoute(item: StageRoute) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar la ruta "${item.name}"?`)) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from("stage_routes").delete().eq("id", item.id);
    if (deleteError) showFailure("No se pudo eliminar la ruta.", deleteError);
    else await refreshAfterSave("Ruta eliminada.");
    setSaving(false);
  }

  async function addZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    if (!newZone.trim()) {
      setError("Escribe el nombre de la zona.");
      return;
    }
    setSaving(true);
    const { error: insertError } = await supabase.from("playoff_zones").insert({
      tournament_id: tournamentId,
      name: newZone.trim(),
      order_index: nextOrderIndex(tournamentZones),
    });
    if (insertError) showFailure("No se pudo añadir la zona.", insertError);
    else {
      setNewZone("");
      await refreshAfterSave("Zona añadida.");
    }
    setSaving(false);
  }

  async function saveZone(item: PlayoffZone) {
    if (!supabase) return setError(supabaseConfigurationError);
    const draft = zoneEdits[item.id] ?? {
      value: item.name,
      order_index: String(item.order_index),
    };
    setSaving(true);
    const { error: updateError } = await supabase
      .from("playoff_zones")
      .update({ name: draft.value.trim(), order_index: Number(draft.order_index) })
      .eq("id", item.id);
    if (updateError) showFailure("No se pudo actualizar la zona.", updateError);
    else await refreshAfterSave("Zona actualizada.");
    setSaving(false);
  }

  async function deleteZone(item: PlayoffZone) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar la zona "${item.name}"?`)) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from("playoff_zones").delete().eq("id", item.id);
    if (deleteError) showFailure("No se pudo eliminar la zona.", deleteError);
    else await refreshAfterSave("Zona eliminada.");
    setSaving(false);
  }

  async function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    if (!groupDraft.title.trim()) {
      setError("Escribe el título del grupo.");
      return;
    }
    setSaving(true);
    const result = groupDraft.id
      ? await supabase
          .from("rule_groups")
          .update({ title: groupDraft.title.trim(), icon_name: groupDraft.icon_name })
          .eq("id", groupDraft.id)
      : await supabase.from("rule_groups").insert({
          tournament_id: tournamentId,
          title: groupDraft.title.trim(),
          icon_name: groupDraft.icon_name,
          order_index: nextOrderIndex(tournamentGroups),
        });
    if (result.error) showFailure("No se pudo guardar el grupo.", result.error);
    else {
      setGroupDraft(emptyGroupDraft());
      await refreshAfterSave(groupDraft.id ? "Grupo actualizado." : "Grupo creado.");
    }
    setSaving(false);
  }

  async function deleteGroup(group: RuleGroup) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm(`¿Eliminar "${group.title}" y todas sus reglas?`)) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from("rule_groups").delete().eq("id", group.id);
    if (deleteError) showFailure("No se pudo eliminar el grupo.", deleteError);
    else {
      if (groupId === group.id) setGroupId("");
      await refreshAfterSave("Grupo eliminado.");
    }
    setSaving(false);
  }

  async function addRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setError(supabaseConfigurationError);
    if (!selectedGroup || !newRule.trim()) {
      setError("Escribe el contenido de la regla.");
      return;
    }
    setSaving(true);
    const { error: insertError } = await supabase.from("rules").insert({
      group_id: selectedGroup.id,
      body: newRule.trim(),
      order_index: nextOrderIndex(selectedRules),
    });
    if (insertError) showFailure("No se pudo añadir la regla.", insertError);
    else {
      setNewRule("");
      await refreshAfterSave("Regla añadida.");
    }
    setSaving(false);
  }

  async function saveRule(item: Rule) {
    if (!supabase) return setError(supabaseConfigurationError);
    const draft = ruleEdits[item.id] ?? {
      value: item.body,
      order_index: String(item.order_index),
    };
    setSaving(true);
    const { error: updateError } = await supabase
      .from("rules")
      .update({ body: draft.value.trim(), order_index: Number(draft.order_index) })
      .eq("id", item.id);
    if (updateError) showFailure("No se pudo actualizar la regla.", updateError);
    else await refreshAfterSave("Regla actualizada.");
    setSaving(false);
  }

  async function deleteRule(item: Rule) {
    if (!supabase) return setError(supabaseConfigurationError);
    if (!window.confirm("¿Eliminar esta regla?")) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from("rules").delete().eq("id", item.id);
    if (deleteError) showFailure("No se pudo eliminar la regla.", deleteError);
    else await refreshAfterSave("Regla eliminada.");
    setSaving(false);
  }

  const inputClass =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60";
  const labelClass = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80";
  const sectionClass = "card-nebula rounded-2xl border border-gold/15 p-5 sm:p-6";
  const actionClass =
    "inline-flex items-center gap-2 rounded-lg border border-gold/20 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:opacity-50";

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Map size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">AVENTURA</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Administra tramos, levelcaps, rutas, zonas de playoffs y reglamento.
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
      {loading && <p className="mb-5 text-sm text-muted-foreground">Cargando aventura...</p>}

      <label className="mb-8 block max-w-lg">
        <span className={labelClass}>Edición del torneo</span>
        <select
          className={inputClass}
          value={tournamentId}
          onChange={(event) => {
            setTournamentId(event.target.value);
            setStageId("");
            setGroupId("");
            setStageDraft(emptyStageDraft());
            setGroupDraft(emptyGroupDraft());
          }}
          disabled={loading}
        >
          <option value="">Selecciona una edición</option>
          {tournaments.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.volume} · {tournament.game}
            </option>
          ))}
        </select>
      </label>

      {!loading && tournaments.length === 0 && (
        <p className={`${sectionClass} text-sm text-muted-foreground`}>
          Crea primero una edición desde el panel de Torneos.
        </p>
      )}

      {tournamentId && (
        <div className="space-y-8">
          <section className={sectionClass}>
            <h2 className="mb-4 font-display text-lg text-gold">TRAMOS</h2>
            <form onSubmit={submitStage} className="mb-5 flex flex-wrap items-end gap-3">
              <label className="w-40">
                <span className={labelClass}>Número del tramo</span>
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={stageDraft.number}
                  onChange={(event) => setStageDraft({ ...stageDraft, number: event.target.value })}
                />
              </label>
              <button className={actionClass} type="submit" disabled={saving}>
                {stageDraft.id ? <Save size={14} /> : <Plus size={14} />}
                {stageDraft.id ? "Guardar tramo" : "Añadir tramo"}
              </button>
              {stageDraft.id && (
                <button
                  className={actionClass}
                  type="button"
                  onClick={() => setStageDraft(emptyStageDraft())}
                >
                  Cancelar
                </button>
              )}
            </form>
            <div className="space-y-2">
              {tournamentStages.map((stage) => (
                <div
                  key={stage.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                    stageId === stage.id
                      ? "border-gold/40 bg-gold/5"
                      : "border-gold/10 bg-background/30"
                  }`}
                >
                  <button
                    className="text-left text-sm font-semibold text-foreground hover:text-gold"
                    type="button"
                    onClick={() => setStageId(stage.id)}
                  >
                    Tramo {stage.number}
                  </button>
                  <div className="flex gap-2">
                    <button
                      className={actionClass}
                      type="button"
                      onClick={() => {
                        setStageDraft({ id: stage.id, number: String(stage.number) });
                        setStageId(stage.id);
                      }}
                      aria-label={`Editar tramo ${stage.number}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className={`${actionClass} border-pink/20 text-pink hover:bg-pink/10`}
                      type="button"
                      onClick={() => void deleteStage(stage)}
                      disabled={saving}
                      aria-label={`Eliminar tramo ${stage.number}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {tournamentStages.length === 0 && (
                <p className="text-sm text-muted-foreground">No hay tramos en esta edición.</p>
              )}
            </div>
          </section>

          {selectedStage && (
            <section className={sectionClass}>
              <h2 className="mb-5 font-display text-lg text-gold">
                CONTENIDO DEL TRAMO {selectedStage.number}
              </h2>
              <div className="grid gap-8 xl:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-xs font-bold tracking-widest text-gold/80">
                    LEVELCAPS E HITOS
                  </h3>
                  <div className="space-y-3">
                    {stageMilestones.map((item) => {
                      const draft = milestoneEdits[item.id] ?? {
                        name: item.name,
                        level_cap: String(item.level_cap),
                        order_index: String(item.order_index),
                      };
                      return (
                        <div
                          key={item.id}
                          className="grid gap-2 rounded-xl border border-gold/10 p-3 sm:grid-cols-[1fr_90px_75px_auto_auto]"
                        >
                          <input
                            className={inputClass}
                            aria-label="Nombre del hito"
                            value={draft.name}
                            onChange={(event) =>
                              setMilestoneEdits({
                                ...milestoneEdits,
                                [item.id]: { ...draft, name: event.target.value },
                              })
                            }
                          />
                          <input
                            className={inputClass}
                            aria-label="Levelcap"
                            type="number"
                            min="1"
                            max="100"
                            value={draft.level_cap}
                            onChange={(event) =>
                              setMilestoneEdits({
                                ...milestoneEdits,
                                [item.id]: { ...draft, level_cap: event.target.value },
                              })
                            }
                          />
                          <input
                            className={inputClass}
                            aria-label="Orden"
                            type="number"
                            min="0"
                            value={draft.order_index}
                            onChange={(event) =>
                              setMilestoneEdits({
                                ...milestoneEdits,
                                [item.id]: { ...draft, order_index: event.target.value },
                              })
                            }
                          />
                          <button
                            className={actionClass}
                            type="button"
                            onClick={() => void saveMilestone(item)}
                            disabled={saving}
                            aria-label="Guardar hito"
                          >
                            <Save size={14} />
                          </button>
                          <button
                            className={`${actionClass} border-pink/20 text-pink`}
                            type="button"
                            onClick={() => void deleteMilestone(item)}
                            disabled={saving}
                            aria-label="Eliminar hito"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <form
                    onSubmit={addMilestone}
                    className="mt-3 grid gap-2 sm:grid-cols-[1fr_110px_auto]"
                  >
                    <input
                      className={inputClass}
                      placeholder="Nombre del hito"
                      value={newMilestone.name}
                      onChange={(event) =>
                        setNewMilestone({ ...newMilestone, name: event.target.value })
                      }
                      required
                    />
                    <input
                      className={inputClass}
                      type="number"
                      min="1"
                      max="100"
                      placeholder="Levelcap"
                      value={newMilestone.level_cap}
                      onChange={(event) =>
                        setNewMilestone({ ...newMilestone, level_cap: event.target.value })
                      }
                      required
                    />
                    <button className={actionClass} type="submit" disabled={saving}>
                      <Plus size={14} />
                      Añadir
                    </button>
                  </form>
                </div>

                <div>
                  <h3 className="mb-3 text-xs font-bold tracking-widest text-gold/80">
                    RUTAS DE CAPTURA
                  </h3>
                  <div className="space-y-3">
                    {stageRoutes.map((item) => {
                      const draft = routeEdits[item.id] ?? {
                        value: item.name,
                        order_index: String(item.order_index),
                      };
                      return (
                        <div
                          key={item.id}
                          className="grid gap-2 rounded-xl border border-gold/10 p-3 sm:grid-cols-[1fr_75px_auto_auto]"
                        >
                          <input
                            className={inputClass}
                            aria-label="Nombre de la ruta"
                            value={draft.value}
                            onChange={(event) =>
                              setRouteEdits({
                                ...routeEdits,
                                [item.id]: { ...draft, value: event.target.value },
                              })
                            }
                          />
                          <input
                            className={inputClass}
                            aria-label="Orden de la ruta"
                            type="number"
                            min="0"
                            value={draft.order_index}
                            onChange={(event) =>
                              setRouteEdits({
                                ...routeEdits,
                                [item.id]: { ...draft, order_index: event.target.value },
                              })
                            }
                          />
                          <button
                            className={actionClass}
                            type="button"
                            onClick={() => void saveRoute(item)}
                            disabled={saving}
                            aria-label="Guardar ruta"
                          >
                            <Save size={14} />
                          </button>
                          <button
                            className={`${actionClass} border-pink/20 text-pink`}
                            type="button"
                            onClick={() => void deleteRoute(item)}
                            disabled={saving}
                            aria-label="Eliminar ruta"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={addRoute} className="mt-3 flex flex-wrap gap-2">
                    <input
                      className={`${inputClass} min-w-48 flex-1`}
                      placeholder="Nombre de la ruta"
                      value={newRoute}
                      onChange={(event) => setNewRoute(event.target.value)}
                      required
                    />
                    <button className={actionClass} type="submit" disabled={saving}>
                      <Plus size={14} />
                      Añadir ruta
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          <section className={sectionClass}>
            <h2 className="mb-4 font-display text-lg text-pink">ZONAS DE PLAYOFFS</h2>
            <div className="space-y-3">
              {tournamentZones.map((item) => {
                const draft = zoneEdits[item.id] ?? {
                  value: item.name,
                  order_index: String(item.order_index),
                };
                return (
                  <div
                    key={item.id}
                    className="grid gap-2 rounded-xl border border-pink/10 p-3 sm:grid-cols-[1fr_90px_auto_auto]"
                  >
                    <input
                      className={inputClass}
                      aria-label="Nombre de zona"
                      value={draft.value}
                      onChange={(event) =>
                        setZoneEdits({
                          ...zoneEdits,
                          [item.id]: { ...draft, value: event.target.value },
                        })
                      }
                    />
                    <input
                      className={inputClass}
                      aria-label="Orden de zona"
                      type="number"
                      min="0"
                      value={draft.order_index}
                      onChange={(event) =>
                        setZoneEdits({
                          ...zoneEdits,
                          [item.id]: { ...draft, order_index: event.target.value },
                        })
                      }
                    />
                    <button
                      className={actionClass}
                      type="button"
                      onClick={() => void saveZone(item)}
                      disabled={saving}
                      aria-label="Guardar zona"
                    >
                      <Save size={14} />
                    </button>
                    <button
                      className={`${actionClass} border-pink/20 text-pink`}
                      type="button"
                      onClick={() => void deleteZone(item)}
                      disabled={saving}
                      aria-label="Eliminar zona"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
            <form onSubmit={addZone} className="mt-3 flex flex-wrap gap-2">
              <input
                className={`${inputClass} min-w-48 flex-1`}
                placeholder="Nombre de la zona"
                value={newZone}
                onChange={(event) => setNewZone(event.target.value)}
                required
              />
              <button className={actionClass} type="submit" disabled={saving}>
                <Plus size={14} />
                Añadir zona
              </button>
            </form>
          </section>

          <section className={sectionClass}>
            <header className="mb-5 flex items-center gap-3">
              <BookOpenText className="text-gold" size={19} />
              <h2 className="font-display text-lg text-gold">REGLAMENTO</h2>
            </header>
            <form onSubmit={submitGroup} className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
              <input
                className={inputClass}
                aria-label="Título del grupo"
                placeholder="Título del grupo"
                maxLength={120}
                value={groupDraft.title}
                onChange={(event) => setGroupDraft({ ...groupDraft, title: event.target.value })}
                required
              />
              <select
                className={inputClass}
                aria-label="Icono del grupo"
                value={groupDraft.icon_name}
                onChange={(event) => {
                  const icon = RULE_ICONS.find((item) => item.value === event.target.value);
                  if (icon) setGroupDraft({ ...groupDraft, icon_name: icon.value });
                }}
              >
                {RULE_ICONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </select>
              <button className={actionClass} type="submit" disabled={saving}>
                {groupDraft.id ? <Save size={14} /> : <Plus size={14} />}
                {groupDraft.id ? "Guardar grupo" : "Añadir grupo"}
              </button>
              {groupDraft.id && (
                <button
                  className={actionClass}
                  type="button"
                  onClick={() => setGroupDraft(emptyGroupDraft())}
                >
                  Cancelar
                </button>
              )}
            </form>
            <div className="grid gap-6 xl:grid-cols-[minmax(220px,0.65fr)_minmax(0,1.35fr)]">
              <div className="space-y-2">
                {tournamentGroups.map((group) => (
                  <div
                    key={group.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${groupId === group.id ? "border-gold/40 bg-gold/5" : "border-gold/10"}`}
                  >
                    <button
                      className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-foreground hover:text-gold"
                      type="button"
                      onClick={() => setGroupId(group.id)}
                    >
                      {group.title}
                    </button>
                    <button
                      className={actionClass}
                      type="button"
                      onClick={() => {
                        setGroupDraft({
                          id: group.id,
                          title: group.title,
                          icon_name: group.icon_name,
                        });
                        setGroupId(group.id);
                      }}
                      aria-label="Editar grupo"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      className={`${actionClass} border-pink/20 text-pink`}
                      type="button"
                      onClick={() => void deleteGroup(group)}
                      disabled={saving}
                      aria-label="Eliminar grupo"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                {tournamentGroups.length === 0 && (
                  <p className="text-sm text-muted-foreground">No hay grupos para esta edición.</p>
                )}
              </div>

              {selectedGroup ? (
                <div>
                  <h3 className="mb-3 text-xs font-bold tracking-widest text-gold/80">
                    {selectedGroup.title}
                  </h3>
                  <div className="space-y-3">
                    {selectedRules.map((item) => {
                      const draft = ruleEdits[item.id] ?? {
                        value: item.body,
                        order_index: String(item.order_index),
                      };
                      return (
                        <div
                          key={item.id}
                          className="grid gap-2 rounded-xl border border-gold/10 p-3 sm:grid-cols-[1fr_75px_auto_auto]"
                        >
                          <textarea
                            className={`${inputClass} min-h-20 resize-y`}
                            aria-label="Texto de la regla"
                            maxLength={1200}
                            value={draft.value}
                            onChange={(event) =>
                              setRuleEdits({
                                ...ruleEdits,
                                [item.id]: { ...draft, value: event.target.value },
                              })
                            }
                          />
                          <input
                            className={inputClass}
                            aria-label="Orden de la regla"
                            type="number"
                            min="0"
                            value={draft.order_index}
                            onChange={(event) =>
                              setRuleEdits({
                                ...ruleEdits,
                                [item.id]: { ...draft, order_index: event.target.value },
                              })
                            }
                          />
                          <button
                            className={actionClass}
                            type="button"
                            onClick={() => void saveRule(item)}
                            disabled={saving}
                            aria-label="Guardar regla"
                          >
                            <Save size={14} />
                          </button>
                          <button
                            className={`${actionClass} border-pink/20 text-pink`}
                            type="button"
                            onClick={() => void deleteRule(item)}
                            disabled={saving}
                            aria-label="Eliminar regla"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={addRule} className="mt-3 space-y-2">
                    <textarea
                      className={`${inputClass} min-h-20 resize-y`}
                      placeholder="Escribe una regla"
                      maxLength={1200}
                      value={newRule}
                      onChange={(event) => setNewRule(event.target.value)}
                      required
                    />
                    <button className={actionClass} type="submit" disabled={saving}>
                      <Plus size={14} />
                      Añadir regla
                    </button>
                  </form>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Selecciona un grupo para administrar sus reglas.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
