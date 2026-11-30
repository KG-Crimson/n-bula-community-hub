import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Medal, Pencil, Plus, Trash2, Trophy, Users } from "lucide-react";
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type HallEntry = Database["public"]["Tables"]["hall_of_fame"]["Row"];
type ChampionTeam = Database["public"]["Tables"]["champion_teams"]["Row"];
type TeamMember = Database["public"]["Tables"]["team_members"]["Row"];
type TeamOwner = ChampionTeam["owner"];
type HallEntryWithTeams = HallEntry & {
  teams: Array<ChampionTeam & { members: TeamMember[] }>;
};
type TeamDraft = {
  owner: TeamOwner;
  label: string;
  paste_url: string;
  members: string;
};
type HallDraft = {
  tournament_id: string;
  champion_handle: string;
  runner_up_handle: string;
  players_count: string;
  avatar_seed: string;
  avatar_url: string;
  logo_src: string;
  teams: TeamDraft[];
};
type ParsedMembers =
  | { success: true; members: Array<{ pokedex_id: number | null; nickname: string }> }
  | { success: false; error: string };

function emptyTeam(owner: TeamOwner = "champion"): TeamDraft {
  return { owner, label: "", paste_url: "", members: "" };
}

function emptyDraft(): HallDraft {
  return {
    tournament_id: "",
    champion_handle: "",
    runner_up_handle: "",
    players_count: "0",
    avatar_seed: "",
    avatar_url: "",
    logo_src: "",
    teams: [emptyTeam()],
  };
}

export const Route = createFileRoute("/admin/salon")({
  component: AdminSalonPage,
});

function AdminSalonPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [entries, setEntries] = useState<HallEntryWithTeams[]>([]);
  const [draft, setDraft] = useState<HallDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const [tournamentResult, hallResult, teamResult, memberResult] = await Promise.all([
      supabase.from("tournaments").select("*").order("volume", { ascending: true }),
      supabase.from("hall_of_fame").select("*").order("order_index", { ascending: true }),
      supabase.from("champion_teams").select("*").order("order_index", { ascending: true }),
      supabase.from("team_members").select("*").order("order_index", { ascending: true }),
    ]);

    const queryError =
      tournamentResult.error ?? hallResult.error ?? teamResult.error ?? memberResult.error;
    if (queryError) {
      console.error("No se pudieron cargar las entradas del Salón de la Fama.", queryError);
      setError(
        "No se pudieron cargar los datos. Comprueba que la migración esté aplicada y que tu cuenta sea staff.",
      );
      setLoading(false);
      return;
    }

    const membersByTeam = new Map<string, TeamMember[]>();
    for (const member of memberResult.data ?? []) {
      const members = membersByTeam.get(member.champion_team_id) ?? [];
      members.push(member);
      membersByTeam.set(member.champion_team_id, members);
    }

    const teamsByEntry = new Map<string, Array<ChampionTeam & { members: TeamMember[] }>>();
    for (const team of teamResult.data ?? []) {
      const teams = teamsByEntry.get(team.hall_of_fame_id) ?? [];
      teams.push({ ...team, members: membersByTeam.get(team.id) ?? [] });
      teamsByEntry.set(team.hall_of_fame_id, teams);
    }

    setTournaments(tournamentResult.data ?? []);
    setEntries(
      (hallResult.data ?? []).map((entry) => ({
        ...entry,
        teams: teamsByEntry.get(entry.id) ?? [],
      })),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setDraft(emptyDraft());
    setError(null);
  }

  function editEntry(entry: HallEntryWithTeams) {
    setEditingId(entry.id);
    setDraft({
      tournament_id: entry.tournament_id,
      champion_handle: entry.champion_handle,
      runner_up_handle: entry.runner_up_handle ?? "",
      players_count: String(entry.players_count),
      avatar_seed: entry.avatar_seed ?? "",
      avatar_url: entry.avatar_url ?? "",
      logo_src: entry.logo_src ?? "",
      teams: entry.teams.map((team) => ({
        owner: team.owner,
        label: team.label,
        paste_url: team.paste_url ?? "",
        members: team.members
          .map((member) =>
            member.pokedex_id ? `${member.pokedex_id}, ${member.nickname}` : member.nickname,
          )
          .join("\n"),
      })),
    });
    setError(null);
    setNotice(null);
  }

  function updateTeam(index: number, patch: Partial<TeamDraft>) {
    setDraft({
      ...draft,
      teams: draft.teams.map((team, teamIndex) =>
        teamIndex === index ? { ...team, ...patch } : team,
      ),
    });
  }

  function parseMembers(value: string): ParsedMembers {
    const members: Array<{ pokedex_id: number | null; nickname: string }> = [];
    for (const [index, rawLine] of value.split(/\r?\n/).entries()) {
      const line = rawLine.trim();
      if (!line) continue;

      const commaIndex = line.indexOf(",");
      const firstPart = commaIndex >= 0 ? line.slice(0, commaIndex).trim() : "";
      const hasDexId = /^\d+$/.test(firstPart);
      const pokedex_id = hasDexId ? Number(firstPart) : null;
      const nickname = (hasDexId ? line.slice(commaIndex + 1) : line).trim();

      if (hasDexId && (pokedex_id === null || pokedex_id < 1 || pokedex_id > 2000)) {
        return {
          success: false,
          error: `El número de Pokédex de la línea ${index + 1} no es válido.`,
        };
      }
      if (!nickname) {
        return { success: false, error: `Falta el apodo del Pokémon en la línea ${index + 1}.` };
      }
      members.push({ pokedex_id, nickname });
    }
    return { success: true, members };
  }

  function isAllowedImageUrl(value: string) {
    return !value || value.startsWith("/images/") || /^https?:\/\//i.test(value);
  }

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }

    const tournament = tournaments.find((item) => item.id === draft.tournament_id);
    const championHandle = draft.champion_handle.trim();
    const runnerUpHandle = draft.runner_up_handle.trim();
    const playersCount = Number(draft.players_count);
    if (!tournament || tournament.status !== "completed") {
      setError("Selecciona una edición completada en la sección de Torneos.");
      return;
    }
    if (!championHandle || !Number.isInteger(playersCount) || playersCount < 0) {
      setError("Completa el campeón y una cantidad válida de participantes.");
      return;
    }
    if (!isAllowedImageUrl(draft.avatar_url.trim()) || !isAllowedImageUrl(draft.logo_src.trim())) {
      setError("Los avatares y logos deben usar una URL http(s) o una ruta /images/.");
      return;
    }

    const teams: Array<{
      owner: TeamOwner;
      label: string;
      paste_url: string | null;
      members: Array<{ pokedex_id: number | null; nickname: string }>;
    }> = [];

    for (const [index, team] of draft.teams.entries()) {
      const label = team.label.trim();
      const pasteUrl = team.paste_url.trim();
      const hasContent = label || pasteUrl || team.members.trim();
      if (!hasContent) continue;
      if (!label) {
        setError(`Agrega una etiqueta al equipo ${index + 1}.`);
        return;
      }
      if (pasteUrl && !/^https?:\/\//i.test(pasteUrl)) {
        setError(`El enlace del equipo "${label}" debe comenzar con http:// o https://.`);
        return;
      }
      if (team.owner === "runner_up" && !runnerUpHandle) {
        setError("Indica el subcampeón antes de agregar sus equipos.");
        return;
      }

      const parsed = parseMembers(team.members);
      if (!parsed.success) {
        setError(parsed.error);
        return;
      }
      if (!pasteUrl && parsed.members.length === 0) {
        setError(`El equipo "${label}" necesita un enlace o al menos un Pokémon.`);
        return;
      }
      teams.push({
        owner: team.owner,
        label,
        paste_url: pasteUrl || null,
        members: parsed.members,
      });
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: saveError } = await supabase.rpc("save_hall_of_fame_entry", {
      p_id: editingId,
      p_tournament_id: tournament.id,
      p_champion_handle: championHandle,
      p_runner_up_handle: runnerUpHandle || null,
      p_players_count: playersCount,
      p_avatar_seed: draft.avatar_seed.trim() || championHandle.replace(/^@/, "").toLowerCase(),
      p_avatar_url: draft.avatar_url.trim() || null,
      p_logo_src: draft.logo_src.trim() || null,
      p_teams: teams,
    });

    if (saveError) {
      console.error("No se pudo guardar la entrada del Salón de la Fama.", saveError);
      setError("No se pudo guardar la entrada. Revisa los datos e inténtalo de nuevo.");
    } else {
      resetForm();
      setNotice(editingId ? "Entrada actualizada." : "Entrada creada.");
      await loadData();
    }
    setSaving(false);
  }

  async function deleteEntry(entry: HallEntryWithTeams) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }
    if (
      !window.confirm(`¿Eliminar la entrada de ${entry.volume}? Se borrarán también sus equipos.`)
    ) {
      return;
    }

    setBusyId(entry.id);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await supabase.from("hall_of_fame").delete().eq("id", entry.id);

    if (deleteError) {
      console.error("No se pudo eliminar la entrada del Salón de la Fama.", deleteError);
      setError("No se pudo eliminar la entrada. Comprueba tu conexión e inténtalo de nuevo.");
    } else {
      if (editingId === entry.id) resetForm();
      setNotice(`Entrada ${entry.volume} eliminada.`);
      await loadData();
    }
    setBusyId(null);
  }

  const availableTournaments = tournaments.filter(
    (tournament) =>
      (tournament.status === "completed" &&
        !entries.some(
          (entry) => entry.tournament_id === tournament.id && entry.id !== editingId,
        )) ||
      tournament.id === draft.tournament_id,
  );
  const inputClassName =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-gold/60";
  const labelClassName = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80";

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Medal size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">HALL OF FAME</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Registra campeones, subcampeones, enlaces y rosters Pokémon de cada edición completada.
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

      <form
        onSubmit={saveEntry}
        className="card-nebula mb-8 rounded-2xl border border-gold/20 p-5 sm:p-6"
      >
        <h2 className="mb-5 font-display text-lg text-gold">
          {editingId ? "EDITAR ENTRADA" : "NUEVA ENTRADA"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className={labelClassName}>Edición completada</span>
            <select
              className={inputClassName}
              value={draft.tournament_id}
              onChange={(event) => setDraft({ ...draft, tournament_id: event.target.value })}
              required
            >
              <option value="">Selecciona una edición</option>
              {availableTournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.volume} · {tournament.game}
                </option>
              ))}
            </select>
            {availableTournaments.length === 0 && (
              <span className="mt-1 block text-xs text-muted-foreground">
                Primero registra una edición completada desde Torneos.
              </span>
            )}
          </label>
          <label>
            <span className={labelClassName}>Campeón</span>
            <input
              className={inputClassName}
              value={draft.champion_handle}
              onChange={(event) => setDraft({ ...draft, champion_handle: event.target.value })}
              placeholder="@usuario"
              maxLength={80}
              required
            />
          </label>
          <label>
            <span className={labelClassName}>Subcampeón (opcional)</span>
            <input
              className={inputClassName}
              value={draft.runner_up_handle}
              onChange={(event) => setDraft({ ...draft, runner_up_handle: event.target.value })}
              placeholder="@usuario"
              maxLength={80}
            />
          </label>
          <label>
            <span className={labelClassName}>Participantes</span>
            <input
              className={inputClassName}
              type="number"
              min={0}
              step={1}
              value={draft.players_count}
              onChange={(event) => setDraft({ ...draft, players_count: event.target.value })}
              required
            />
          </label>
          <label>
            <span className={labelClassName}>Semilla del avatar (opcional)</span>
            <input
              className={inputClassName}
              value={draft.avatar_seed}
              onChange={(event) => setDraft({ ...draft, avatar_seed: event.target.value })}
              placeholder="Se genera desde el nombre del campeón"
            />
          </label>
          <label>
            <span className={labelClassName}>URL del avatar (opcional)</span>
            <input
              className={inputClassName}
              value={draft.avatar_url}
              onChange={(event) => setDraft({ ...draft, avatar_url: event.target.value })}
              placeholder="https://... o /images/..."
            />
          </label>
          <label>
            <span className={labelClassName}>Logo de la edición (opcional)</span>
            <input
              className={inputClassName}
              value={draft.logo_src}
              onChange={(event) => setDraft({ ...draft, logo_src: event.target.value })}
              placeholder="https://... o /images/..."
            />
          </label>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <h3 className="inline-flex items-center gap-2 font-display text-sm tracking-widest text-gold">
            <Users size={15} /> EQUIPOS
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, teams: [...draft.teams, emptyTeam("champion")] })}
              className="rounded-lg border border-gold/20 px-3 py-2 text-[10px] font-bold tracking-wider text-gold transition hover:bg-gold/10"
            >
              + EQUIPO DEL CAMPEÓN
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft({ ...draft, teams: [...draft.teams, emptyTeam("runner_up")] })
              }
              className="rounded-lg border border-gold/20 px-3 py-2 text-[10px] font-bold tracking-wider text-gold transition hover:bg-gold/10"
            >
              + EQUIPO DEL SUBCAMPEÓN
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {draft.teams.map((team, index) => (
            <fieldset
              key={index}
              className="rounded-xl border border-gold/10 p-4"
              aria-label={`Equipo ${index + 1}`}
            >
              <legend className="font-display text-xs tracking-widest text-gold">
                EQUIPO {index + 1}
              </legend>
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      teams: draft.teams.filter((_, teamIndex) => teamIndex !== index),
                    })
                  }
                  className="text-xs text-muted-foreground transition hover:text-pink"
                  aria-label={`Quitar equipo ${index + 1}`}
                >
                  Quitar
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={labelClassName}>Pertenece a</span>
                  <select
                    className={inputClassName}
                    value={team.owner}
                    onChange={(event) =>
                      updateTeam(index, { owner: event.target.value as TeamOwner })
                    }
                  >
                    <option value="champion">Campeón</option>
                    <option value="runner_up">Subcampeón</option>
                  </select>
                </label>
                <label>
                  <span className={labelClassName}>Etiqueta</span>
                  <input
                    className={inputClassName}
                    value={team.label}
                    onChange={(event) => updateTeam(index, { label: event.target.value })}
                    placeholder="Equipo 1"
                    maxLength={80}
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className={labelClassName}>Link del paste (opcional)</span>
                  <input
                    className={inputClassName}
                    type="url"
                    value={team.paste_url}
                    onChange={(event) => updateTeam(index, { paste_url: event.target.value })}
                    placeholder="https://pokepast.es/..."
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className={labelClassName}>Pokémon, uno por línea</span>
                  <textarea
                    className={`${inputClassName} min-h-28 resize-y`}
                    value={team.members}
                    onChange={(event) => updateTeam(index, { members: event.target.value })}
                    placeholder={
                      "Ejemplo:\n409, Leonardos\n135, Wawito\nPikachu (sin número de Pokédex)"
                    }
                    rows={4}
                  />
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    Formato: número de Pokédex, apodo. También puedes dejar solo el apodo.
                  </span>
                </label>
              </div>
            </fieldset>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving || !isSupabaseConfigured}
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editingId ? <Pencil size={14} /> : <Plus size={14} />}
            {saving ? "GUARDANDO..." : editingId ? "GUARDAR CAMBIOS" : "CREAR ENTRADA"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-gold/20 px-4 py-2.5 text-xs font-semibold text-muted-foreground transition hover:border-gold/50 hover:text-gold"
            >
              CANCELAR
            </button>
          )}
        </div>
      </form>

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-lg text-foreground">ENTRADAS</h2>
        <span className="text-xs text-muted-foreground">
          {entries.length} {entries.length === 1 ? "edición" : "ediciones"}
        </span>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Cargando entradas...</p>}
      {!loading && entries.length === 0 && !error && (
        <p className="card-nebula rounded-2xl p-5 text-sm text-muted-foreground">
          Todavía no hay entradas en el Salón de la Fama.
        </p>
      )}
      <div className="space-y-3">
        {entries.map((entry) => (
          <article
            key={entry.id}
            className="card-nebula flex flex-col gap-4 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-gold">{entry.volume}</span>
                <span className="text-xs text-muted-foreground">{entry.game}</span>
                <span className="text-[10px] text-muted-foreground">
                  {entry.players_count} participantes
                </span>
              </div>
              <h3 className="mt-1 truncate font-semibold text-foreground">
                {entry.champion_handle}
                {entry.runner_up_handle ? ` · ${entry.runner_up_handle}` : ""}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {entry.teams.length} {entry.teams.length === 1 ? "equipo" : "equipos"}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => editEntry(entry)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-gold/10 text-muted-foreground transition hover:border-gold/40 hover:text-gold"
                aria-label={`Editar entrada ${entry.volume}`}
                title="Editar entrada"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                onClick={() => void deleteEntry(entry)}
                disabled={busyId === entry.id}
                className="grid h-9 w-9 place-items-center rounded-lg border border-pink/10 text-muted-foreground transition hover:border-pink/40 hover:text-pink disabled:opacity-50"
                aria-label={`Eliminar entrada ${entry.volume}`}
                title="Eliminar entrada"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
