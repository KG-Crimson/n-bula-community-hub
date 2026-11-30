import { useCallback, useEffect, useState, type LucideIcon } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Clock3,
  Grid3x3,
  Image,
  Map,
  Megaphone,
  Star,
  Sword,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Artwork = Pick<
  Database["public"]["Tables"]["artworks"]["Row"],
  "id" | "title" | "artist" | "approved" | "created_at"
>;
type Tournament = Pick<
  Database["public"]["Tables"]["tournaments"]["Row"],
  "id" | "volume" | "game" | "status"
>;
type AdminRoute =
  | "/admin/anuncios"
  | "/admin/torneos"
  | "/admin/sectores"
  | "/admin/salon"
  | "/admin/aventura"
  | "/admin/combates"
  | "/admin/multimedia";

const QUICK_LINKS: {
  label: string;
  description: string;
  to: AdminRoute;
  icon: LucideIcon;
}[] = [
  { label: "Anuncios", description: "Publica comunicados", to: "/admin/anuncios", icon: Megaphone },
  {
    label: "Torneos",
    description: "Edita ediciones y eventos",
    to: "/admin/torneos",
    icon: Trophy,
  },
  {
    label: "Sectores",
    description: "Administra participantes",
    to: "/admin/sectores",
    icon: Grid3x3,
  },
  { label: "Salón de la Fama", description: "Gestiona campeones", to: "/admin/salon", icon: Star },
  { label: "Aventura", description: "Edita tramos y reglas", to: "/admin/aventura", icon: Map },
  {
    label: "Combates",
    description: "Edita reglas y recompensas",
    to: "/admin/combates",
    icon: Sword,
  },
  {
    label: "Multimedia",
    description: "Modera y publica obras",
    to: "/admin/multimedia",
    icon: Image,
  },
];

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { profile } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [recentArtworks, setRecentArtworks] = useState<Artwork[]>([]);
  const [currentTournament, setCurrentTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const [pendingQuery, recentQuery, tournamentsQuery] = await Promise.all([
      client.from("artworks").select("id", { count: "exact", head: true }).eq("approved", false),
      client
        .from("artworks")
        .select("id, title, artist, approved, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
      client
        .from("tournaments")
        .select("id, volume, game, status")
        .neq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (
      pendingQuery.error ||
      pendingQuery.count === null ||
      recentQuery.error ||
      !recentQuery.data ||
      tournamentsQuery.error ||
      !tournamentsQuery.data
    ) {
      console.error("No se pudo cargar el resumen del panel.", {
        pending: pendingQuery.error,
        recent: recentQuery.error,
        tournaments: tournamentsQuery.error,
      });
      setError("No se pudo cargar el resumen. Comprueba que las migraciones estén aplicadas.");
      setLoading(false);
      return;
    }

    setPendingCount(pendingQuery.count);
    setRecentArtworks(recentQuery.data);
    setCurrentTournament(
      tournamentsQuery.data.find((tournament) => tournament.status === "ongoing") ??
        tournamentsQuery.data.find((tournament) => tournament.status === "upcoming") ??
        null,
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
    const client = supabase;
    if (!client) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void loadDashboard(), 300);
    };
    const channel = client
      .channel("staff-dashboard")
      .on("postgres_changes", { event: "*", schema: "public", table: "artworks" }, scheduleRefresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        scheduleRefresh,
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [loadDashboard]);

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Trophy size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">DASHBOARD</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Bienvenido al panel de staff,{" "}
          <span className="font-semibold text-gold">@{profile?.username}</span>. Aquí tienes el
          resumen de la comunidad y accesos rápidos de gestión.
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

      <section className="mb-8 grid gap-4 md:grid-cols-2" aria-label="Resumen">
        <Link
          to="/admin/multimedia"
          className="card-nebula group rounded-2xl border border-gold/20 p-5 transition hover:border-gold/50"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-muted-foreground">
                OBRAS PENDIENTES
              </p>
              <p className="mt-2 font-display text-3xl text-gold">{loading ? "—" : pendingCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">Esperando revisión del staff</p>
            </div>
            <Image className="text-gold" size={20} />
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gold">
            Ir a moderación
            <ArrowUpRight
              size={14}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </span>
        </Link>

        <div className="card-nebula rounded-2xl border border-gold/20 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-muted-foreground">
                TORNEO EN CURSO O PRÓXIMO
              </p>
              {loading ? (
                <p className="mt-3 text-sm text-muted-foreground">Cargando torneo...</p>
              ) : currentTournament ? (
                <>
                  <p className="mt-2 font-display text-lg text-gold">{currentTournament.volume}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{currentTournament.game}</p>
                  <span className="mt-3 inline-block rounded-full border border-gold/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">
                    {currentTournament.status === "ongoing" ? "En curso" : "Próximo"}
                  </span>
                </>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  No hay torneos activos o próximos.
                </p>
              )}
            </div>
            <Trophy className="text-gold" size={20} />
          </div>
          <Link
            to="/admin/torneos"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gold hover:text-gold-bright"
          >
            Gestionar torneos <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-4">
          <h2 className="font-display text-lg text-gold">ACCESOS RÁPIDOS</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Administra las secciones de la comunidad.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 rounded-xl border border-gold/15 bg-background/30 p-4 transition hover:border-gold/40 hover:bg-gold/5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/20 bg-gold/5 text-gold">
                <item.icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {item.label}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {item.description}
                </span>
              </span>
              <ArrowUpRight
                size={15}
                className="shrink-0 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold"
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/20 p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock3 size={17} className="text-gold" />
          <div>
            <h2 className="font-display text-lg text-gold">ACTIVIDAD RECIENTE</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Últimos movimientos de Multimedia
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando actividad...</p>
        ) : recentArtworks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay actividad en Multimedia.</p>
        ) : (
          <ul className="divide-y divide-gold/10">
            {recentArtworks.map((artwork) => (
              <li
                key={artwork.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{artwork.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {artwork.artist} · {artwork.approved ? "Publicada" : "En revisión"}
                  </p>
                </div>
                <time
                  dateTime={artwork.created_at}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {new Intl.DateTimeFormat("es", {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  }).format(new Date(artwork.created_at))}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
