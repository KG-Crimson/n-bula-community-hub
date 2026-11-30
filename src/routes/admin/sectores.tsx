import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Grid3x3, Pencil, Plus, Save, Trash2, Trophy, Users } from "lucide-react";
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Sector = Database["public"]["Tables"]["sectors"]["Row"];
type Participant = Database["public"]["Tables"]["sector_participants"]["Row"];
type Standing = Database["public"]["Tables"]["sector_standings"]["Row"];
type SectorItem = Database["public"]["Tables"]["sector_championship_items"]["Row"];
type Candidate = Database["public"]["Functions"]["list_sector_profiles"]["Returns"][number];
type Category = SectorItem["category"];

type SectorDraft = { name: string; color: string };
type ItemDraft = { title: string; description: string; points: string };

const CATEGORIES: { id: Category; label: string; description: string }[] = [
  { id: "scoring", label: "Puntuación", description: "Acciones y puntos del campeonato." },
  { id: "mission", label: "Misiones", description: "Tipos de misiones y eventos especiales." },
  {
    id: "collaboration",
    label: "Colaboración",
    description: "Opciones de colaboración entre integrantes.",
  },
  {
    id: "recognition",
    label: "Reconocimientos",
    description: "Distinciones individuales y sus criterios.",
  },
  { id: "reward", label: "Recompensas", description: "Premios de cada posición del campeonato." },
];

function emptyItemDraft(): ItemDraft {
  return { title: "", description: "", points: "" };
}

function nextParticipantCode(name: string, participants: Participant[]) {
  const prefix =
    name
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 1)
      .toUpperCase() || "P";
  const usedCodes = new Set(participants.map((participant) => participant.code));
  let number = 1;
  let code = `${prefix}-${String(number).padStart(2, "0")}`;
  while (usedCodes.has(code)) {
    number += 1;
    code = `${prefix}-${String(number).padStart(2, "0")}`;
  }
  return code;
}

export const Route = createFileRoute("/admin/sectores")({
  component: AdminSectoresPage,
});

function AdminSectoresPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [items, setItems] = useState<SectorItem[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [sectorDrafts, setSectorDrafts] = useState<Record<string, SectorDraft>>({});
  const [standingDrafts, setStandingDrafts] = useState<Record<string, string>>({});
  const [profileDrafts, setProfileDrafts] = useState<Record<string, string>>({});
  const [manualNameDrafts, setManualNameDrafts] = useState<Record<string, string>>({});
  const [itemDrafts, setItemDrafts] = useState<Record<string, ItemDraft>>({});
  const [newItemDrafts, setNewItemDrafts] = useState<Record<Category, ItemDraft>>({
    scoring: emptyItemDraft(),
    mission: emptyItemDraft(),
    collaboration: emptyItemDraft(),
    recognition: emptyItemDraft(),
    reward: emptyItemDraft(),
  });
  const [newSectorDraft, setNewSectorDraft] = useState({ name: "", color: "#8B5CF6" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const [
      tournamentResult,
      sectorResult,
      participantResult,
      standingResult,
      itemResult,
      profileResult,
    ] = await Promise.all([
      client.from("tournaments").select("*").order("created_at", { ascending: false }),
      client.from("sectors").select("*").order("order_index", { ascending: true }),
      client.from("sector_participants").select("*").order("order_index", { ascending: true }),
      client.from("sector_standings").select("*"),
      client
        .from("sector_championship_items")
        .select("*")
        .order("order_index", { ascending: true }),
      client.rpc("list_sector_profiles"),
    ]);

    const loadError =
      tournamentResult.error ??
      sectorResult.error ??
      participantResult.error ??
      standingResult.error ??
      itemResult.error ??
      profileResult.error;
    if (
      loadError ||
      !tournamentResult.data ||
      !sectorResult.data ||
      !participantResult.data ||
      !standingResult.data ||
      !itemResult.data ||
      !profileResult.data
    ) {
      console.error(
        "No se pudieron cargar los datos de sectores.",
        loadError ?? new Error("Supabase devolvió datos incompletos."),
      );
      setError(
        "No se pudieron cargar los sectores. Comprueba que la migración esté aplicada y que tu cuenta tenga rol de staff.",
      );
      setLoading(false);
      return;
    }

    setTournaments(tournamentResult.data);
    setSectors(sectorResult.data);
    setParticipants(participantResult.data);
    setStandings(standingResult.data);
    setItems(itemResult.data);
    setCandidates(profileResult.data);
    setSectorDrafts(
      Object.fromEntries(
        sectorResult.data.map((sector) => [sector.id, { name: sector.name, color: sector.color }]),
      ),
    );
    setStandingDrafts(
      Object.fromEntries(
        standingResult.data.map((standing) => [standing.sector_id, String(standing.points)]),
      ),
    );
    setItemDrafts(
      Object.fromEntries(
        itemResult.data.map((item) => [
          item.id,
          {
            title: item.title,
            description: item.description ?? "",
            points: item.points ?? "",
          },
        ]),
      ),
    );
    setSelectedTournamentId((current) => {
      if (current && tournamentResult.data.some((tournament) => tournament.id === current)) {
        return current;
      }
      const currentTournament =
        tournamentResult.data.find((tournament) => tournament.status === "ongoing") ??
        tournamentResult.data.find((tournament) => tournament.status === "upcoming") ??
        tournamentResult.data[0];
      return currentTournament?.id ?? "";
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedTournament = tournaments.find(
    (tournament) => tournament.id === selectedTournamentId,
  );
  const tournamentSectors = sectors.filter(
    (sector) => sector.tournament_id === selectedTournamentId,
  );
  const tournamentParticipants = participants.filter(
    (participant) => participant.tournament_id === selectedTournamentId,
  );
  const tournamentItems = items.filter((item) => item.tournament_id === selectedTournamentId);
  const assignedProfileIds = new Set(
    tournamentParticipants
      .map((participant) => participant.profile_id)
      .filter((profileId): profileId is string => profileId !== null),
  );
  const availableCandidates = candidates.filter(
    (candidate) => !assignedProfileIds.has(candidate.id),
  );

  const participantsBySector = useMemo(() => {
    const bySector = new Map<string, Participant[]>();
    for (const participant of tournamentParticipants) {
      const current = bySector.get(participant.sector_id) ?? [];
      current.push(participant);
      bySector.set(participant.sector_id, current);
    }
    return bySector;
  }, [tournamentParticipants]);

  const inputClassName =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-gold/60";
  const labelClassName = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80";
  const buttonClassName =
    "btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:cursor-not-allowed disabled:opacity-50";

  function showError(message: string) {
    setError(message);
    setNotice(null);
  }

  async function addSector(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return showError(supabaseConfigurationError);
    if (!selectedTournamentId) return showError("Selecciona una edición.");

    const name = newSectorDraft.name.trim();
    if (!name) return showError("Escribe el nombre del sector.");
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.from("sectors").insert({
      tournament_id: selectedTournamentId,
      name,
      color: newSectorDraft.color,
      order_index: tournamentSectors.length,
    });
    if (saveError) {
      console.error("No se pudo crear el sector.", saveError);
      showError("No se pudo crear el sector. Comprueba que no exista otro con el mismo nombre.");
    } else {
      setNewSectorDraft({ name: "", color: "#8B5CF6" });
      setNotice(`Sector ${name} creado.`);
      await loadData();
    }
    setSaving(false);
  }

  async function saveSector(sector: Sector) {
    if (!supabase) return showError(supabaseConfigurationError);
    const draft = sectorDrafts[sector.id] ?? { name: sector.name, color: sector.color };
    const name = draft.name.trim();
    if (!name) return showError("El nombre del sector no puede quedar vacío.");

    setBusyId(sector.id);
    setError(null);
    const { error: saveError } = await supabase
      .from("sectors")
      .update({ name, color: draft.color })
      .eq("id", sector.id);
    if (saveError) {
      console.error("No se pudo actualizar el sector.", saveError);
      showError("No se pudo actualizar el sector. Comprueba el nombre y el color.");
    } else {
      setNotice(`Sector ${name} actualizado.`);
      await loadData();
    }
    setBusyId(null);
  }

  async function deleteSector(sector: Sector) {
    if (!supabase) return showError(supabaseConfigurationError);
    if (
      !window.confirm(
        `¿Eliminar el sector ${sector.name} y sus participantes? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    setBusyId(sector.id);
    setError(null);
    const { error: deleteError } = await supabase.from("sectors").delete().eq("id", sector.id);
    if (deleteError) {
      console.error("No se pudo eliminar el sector.", deleteError);
      showError("No se pudo eliminar el sector.");
    } else {
      setNotice(`Sector ${sector.name} eliminado.`);
      await loadData();
    }
    setBusyId(null);
  }

  async function setChampionSector(value: string) {
    if (!supabase || !selectedTournament) return;
    const champion = tournamentSectors.find((sector) => sector.id === value);
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase
      .from("tournaments")
      .update({ champion_sector: champion?.name ?? null })
      .eq("id", selectedTournament.id);
    if (saveError) {
      console.error("No se pudo actualizar el sector campeón.", saveError);
      showError("No se pudo actualizar el sector campeón.");
    } else {
      setNotice(
        champion ? `${champion.name} es ahora el sector campeón.` : "Sector campeón actualizado.",
      );
      await loadData();
    }
    setSaving(false);
  }

  async function addParticipant(sector: Sector) {
    if (!supabase) return showError(supabaseConfigurationError);
    const sectorParticipants = participantsBySector.get(sector.id) ?? [];
    if (sectorParticipants.length >= 20)
      return showError("Cada sector admite un máximo de 20 participantes.");
    const occupiedSlots = new Set(sectorParticipants.map((participant) => participant.slot));
    const slot = Array.from({ length: 20 }, (_, index) => index + 1).find(
      (candidateSlot) => !occupiedSlots.has(candidateSlot),
    );
    if (slot === undefined) return showError("No quedan espacios disponibles en este sector.");

    const profileId = profileDrafts[sector.id] ?? "";
    const candidate = candidates.find((profile) => profile.id === profileId);
    const name = candidate?.username ?? manualNameDrafts[sector.id]?.trim();
    if (!name) return showError("Selecciona un perfil o escribe el nombre del participante.");

    setBusyId(sector.id);
    setError(null);
    const { error: insertError } = await supabase.from("sector_participants").insert({
      tournament_id: selectedTournamentId,
      sector_id: sector.id,
      profile_id: candidate?.id ?? null,
      code: nextParticipantCode(name, sectorParticipants),
      name,
      slot,
      order_index: slot - 1,
    });
    if (insertError) {
      console.error("No se pudo asignar el participante.", insertError);
      showError(
        insertError.code === "23505"
          ? "Ese pokenauta ya está asignado en esta edición o el espacio cambió. Actualiza e inténtalo de nuevo."
          : "No se pudo asignar el participante. Verifica que el sector tenga espacio.",
      );
    } else {
      setProfileDrafts((current) => ({ ...current, [sector.id]: "" }));
      setManualNameDrafts((current) => ({ ...current, [sector.id]: "" }));
      setNotice(`${name} fue asignado a ${sector.name}.`);
      await loadData();
    }
    setBusyId(null);
  }

  async function deleteParticipant(participant: Participant) {
    if (!supabase) return showError(supabaseConfigurationError);
    setBusyId(participant.id);
    setError(null);
    const { error: deleteError } = await supabase
      .from("sector_participants")
      .delete()
      .eq("id", participant.id);
    if (deleteError) {
      console.error("No se pudo retirar al participante.", deleteError);
      showError("No se pudo retirar al participante.");
    } else {
      setNotice(`${participant.name} fue retirado del sector.`);
      await loadData();
    }
    setBusyId(null);
  }

  async function saveStanding(sector: Sector) {
    if (!supabase) return showError(supabaseConfigurationError);
    const points = Number(standingDrafts[sector.id] ?? "0");
    if (!Number.isFinite(points)) {
      return showError("Los puntos deben ser un número válido.");
    }
    setBusyId(sector.id);
    setError(null);
    const { error: saveError } = await supabase
      .from("sector_standings")
      .upsert({ sector_id: sector.id, points }, { onConflict: "sector_id" });
    if (saveError) {
      console.error("No se pudo actualizar la puntuación del sector.", saveError);
      showError("No se pudo guardar la puntuación.");
    } else {
      setNotice(`Puntuación de ${sector.name} actualizada.`);
      await loadData();
    }
    setBusyId(null);
  }

  function updateNewItemDraft(category: Category, field: keyof ItemDraft, value: string) {
    setNewItemDrafts((current) => ({
      ...current,
      [category]: { ...current[category], [field]: value },
    }));
  }

  async function addItem(category: Category) {
    if (!supabase || !selectedTournament) return showError(supabaseConfigurationError);
    const draft = newItemDrafts[category];
    const title = draft.title.trim();
    const description = draft.description.trim();
    const points = draft.points.trim();
    if (!title) return showError("Completa el título de la regla.");
    if (category === "scoring" && !points) return showError("Indica los puntos de esta acción.");
    if ((category === "recognition" || category === "reward") && !description) {
      return showError("Completa la descripción.");
    }

    const categoryItems = tournamentItems.filter((item) => item.category === category);
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from("sector_championship_items").insert({
      tournament_id: selectedTournament.id,
      category,
      title,
      description: description || null,
      points: points || null,
      order_index: Math.max(-1, ...categoryItems.map((item) => item.order_index)) + 1,
    });
    if (insertError) {
      console.error("No se pudo añadir el contenido del campeonato.", insertError);
      showError("No se pudo añadir el contenido. Comprueba que no exceda los límites permitidos.");
    } else {
      setNewItemDrafts((current) => ({ ...current, [category]: emptyItemDraft() }));
      setNotice("Contenido del campeonato añadido.");
      await loadData();
    }
    setSaving(false);
  }

  async function saveItem(item: SectorItem) {
    if (!supabase) return showError(supabaseConfigurationError);
    const draft = itemDrafts[item.id];
    if (!draft?.title.trim()) return showError("El título no puede quedar vacío.");
    if (item.category === "scoring" && !draft.points.trim()) {
      return showError("Indica los puntos de esta acción.");
    }
    if (
      (item.category === "recognition" || item.category === "reward") &&
      !draft.description.trim()
    ) {
      return showError("Completa la descripción.");
    }

    setBusyId(item.id);
    setError(null);
    const { error: saveError } = await supabase
      .from("sector_championship_items")
      .update({
        title: draft.title.trim(),
        description: draft.description.trim() || null,
        points: draft.points.trim() || null,
      })
      .eq("id", item.id);
    if (saveError) {
      console.error("No se pudo actualizar el contenido del campeonato.", saveError);
      showError("No se pudo guardar el contenido.");
    } else {
      setNotice("Contenido del campeonato actualizado.");
      await loadData();
    }
    setBusyId(null);
  }

  async function deleteItem(item: SectorItem) {
    if (!supabase) return showError(supabaseConfigurationError);
    setBusyId(item.id);
    setError(null);
    const { error: deleteError } = await supabase
      .from("sector_championship_items")
      .delete()
      .eq("id", item.id);
    if (deleteError) {
      console.error("No se pudo eliminar el contenido del campeonato.", deleteError);
      showError("No se pudo eliminar el contenido.");
    } else {
      setNotice("Contenido del campeonato eliminado.");
      await loadData();
    }
    setBusyId(null);
  }

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Grid3x3 size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">SECTORES</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Administra los sectores, sus participantes, la clasificación y las reglas del campeonato.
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
      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando sectores...</p>
      ) : (
        <>
          <section className="card-nebula mb-8 rounded-2xl border border-gold/20 p-5 sm:p-6">
            <label>
              <span className={labelClassName}>Edición</span>
              <select
                className={inputClassName}
                value={selectedTournamentId}
                onChange={(event) => setSelectedTournamentId(event.target.value)}
              >
                {tournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.volume} · {tournament.game}
                  </option>
                ))}
              </select>
            </label>
            {selectedTournament && (
              <label className="mt-4 block">
                <span className={labelClassName}>Sector campeón</span>
                <select
                  className={inputClassName}
                  value={
                    tournamentSectors.find(
                      (sector) => sector.name === selectedTournament.champion_sector,
                    )?.id ?? ""
                  }
                  onChange={(event) => void setChampionSector(event.target.value)}
                  disabled={saving}
                >
                  <option value="">Por definir</option>
                  {tournamentSectors.map((sector) => (
                    <option key={sector.id} value={sector.id}>
                      {sector.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {!selectedTournament && (
            <p className="text-sm text-muted-foreground">
              Primero crea una edición desde la sección Torneos.
            </p>
          )}

          {selectedTournament && (
            <>
              <section className="mb-10">
                <div className="mb-4 flex items-center gap-2">
                  <Users size={16} className="text-gold" />
                  <h2 className="font-display text-lg text-foreground">SECTORES Y PARTICIPANTES</h2>
                </div>

                <form
                  onSubmit={addSector}
                  className="card-nebula mb-5 rounded-2xl border border-gold/20 p-5"
                >
                  <h3 className="mb-4 font-display text-sm tracking-widest text-gold">
                    NUEVO SECTOR
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                    <label>
                      <span className={labelClassName}>Nombre</span>
                      <input
                        className={inputClassName}
                        value={newSectorDraft.name}
                        onChange={(event) =>
                          setNewSectorDraft((current) => ({ ...current, name: event.target.value }))
                        }
                        maxLength={60}
                        required
                      />
                    </label>
                    <label>
                      <span className={labelClassName}>Color</span>
                      <input
                        className="h-11 w-16 cursor-pointer rounded-lg border border-gold/20 bg-background/50 p-1"
                        type="color"
                        value={newSectorDraft.color}
                        onChange={(event) =>
                          setNewSectorDraft((current) => ({
                            ...current,
                            color: event.target.value,
                          }))
                        }
                        aria-label="Color del sector"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={saving || !isSupabaseConfigured}
                      className={buttonClassName}
                    >
                      <Plus size={14} />
                      CREAR SECTOR
                    </button>
                  </div>
                </form>

                <div className="space-y-5">
                  {tournamentSectors.map((sector) => {
                    const sectorParticipants = participantsBySector.get(sector.id) ?? [];
                    const draft = sectorDrafts[sector.id] ?? {
                      name: sector.name,
                      color: sector.color,
                    };
                    const standing = standings.find((entry) => entry.sector_id === sector.id);
                    return (
                      <article
                        key={sector.id}
                        className="card-nebula rounded-2xl border border-gold/15 p-5 sm:p-6"
                      >
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            void saveSector(sector);
                          }}
                        >
                          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
                            <label>
                              <span className={labelClassName}>Nombre del sector</span>
                              <input
                                className={inputClassName}
                                value={draft.name}
                                onChange={(event) =>
                                  setSectorDrafts((current) => ({
                                    ...current,
                                    [sector.id]: { ...draft, name: event.target.value },
                                  }))
                                }
                                maxLength={60}
                                required
                              />
                            </label>
                            <label>
                              <span className={labelClassName}>Color</span>
                              <input
                                className="h-11 w-16 cursor-pointer rounded-lg border border-gold/20 bg-background/50 p-1"
                                type="color"
                                value={draft.color}
                                onChange={(event) =>
                                  setSectorDrafts((current) => ({
                                    ...current,
                                    [sector.id]: { ...draft, color: event.target.value },
                                  }))
                                }
                                aria-label={`Color de ${sector.name}`}
                              />
                            </label>
                            <button
                              type="submit"
                              disabled={busyId === sector.id || !isSupabaseConfigured}
                              className={buttonClassName}
                            >
                              <Pencil size={14} />
                              GUARDAR
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteSector(sector)}
                              disabled={busyId === sector.id}
                              className="inline-flex h-11 items-center gap-2 rounded-xl border border-pink/30 px-3 text-xs font-bold text-pink transition hover:bg-pink/5 disabled:opacity-50"
                              aria-label={`Eliminar sector ${sector.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </form>

                        <div className="mt-6 border-t border-gold/10 pt-5">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <h3 className="font-display text-sm tracking-widest text-gold">
                              PARTICIPANTES
                            </h3>
                            <span className="text-xs text-muted-foreground">
                              {sectorParticipants.length}/20
                            </span>
                          </div>
                          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                            <label>
                              <span className={labelClassName}>Pokenauta registrado</span>
                              <select
                                className={inputClassName}
                                value={profileDrafts[sector.id] ?? ""}
                                onChange={(event) =>
                                  setProfileDrafts((current) => ({
                                    ...current,
                                    [sector.id]: event.target.value,
                                  }))
                                }
                              >
                                <option value="">Seleccionar perfil...</option>
                                {availableCandidates.map((candidate) => (
                                  <option key={candidate.id} value={candidate.id}>
                                    {candidate.username}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label>
                              <span className={labelClassName}>O nombre manual</span>
                              <input
                                className={inputClassName}
                                value={manualNameDrafts[sector.id] ?? ""}
                                onChange={(event) =>
                                  setManualNameDrafts((current) => ({
                                    ...current,
                                    [sector.id]: event.target.value,
                                  }))
                                }
                                maxLength={80}
                                placeholder="Para participantes sin cuenta"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => void addParticipant(sector)}
                              disabled={
                                busyId === sector.id ||
                                sectorParticipants.length >= 20 ||
                                (!profileDrafts[sector.id] && !manualNameDrafts[sector.id]?.trim())
                              }
                              className={buttonClassName}
                            >
                              <Plus size={14} />
                              AGREGAR
                            </button>
                          </div>
                          {sectorParticipants.length > 0 ? (
                            <ul className="space-y-2">
                              {sectorParticipants.map((participant) => (
                                <li
                                  key={participant.id}
                                  className="flex items-center justify-between gap-3 rounded-lg bg-background/40 px-3 py-2"
                                >
                                  <span className="min-w-0 text-sm text-foreground/90">
                                    <span className="mr-3 font-mono text-xs text-gold/80">
                                      {participant.code}
                                    </span>
                                    {participant.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void deleteParticipant(participant)}
                                    disabled={busyId === participant.id}
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-pink/20 text-pink transition hover:bg-pink/5 disabled:opacity-50"
                                    aria-label={`Retirar a ${participant.name}`}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              Aún no hay participantes.
                            </p>
                          )}
                        </div>

                        <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-gold/10 pt-5">
                          <label className="w-40">
                            <span className={labelClassName}>Puntos de clasificación</span>
                            <input
                              className={inputClassName}
                              type="number"
                              step="0.01"
                              value={standingDrafts[sector.id] ?? String(standing?.points ?? 0)}
                              onChange={(event) =>
                                setStandingDrafts((current) => ({
                                  ...current,
                                  [sector.id]: event.target.value,
                                }))
                              }
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => void saveStanding(sector)}
                            disabled={busyId === sector.id || !isSupabaseConfigured}
                            className={buttonClassName}
                          >
                            <Trophy size={14} />
                            GUARDAR PUNTOS
                          </button>
                        </div>
                      </article>
                    );
                  })}
                  {tournamentSectors.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No hay sectores en esta edición. Crea el primero usando el formulario.
                    </p>
                  )}
                </div>
              </section>

              <section>
                <div className="mb-4 flex items-center gap-2">
                  <Trophy size={16} className="text-gold" />
                  <h2 className="font-display text-lg text-foreground">REGLAS Y RECONOCIMIENTOS</h2>
                </div>
                <div className="space-y-6">
                  {CATEGORIES.map((category) => {
                    const categoryItems = tournamentItems.filter(
                      (item) => item.category === category.id,
                    );
                    const draft = newItemDrafts[category.id];
                    return (
                      <section
                        key={category.id}
                        className="card-nebula rounded-2xl border border-gold/15 p-5 sm:p-6"
                      >
                        <h3 className="font-display text-base text-gold">{category.label}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">{category.description}</p>
                        <div className="mt-4 space-y-3">
                          {categoryItems.map((item) => {
                            const itemDraft = itemDrafts[item.id] ?? {
                              title: item.title,
                              description: item.description ?? "",
                              points: item.points ?? "",
                            };
                            return (
                              <div
                                key={item.id}
                                className="grid gap-3 rounded-xl border border-gold/10 bg-background/30 p-3 sm:grid-cols-[1fr_1fr_auto]"
                              >
                                <label>
                                  <span className={labelClassName}>
                                    {category.id === "scoring"
                                      ? "Acción"
                                      : category.id === "reward"
                                        ? "Posición"
                                        : "Título"}
                                  </span>
                                  <input
                                    className={inputClassName}
                                    value={itemDraft.title}
                                    maxLength={160}
                                    onChange={(event) =>
                                      setItemDrafts((current) => ({
                                        ...current,
                                        [item.id]: { ...itemDraft, title: event.target.value },
                                      }))
                                    }
                                  />
                                </label>
                                {category.id === "scoring" ? (
                                  <label>
                                    <span className={labelClassName}>Puntos</span>
                                    <input
                                      className={inputClassName}
                                      value={itemDraft.points}
                                      maxLength={40}
                                      onChange={(event) =>
                                        setItemDrafts((current) => ({
                                          ...current,
                                          [item.id]: { ...itemDraft, points: event.target.value },
                                        }))
                                      }
                                    />
                                  </label>
                                ) : category.id === "recognition" || category.id === "reward" ? (
                                  <label>
                                    <span className={labelClassName}>Descripción</span>
                                    <input
                                      className={inputClassName}
                                      value={itemDraft.description}
                                      maxLength={1000}
                                      onChange={(event) =>
                                        setItemDrafts((current) => ({
                                          ...current,
                                          [item.id]: {
                                            ...itemDraft,
                                            description: event.target.value,
                                          },
                                        }))
                                      }
                                    />
                                  </label>
                                ) : (
                                  <div className="hidden sm:block" />
                                )}
                                <div className="flex items-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void saveItem(item)}
                                    disabled={busyId === item.id || !isSupabaseConfigured}
                                    className="grid h-10 w-10 place-items-center rounded-lg border border-gold/20 text-gold transition hover:bg-gold/5 disabled:opacity-50"
                                    aria-label="Guardar regla"
                                  >
                                    <Save size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void deleteItem(item)}
                                    disabled={busyId === item.id}
                                    className="grid h-10 w-10 place-items-center rounded-lg border border-pink/20 text-pink transition hover:bg-pink/5 disabled:opacity-50"
                                    aria-label="Eliminar regla"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-4 grid gap-3 rounded-xl border border-gold/15 bg-background/40 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                          <label>
                            <span className={labelClassName}>
                              {category.id === "scoring"
                                ? "Acción"
                                : category.id === "reward"
                                  ? "Posición"
                                  : "Título"}
                            </span>
                            <input
                              className={inputClassName}
                              value={draft.title}
                              maxLength={160}
                              onChange={(event) =>
                                updateNewItemDraft(category.id, "title", event.target.value)
                              }
                            />
                          </label>
                          {category.id === "scoring" ? (
                            <label>
                              <span className={labelClassName}>Puntos</span>
                              <input
                                className={inputClassName}
                                value={draft.points}
                                maxLength={40}
                                onChange={(event) =>
                                  updateNewItemDraft(category.id, "points", event.target.value)
                                }
                              />
                            </label>
                          ) : category.id === "recognition" || category.id === "reward" ? (
                            <label>
                              <span className={labelClassName}>Descripción</span>
                              <input
                                className={inputClassName}
                                value={draft.description}
                                maxLength={1000}
                                onChange={(event) =>
                                  updateNewItemDraft(category.id, "description", event.target.value)
                                }
                              />
                            </label>
                          ) : (
                            <div className="hidden sm:block" />
                          )}
                          <button
                            type="button"
                            onClick={() => void addItem(category.id)}
                            disabled={saving || !isSupabaseConfigured}
                            className={buttonClassName}
                          >
                            <Plus size={14} />
                            AGREGAR
                          </button>
                        </div>
                      </section>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
