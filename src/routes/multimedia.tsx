import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Palette, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Artwork = Database["public"]["Tables"]["artworks"]["Row"];
type SubmissionDraft = { title: string; imageFile: File | null; tall: boolean };

const emptyDraft = (): SubmissionDraft => ({ title: "", imageFile: null, tall: false });
const ARTWORK_BUCKET = "artworks";
const MAX_ARTWORK_SIZE = 10 * 1024 * 1024;
const ALLOWED_ARTWORK_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export const Route = createFileRoute("/multimedia")({
  head: () => ({
    meta: [
      { title: "Multimedia — Nébula" },
      {
        name: "description",
        content: "Galería con los mejores dibujos y obras de los artistas de la comunidad Nébula.",
      },
      { property: "og:title", content: "Multimedia — Nébula" },
      { property: "og:description", content: "Galería de arte de la comunidad Nébula." },
    ],
  }),
  component: MultimediaPage,
});

function MultimediaPage() {
  const { loading: authLoading, profile, user } = useAuth();
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Artwork[]>([]);
  const [selected, setSelected] = useState<Artwork | null>(null);
  const [draft, setDraft] = useState<SubmissionDraft>(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadArtworks = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: queryError } = await client
      .from("artworks")
      .select("*")
      .eq("approved", true)
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: false });

    if (queryError || !data) {
      console.error("No se pudo cargar la galería multimedia.", queryError);
      setError(
        "No se pudo cargar la galería. Comprueba que la migración de Multimedia esté aplicada.",
      );
      setLoading(false);
      return;
    }
    setArtworks(data);

    if (user) {
      const { data: submissions, error: submissionsError } = await client
        .from("artworks")
        .select("*")
        .eq("submitted_by", user.id)
        .order("created_at", { ascending: false });
      if (submissionsError || !submissions) {
        console.error("No se pudieron cargar tus envíos de arte.", submissionsError);
        setError("La galería cargó, pero no se pudo consultar el estado de tus envíos.");
        setLoading(false);
        return;
      }
      setMySubmissions(submissions);
    } else {
      setMySubmissions([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadArtworks();
    const client = supabase;
    if (!client) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const channel = client
      .channel("public-artworks")
      .on("postgres_changes", { event: "*", schema: "public", table: "artworks" }, () => {
        if (refreshTimer) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => void loadArtworks(), 300);
      })
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [loadArtworks]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  async function submitArtwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return;
    }
    if (!user || !profile) {
      setError("Inicia sesión con una cuenta válida para enviar una obra.");
      return;
    }

    const title = draft.title.trim();
    const imageFile = draft.imageFile;
    if (!imageFile) {
      setError("Selecciona una imagen desde tu dispositivo.");
      return;
    }
    if (!ALLOWED_ARTWORK_TYPES.has(imageFile.type)) {
      setError("Solo se permiten imágenes JPG, PNG, WEBP o GIF.");
      return;
    }
    if (imageFile.size > MAX_ARTWORK_SIZE) {
      setError("La imagen no puede superar los 10 MB.");
      return;
    }
    if (!title) {
      setError("Escribe el título de la obra.");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    const extension = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const objectPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage
      .from(ARTWORK_BUCKET)
      .upload(objectPath, imageFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: imageFile.type,
      });
    if (uploadError) {
      console.error("No se pudo subir la obra.", uploadError);
      setError("No se pudo subir la imagen. Inténtalo de nuevo.");
      setSaving(false);
      return;
    }
    const { data: publicUrl } = client.storage.from(ARTWORK_BUCKET).getPublicUrl(objectPath);
    const imageUrl = publicUrl.publicUrl;

    const { error: insertError } = await client.from("artworks").insert({
      title,
      artist: `@${profile.username}`,
      image_url: imageUrl,
      tall: draft.tall,
      approved: false,
      submitted_by: user.id,
    });

    if (insertError) {
      console.error("No se pudo enviar la obra para moderación.", insertError);
      await client.storage.from(ARTWORK_BUCKET).remove([objectPath]);
      setError("No se pudo enviar la obra. Revisa los datos e inténtalo de nuevo.");
    } else {
      setDraft(emptyDraft());
      setNotice("Obra enviada. Aparecerá en la galería después de ser aprobada por el staff.");
      await loadArtworks();
    }
    setSaving(false);
  }

  async function deletePendingSubmission(artwork: Artwork) {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return;
    }
    if (artwork.approved || !window.confirm(`¿Cancelar el envío de "${artwork.title}"?`)) {
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await client
      .from("artworks")
      .delete()
      .eq("id", artwork.id)
      .eq("approved", false);
    if (deleteError) {
      console.error("No se pudo cancelar el envío de la obra.", deleteError);
      setError("No se pudo cancelar el envío. Inténtalo de nuevo.");
    } else {
      if (artwork.image_url?.includes("/storage/v1/object/public/artworks/")) {
        const objectPath = decodeURIComponent(
          artwork.image_url.split("/storage/v1/object/public/artworks/")[1],
        );
        await client.storage.from(ARTWORK_BUCKET).remove([objectPath]);
      }
      setNotice("Envío cancelado.");
      await loadArtworks();
    }
    setSaving(false);
  }

  const imageOrGradient = (artwork: Artwork, className: string) =>
    artwork.image_url ? (
      <img
        src={artwork.image_url}
        alt={artwork.title}
        loading="lazy"
        decoding="async"
        className={className}
      />
    ) : (
      <div
        className={`relative aspect-square bg-gradient-to-br ${artwork.gradient ?? "from-purple-600 to-pink-600"}`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,oklch(1_0_0/0.25),transparent_60%)]" />
        <div className="absolute inset-0 flex items-center justify-center opacity-30">
          <Palette className="h-16 w-16 text-white/80" />
        </div>
      </div>
    );

  return (
    <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 text-center">
          <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">GALERÍA</div>
          <h1 className="font-display text-3xl text-purple-gradient sm:text-4xl md:text-6xl">
            MULTIMEDIA
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground md:text-base">
            Los mejores dibujos y obras de los artistas de la comunidad Nébula.
            <span className="mt-1 block text-xs text-gold/80">
              Envía tu obra para que el staff la revise antes de publicarla.
            </span>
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
          <p className="mb-5 text-center text-sm text-muted-foreground">Cargando galería...</p>
        )}
        {!loading && !error && artworks.length === 0 && (
          <p className="mb-5 text-center text-sm text-muted-foreground">
            Todavía no hay obras aprobadas para mostrar.
          </p>
        )}

        <div className="columns-2 gap-3 md:columns-3 sm:gap-4 lg:columns-4">
          {artworks.map((artwork) => (
            <figure
              key={artwork.id}
              onClick={() => setSelected(artwork)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") setSelected(artwork);
              }}
              role="button"
              tabIndex={0}
              aria-label={`Ver obra ${artwork.title} de ${artwork.artist}`}
              className={`group relative mb-3 cursor-pointer break-inside-avoid overflow-hidden rounded-2xl border border-gold/20 bg-background shadow-[0_0_30px_oklch(0.65_0.24_305/0.15)] sm:mb-4 ${
                artwork.image_url ? "" : artwork.tall ? "aspect-[3/5]" : "aspect-square"
              }`}
            >
              {imageOrGradient(
                artwork,
                "h-auto w-full transition-transform duration-500 group-hover:scale-105",
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent opacity-90" />
              <figcaption className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
                <div className="truncate font-display text-sm text-foreground sm:text-base md:text-lg">
                  {artwork.title}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="truncate text-[10px] tracking-widest text-gold sm:text-xs">
                    {artwork.artist}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-pink sm:text-xs">
                    <Heart className="h-3 w-3 fill-current" /> {artwork.likes}
                  </span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        <section className="card-nebula mt-12 rounded-2xl border border-gold/20 p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="font-display text-xl text-gold">ENVÍA TU OBRA</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Selecciona una imagen JPG, PNG, WEBP o GIF de hasta 10 MB. La obra se publicará
              después de la aprobación del staff.
            </p>
          </div>

          {authLoading ? (
            <p className="text-sm text-muted-foreground">Verificando tu cuenta...</p>
          ) : !user ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold tracking-widest btn-gold hover:btn-gold-hover"
            >
              INICIA SESIÓN PARA ENVIAR
            </Link>
          ) : !profile ? (
            <p className="text-sm text-muted-foreground">
              No se pudo cargar tu perfil; no es posible enviar la obra.
            </p>
          ) : (
            <form onSubmit={submitArtwork} className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="mb-1.5 block text-xs font-semibold text-foreground/80">
                  Título
                </span>
                <input
                  className="w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60"
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  maxLength={120}
                  required
                />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-semibold text-foreground/80">
                  Imagen
                </span>
                <input
                  className="w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) =>
                    setDraft({ ...draft, imageFile: event.target.files?.[0] ?? null })
                  }
                  required
                />
                {draft.imageFile && (
                  <span className="mt-1.5 block truncate text-xs text-muted-foreground">
                    {draft.imageFile.name}
                  </span>
                )}
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground/80 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.tall}
                  onChange={(event) => setDraft({ ...draft, tall: event.target.checked })}
                  className="accent-[var(--gold-bright)]"
                />
                La obra tiene formato vertical
              </label>
              <button
                className="btn-gold w-fit rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                type="submit"
                disabled={saving}
              >
                {saving ? "ENVIANDO..." : "ENVIAR PARA REVISIÓN"}
              </button>
            </form>
          )}

          {user && mySubmissions.length > 0 && (
            <div className="mt-6 border-t border-gold/10 pt-5">
              <h3 className="mb-3 text-xs font-bold tracking-widest text-gold/80">TUS ENVÍOS</h3>
              <ul className="space-y-2">
                {mySubmissions.map((artwork) => (
                  <li
                    key={artwork.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/10 bg-background/40 px-3 py-2.5"
                  >
                    <span className="text-sm text-foreground">{artwork.title}</span>
                    <span
                      className={`text-xs font-semibold ${
                        artwork.approved ? "text-emerald-400" : "text-gold"
                      }`}
                    >
                      {artwork.approved ? "Publicada" : "Pendiente de revisión"}
                    </span>
                    {!artwork.approved && (
                      <button
                        type="button"
                        onClick={() => void deletePendingSubmission(artwork)}
                        disabled={saving}
                        className="text-xs text-pink transition hover:text-pink/80 disabled:opacity-50"
                      >
                        Cancelar envío
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="mt-8 text-center">
          <a
            href="https://discord.gg/GDPyeD7A3R"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-bold tracking-widest btn-gold hover:btn-gold-hover"
          >
            COMPARTE TU ARTE EN DISCORD
          </a>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Obra ${selected.title}`}
        >
          <div
            className="relative max-h-full w-full max-w-3xl overflow-auto rounded-3xl border border-gold/30 bg-background shadow-[0_0_60px_oklch(0.65_0.24_305/0.25)]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-background/80 p-2 text-gold transition-colors hover:text-foreground"
              aria-label="Cerrar vista previa"
            >
              <X className="h-5 w-5" />
            </button>
            {imageOrGradient(selected, "h-auto w-full")}
            <div className="border-t border-gold/20 p-5 sm:p-6">
              <h2 className="font-display text-xl text-foreground sm:text-2xl">{selected.title}</h2>
              <div className="mt-2 flex items-center justify-between gap-4">
                <span className="text-sm tracking-widest text-gold">{selected.artist}</span>
                <span className="inline-flex items-center gap-1 text-sm text-pink">
                  <Heart className="h-4 w-4 fill-current" /> {selected.likes}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
