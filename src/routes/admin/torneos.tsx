import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Pencil, Plus, Trash2, Trophy } from "lucide-react";
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Event = Database["public"]["Tables"]["eventos"]["Row"];

type TournamentDraft = {
  volume: string;
  game: string;
  champion_sector: string;
  status: Tournament["status"];
};

type EventDraft = {
  title: string;
  date: string;
  details: string;
  players: string;
  status: Event["status"];
};

function localDate() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function emptyTournament(): TournamentDraft {
  return { volume: "", game: "", champion_sector: "", status: "upcoming" };
}

function emptyEvent(): EventDraft {
  return { title: "", date: localDate(), details: "", players: "80", status: "upcoming" };
}

export const Route = createFileRoute("/admin/torneos")({
  component: AdminTorneosPage,
});

function AdminTorneosPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [tournamentDraft, setTournamentDraft] = useState<TournamentDraft>(emptyTournament);
  const [eventDraft, setEventDraft] = useState<EventDraft>(emptyEvent);
  const [editingTournamentId, setEditingTournamentId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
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
    const [tournamentResult, eventResult] = await Promise.all([
      supabase.from("tournaments").select("*").order("volume", { ascending: true }),
      supabase.from("eventos").select("*").order("date", { ascending: true }),
    ]);

    if (tournamentResult.error || eventResult.error) {
      const loadError = tournamentResult.error ?? eventResult.error;
      console.error("No se pudieron cargar los torneos y eventos.", loadError);
      setError(
        "No se pudieron cargar los datos. Comprueba que la migración de Torneos esté aplicada y que tu cuenta sea staff.",
      );
    } else {
      setTournaments(tournamentResult.data);
      setEvents(eventResult.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function resetTournamentForm() {
    setEditingTournamentId(null);
    setTournamentDraft(emptyTournament());
  }

  function resetEventForm() {
    setEditingEventId(null);
    setEventDraft(emptyEvent());
  }

  async function saveTournament(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }

    const payload = {
      volume: tournamentDraft.volume.trim(),
      game: tournamentDraft.game.trim(),
      champion_sector: tournamentDraft.champion_sector.trim() || null,
      status: tournamentDraft.status,
    };
    if (!payload.volume || !payload.game) {
      setError("Completa la edición y el juego.");
      return;
    }

    setSaving(true);
    setError(null);
    const result = editingTournamentId
      ? await supabase.from("tournaments").update(payload).eq("id", editingTournamentId)
      : await supabase.from("tournaments").insert(payload);

    if (result.error) {
      console.error("No se pudo guardar la edición.", result.error);
      setError(
        "No se pudo guardar la edición. Verifica que el número de edición no esté repetido.",
      );
    } else {
      const message = editingTournamentId ? "Edición actualizada." : "Edición creada.";
      resetTournamentForm();
      setNotice(message);
      await loadData();
    }
    setSaving(false);
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }

    const players = Number(eventDraft.players);
    const payload = {
      title: eventDraft.title.trim(),
      date: eventDraft.date,
      details: eventDraft.details.trim(),
      players,
      status: eventDraft.status,
    };
    if (!payload.title || !payload.date || !Number.isInteger(players) || players < 0) {
      setError("Completa los datos del evento y usa un máximo de jugadores válido.");
      return;
    }

    setSaving(true);
    setError(null);
    const result = editingEventId
      ? await supabase.from("eventos").update(payload).eq("id", editingEventId)
      : await supabase.from("eventos").insert(payload);

    if (result.error) {
      console.error("No se pudo guardar el evento.", result.error);
      setError("No se pudo guardar el evento. Verifica los datos e inténtalo de nuevo.");
    } else {
      const message = editingEventId ? "Evento actualizado." : "Evento creado.";
      resetEventForm();
      setNotice(message);
      await loadData();
    }
    setSaving(false);
  }

  async function deleteTournament(tournament: Tournament) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }
    if (
      !window.confirm(
        `¿Eliminar la edición ${tournament.volume}? No se puede eliminar si ya tiene una entrada en el Salón de la Fama.`,
      )
    ) {
      return;
    }

    setBusyId(tournament.id);
    setError(null);
    const { error: deleteError } = await supabase
      .from("tournaments")
      .delete()
      .eq("id", tournament.id);

    if (deleteError) {
      console.error("No se pudo eliminar la edición.", deleteError);
      setError(
        "No se pudo eliminar la edición. Si está en el Salón de la Fama, elimina primero esa entrada.",
      );
    } else {
      setNotice(`Edición ${tournament.volume} eliminada.`);
      if (editingTournamentId === tournament.id) resetTournamentForm();
      await loadData();
    }
    setBusyId(null);
  }

  async function deleteEvent(event: Event) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }
    if (!window.confirm(`¿Eliminar el evento "${event.title}"?`)) return;

    setBusyId(event.id);
    setError(null);
    const { error: deleteError } = await supabase.from("eventos").delete().eq("id", event.id);

    if (deleteError) {
      console.error("No se pudo eliminar el evento.", deleteError);
      setError("No se pudo eliminar el evento. Comprueba tu conexión e inténtalo de nuevo.");
    } else {
      setNotice("Evento eliminado.");
      if (editingEventId === event.id) resetEventForm();
      await loadData();
    }
    setBusyId(null);
  }

  const inputClassName =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-gold/60";
  const labelClassName = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80";
  const buttonClassName =
    "btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Trophy size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">TORNEOS</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Administra las ediciones del campeonato y los eventos próximos.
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

      <section className="mb-10">
        <div className="mb-4 flex items-center gap-2">
          <Trophy size={16} className="text-gold" />
          <h2 className="font-display text-lg text-foreground">EDICIONES</h2>
        </div>
        <form
          onSubmit={saveTournament}
          className="card-nebula mb-5 rounded-2xl border border-gold/20 p-5 sm:p-6"
        >
          <h3 className="mb-4 font-display text-sm tracking-widest text-gold">
            {editingTournamentId ? "EDITAR EDICIÓN" : "NUEVA EDICIÓN"}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className={labelClassName}>Edición (ej. V9)</span>
              <input
                className={inputClassName}
                value={tournamentDraft.volume}
                onChange={(event) =>
                  setTournamentDraft({ ...tournamentDraft, volume: event.target.value })
                }
                maxLength={30}
                required
              />
            </label>
            <label>
              <span className={labelClassName}>Juego</span>
              <input
                className={inputClassName}
                value={tournamentDraft.game}
                onChange={(event) =>
                  setTournamentDraft({ ...tournamentDraft, game: event.target.value })
                }
                required
              />
            </label>
            <label>
              <span className={labelClassName}>Sector campeón (opcional)</span>
              <input
                className={inputClassName}
                value={tournamentDraft.champion_sector}
                onChange={(event) =>
                  setTournamentDraft({ ...tournamentDraft, champion_sector: event.target.value })
                }
              />
            </label>
            <label>
              <span className={labelClassName}>Estado</span>
              <select
                className={inputClassName}
                value={tournamentDraft.status}
                onChange={(event) =>
                  setTournamentDraft({
                    ...tournamentDraft,
                    status: event.target.value as Tournament["status"],
                  })
                }
              >
                <option value="upcoming">Próximo</option>
                <option value="ongoing">En curso</option>
                <option value="completed">Completado</option>
              </select>
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || !isSupabaseConfigured}
              className={buttonClassName}
            >
              {editingTournamentId ? <Pencil size={14} /> : <Plus size={14} />}
              {saving ? "GUARDANDO..." : editingTournamentId ? "GUARDAR CAMBIOS" : "CREAR EDICIÓN"}
            </button>
            {editingTournamentId && (
              <button
                type="button"
                onClick={resetTournamentForm}
                className="rounded-xl border border-gold/20 px-4 py-2.5 text-xs font-semibold text-muted-foreground transition hover:border-gold/50 hover:text-gold"
              >
                CANCELAR
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          {tournaments.map((tournament) => (
            <article
              key={tournament.id}
              className="card-nebula flex flex-col gap-3 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-gold">{tournament.volume}</span>
                  <span className="text-xs text-muted-foreground">{tournament.game}</span>
                  <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[9px] font-bold uppercase text-gold">
                    {tournament.status}
                  </span>
                </div>
                {tournament.champion_sector && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sector campeón: {tournament.champion_sector}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTournamentId(tournament.id);
                    setTournamentDraft({
                      volume: tournament.volume,
                      game: tournament.game,
                      champion_sector: tournament.champion_sector ?? "",
                      status: tournament.status,
                    });
                    setError(null);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-gold/10 text-muted-foreground transition hover:border-gold/40 hover:text-gold"
                  aria-label={`Editar ${tournament.volume}`}
                  title="Editar edición"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteTournament(tournament)}
                  disabled={busyId === tournament.id}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-pink/10 text-muted-foreground transition hover:border-pink/40 hover:text-pink disabled:opacity-50"
                  aria-label={`Eliminar ${tournament.volume}`}
                  title="Eliminar edición"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
          {!loading && tournaments.length === 0 && !error && (
            <p className="text-sm text-muted-foreground">Todavía no hay ediciones registradas.</p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={16} className="text-gold" />
          <h2 className="font-display text-lg text-foreground">EVENTOS</h2>
        </div>
        <form
          onSubmit={saveEvent}
          className="card-nebula mb-5 rounded-2xl border border-gold/20 p-5 sm:p-6"
        >
          <h3 className="mb-4 font-display text-sm tracking-widest text-gold">
            {editingEventId ? "EDITAR EVENTO" : "NUEVO EVENTO"}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelClassName}>Título</span>
              <input
                className={inputClassName}
                value={eventDraft.title}
                onChange={(event) => setEventDraft({ ...eventDraft, title: event.target.value })}
                maxLength={160}
                required
              />
            </label>
            <label>
              <span className={labelClassName}>Fecha</span>
              <input
                className={inputClassName}
                type="date"
                value={eventDraft.date}
                onChange={(event) => setEventDraft({ ...eventDraft, date: event.target.value })}
                required
              />
            </label>
            <label>
              <span className={labelClassName}>Máximo de jugadores</span>
              <input
                className={inputClassName}
                type="number"
                min={0}
                step={1}
                value={eventDraft.players}
                onChange={(event) => setEventDraft({ ...eventDraft, players: event.target.value })}
                required
              />
            </label>
            <label>
              <span className={labelClassName}>Estado</span>
              <select
                className={inputClassName}
                value={eventDraft.status}
                onChange={(event) =>
                  setEventDraft({ ...eventDraft, status: event.target.value as Event["status"] })
                }
              >
                <option value="upcoming">Próximo</option>
                <option value="active">Activo</option>
                <option value="done">Completado</option>
              </select>
            </label>
            <label className="sm:col-span-2">
              <span className={labelClassName}>Detalles</span>
              <textarea
                className={`${inputClassName} min-h-24 resize-y`}
                value={eventDraft.details}
                onChange={(event) => setEventDraft({ ...eventDraft, details: event.target.value })}
                rows={3}
              />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || !isSupabaseConfigured}
              className={buttonClassName}
            >
              {editingEventId ? <Pencil size={14} /> : <Plus size={14} />}
              {saving ? "GUARDANDO..." : editingEventId ? "GUARDAR CAMBIOS" : "CREAR EVENTO"}
            </button>
            {editingEventId && (
              <button
                type="button"
                onClick={resetEventForm}
                className="rounded-xl border border-gold/20 px-4 py-2.5 text-xs font-semibold text-muted-foreground transition hover:border-gold/50 hover:text-gold"
              >
                CANCELAR
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          {events.map((event) => (
            <article
              key={event.id}
              className="card-nebula flex flex-col gap-3 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <time className="text-xs text-gold" dateTime={event.date}>
                    {event.date}
                  </time>
                  <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[9px] font-bold uppercase text-gold">
                    {event.status}
                  </span>
                </div>
                <h3 className="mt-1 font-semibold text-foreground">{event.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{event.details}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEventId(event.id);
                    setEventDraft({
                      title: event.title,
                      date: event.date,
                      details: event.details,
                      players: String(event.players),
                      status: event.status,
                    });
                    setError(null);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-gold/10 text-muted-foreground transition hover:border-gold/40 hover:text-gold"
                  aria-label="Editar evento"
                  title="Editar evento"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteEvent(event)}
                  disabled={busyId === event.id}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-pink/10 text-muted-foreground transition hover:border-pink/40 hover:text-pink disabled:opacity-50"
                  aria-label="Eliminar evento"
                  title="Eliminar evento"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
          {!loading && events.length === 0 && !error && (
            <p className="text-sm text-muted-foreground">Todavía no hay eventos registrados.</p>
          )}
        </div>
      </section>
    </div>
  );
}
