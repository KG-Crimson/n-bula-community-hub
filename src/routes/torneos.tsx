import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Calendar, Users } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Event = Database["public"]["Tables"]["eventos"]["Row"];

export const Route = createFileRoute("/torneos")({
  head: () => ({
    meta: [
      { title: "Torneos — Nébula" },
      {
        name: "description",
        content: "Información del próximo torneo y eventos de la comunidad Nébula.",
      },
      { property: "og:title", content: "Torneos — Nébula" },
      { property: "og:description", content: "Próximo torneo y eventos competitivos de Nébula." },
    ],
  }),
  component: TorneosPage,
});

function formatEventDate(date: string) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(/\./g, "")
    .toUpperCase();
}

function TorneosPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      if (!supabase) {
        setError(supabaseConfigurationError);
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("eventos")
        .select("*")
        .in("status", ["upcoming", "active"])
        .order("date", { ascending: true });

      if (!active) return;
      if (queryError) {
        console.error("No se pudieron cargar los eventos de Supabase.", queryError);
        setError(
          "No se pudieron cargar los eventos. Comprueba que la migración de Torneos esté aplicada.",
        );
      } else {
        setError(null);
        setEvents(data);
      }
      setLoading(false);
    }

    void loadEvents();
    const channel = supabase
      ?.channel("public-eventos")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "eventos" },
        () => void loadEvents(),
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(`La suscripción en tiempo real de eventos terminó con estado ${status}.`);
        }
      });

    return () => {
      active = false;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="pt-10">
      <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">CALENDARIO</div>
            <h2 className="font-display text-3xl text-purple-gradient sm:text-4xl md:text-5xl">
              PRÓXIMOS EVENTOS
            </h2>
          </div>

          {loading && (
            <p className="text-center text-sm text-muted-foreground" aria-live="polite">
              Cargando eventos...
            </p>
          )}
          {error && (
            <p className="card-nebula rounded-2xl p-5 text-sm text-pink" role="alert">
              {error}
            </p>
          )}
          {!loading && !error && events.length === 0 && (
            <p className="card-nebula rounded-2xl p-5 text-center text-sm text-muted-foreground">
              No hay eventos próximos por el momento.
            </p>
          )}

          <div className="space-y-3" aria-busy={loading}>
            {events.map((event) => (
              <article
                key={event.id}
                className="card-nebula flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex items-center gap-2 sm:w-36">
                  <Calendar className="h-4 w-4 shrink-0 text-gold" />
                  <time dateTime={event.date} className="font-display text-lg text-gold">
                    {formatEventDate(event.date)}
                  </time>
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-foreground">{event.title}</div>
                  {event.details && (
                    <p className="mt-1 text-xs text-muted-foreground">{event.details}</p>
                  )}
                  {event.players > 0 && (
                    <div className="mt-1 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> {event.players} jugadores máx.
                      </span>
                    </div>
                  )}
                </div>
                <span
                  className={`rounded-full border px-5 py-2 text-center text-[10px] font-bold tracking-widest ${
                    event.status === "active"
                      ? "border-pink/40 bg-pink/5 text-pink"
                      : "border-gold/40 bg-gold/5 text-foreground"
                  }`}
                >
                  {event.status === "active" ? "EN CURSO" : "PRÓXIMAMENTE"}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
