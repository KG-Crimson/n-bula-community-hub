import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Megaphone, Pin, Users, type LucideIcon } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Announcement = Database["public"]["Tables"]["anuncios"]["Row"];

const ANNOUNCEMENT_ICONS: Record<string, LucideIcon> = {
  Megaphone,
  Pin,
  Users,
};

export const Route = createFileRoute("/anuncios")({
  head: () => ({
    meta: [
      { title: "Anuncios — Nébula" },
      {
        name: "description",
        content: "Últimas novedades, comunicados y actualizaciones de la comunidad Nébula.",
      },
      { property: "og:title", content: "Anuncios — Nébula" },
      { property: "og:description", content: "Últimas novedades y comunicados de Nébula." },
    ],
  }),
  component: AnunciosPage,
});

function formatAnnouncementDate(date: string) {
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

function AnunciosPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAnnouncements() {
      if (!supabase) {
        setError(supabaseConfigurationError);
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("anuncios")
        .select("*")
        .order("pinned", { ascending: false })
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

      if (!active) return;
      if (queryError) {
        console.error("No se pudieron cargar los anuncios de Supabase.", queryError);
        setError(
          "No se pudieron cargar los anuncios. Comprueba que la migración de Anuncios esté aplicada.",
        );
      } else {
        setAnnouncements(data);
      }
      setLoading(false);
    }

    void loadAnnouncements();
    const channel = supabase
      ?.channel("public-anuncios")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "anuncios" },
        () => void loadAnnouncements(),
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(`La suscripción en tiempo real de anuncios terminó con estado ${status}.`);
        }
      });

    return () => {
      active = false;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-12 text-center">
          <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">COMUNICADOS</div>
          <h1 className="font-display text-3xl text-purple-gradient sm:text-4xl md:text-6xl">
            ANUNCIOS
          </h1>
          <p className="mt-4 text-sm text-muted-foreground md:text-base">
            Todo lo importante que ocurre en Nébula, en un solo sitio.
          </p>
        </div>

        {loading && (
          <p className="text-center text-sm text-muted-foreground" aria-live="polite">
            Cargando anuncios...
          </p>
        )}

        {error && (
          <p className="card-nebula rounded-2xl p-5 text-sm text-pink" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && announcements.length === 0 && (
          <p className="card-nebula rounded-2xl p-6 text-center text-sm text-muted-foreground">
            Todavía no hay anuncios publicados.
          </p>
        )}

        {!error && announcements.length > 0 && (
          <div className="space-y-4" aria-busy={loading}>
            {announcements.map((announcement) => {
              const Icon = ANNOUNCEMENT_ICONS[announcement.icon_name] ?? Megaphone;

              return (
                <article
                  key={announcement.id}
                  className={`card-nebula rounded-2xl p-5 sm:p-6 ${
                    announcement.pinned
                      ? "border-gold/50 shadow-[0_0_30px_oklch(0.83_0.16_85/0.15)]"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="btn-gold grid h-11 w-11 shrink-0 place-items-center rounded-xl">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.25em] text-gold">
                          {announcement.tag}
                        </span>
                        {announcement.pinned && (
                          <span className="text-[10px] font-bold tracking-[0.25em] text-pink">
                            FIJADO
                          </span>
                        )}
                        <time
                          dateTime={announcement.date}
                          className="ml-auto text-[10px] tracking-[0.2em] text-muted-foreground"
                        >
                          {formatAnnouncementDate(announcement.date)}
                        </time>
                      </div>
                      <h2 className="mb-2 font-display text-xl text-foreground sm:text-2xl">
                        {announcement.title}
                      </h2>
                      <p className="break-words text-sm leading-relaxed text-muted-foreground">
                        {announcement.body}
                        {announcement.link && (
                          <a
                            href={announcement.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-1 inline-block break-all font-medium text-gold hover:underline"
                          >
                            {announcement.link}
                          </a>
                        )}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
