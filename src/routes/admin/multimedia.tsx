import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Image, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Artwork = Database["public"]["Tables"]["artworks"]["Row"];
type ArtworkDraft = {
  title: string;
  artist: string;
  imageUrl: string;
  imageFile: File | null;
  tall: boolean;
  likes: string;
  orderIndex: string;
};

const emptyDraft = (): ArtworkDraft => ({
  title: "",
  artist: "",
  imageUrl: "",
  imageFile: null,
  tall: false,
  likes: "0",
  orderIndex: "0",
});

export const Route = createFileRoute("/admin/multimedia")({
  component: AdminMultimediaPage,
});

function AdminMultimediaPage() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [draft, setDraft] = useState<ArtworkDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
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
      .order("approved", { ascending: true })
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: false });
    if (queryError || !data) {
      console.error("No se pudieron cargar las obras para moderación.", queryError);
      setError(
        "No se pudieron cargar las obras. Comprueba que la migración de Multimedia esté aplicada y que tu cuenta tenga rol de staff.",
      );
    } else {
      setArtworks(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadArtworks();
    const client = supabase;
    if (!client) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const channel = client
      .channel("staff-artworks")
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

  function startEditing(artwork: Artwork) {
    setEditingId(artwork.id);
    setDraft({
      title: artwork.title,
      artist: artwork.artist,
      imageUrl: artwork.image_url ?? "",
      imageFile: null,
      tall: artwork.tall,
      likes: String(artwork.likes),
      orderIndex: String(artwork.order_index),
    });
    setError(null);
    setNotice(null);
  }

  function resetForm() {
    setEditingId(null);
    setDraft(emptyDraft());
  }

  async function submitArtwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return;
    }
    const title = draft.title.trim();
    const artist = draft.artist.trim();
    let imageUrl = draft.imageUrl.trim();
    const likes = Number(draft.likes);
    const orderIndex = Number(draft.orderIndex);
    if (!title || !artist || (!imageUrl && !draft.imageFile)) {
      setError("Completa el título, el artista y selecciona una imagen.");
      return;
    }
    if (!Number.isInteger(likes) || likes < 0 || !Number.isInteger(orderIndex) || orderIndex < 0) {
      setError("Los likes y el orden deben ser enteros no negativos.");
      return;
    }
    if (draft.imageFile) {
      const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
      if (!allowedTypes.has(draft.imageFile.type)) {
        setError("Solo se permiten imágenes JPG, PNG, WEBP o GIF.");
        return;
      }
      if (draft.imageFile.size > 10 * 1024 * 1024) {
        setError("La imagen no puede superar los 10 MB.");
        return;
      }
    } else if (!imageUrl.startsWith("/images/")) {
      try {
        const url = new URL(imageUrl);
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          setError("El enlace de la imagen debe usar HTTPS o HTTP.");
          return;
        }
      } catch {
        setError("Escribe una URL válida o una ruta local que comience con /images/.");
        return;
      }
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    if (draft.imageFile) {
      const extension = draft.imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const objectPath = `staff/${editingId ?? crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await client.storage
        .from("artworks")
        .upload(objectPath, draft.imageFile, {
          cacheControl: "3600",
          upsert: true,
          contentType: draft.imageFile.type,
        });
      if (uploadError) {
        console.error("No se pudo subir la obra.", uploadError);
        setError("No se pudo subir la imagen. Inténtalo de nuevo.");
        setSaving(false);
        return;
      }
      imageUrl = client.storage.from("artworks").getPublicUrl(objectPath).data.publicUrl;
    }
    const result = editingId
      ? await client
          .from("artworks")
          .update({
            title,
            artist,
            image_url: imageUrl,
            tall: draft.tall,
            likes,
            order_index: orderIndex,
          })
          .eq("id", editingId)
      : await client.from("artworks").insert({
          title,
          artist,
          image_url: imageUrl,
          tall: draft.tall,
          likes,
          order_index: orderIndex,
          approved: true,
        });

    if (result.error) {
      console.error("No se pudo guardar la obra.", result.error);
      setError("No se pudo guardar la obra. Verifica los datos e inténtalo de nuevo.");
    } else {
      const message = editingId ? "Obra actualizada." : "Obra publicada.";
      resetForm();
      setNotice(message);
      await loadArtworks();
    }
    setSaving(false);
  }

  async function approveArtwork(artwork: Artwork) {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return;
    }
    setBusyId(artwork.id);
    setError(null);
    setNotice(null);
    const approvedCount = artworks.filter((item) => item.approved).length;
    const { error: updateError } = await client
      .from("artworks")
      .update({ approved: true, order_index: approvedCount })
      .eq("id", artwork.id)
      .eq("approved", false);
    if (updateError) {
      console.error("No se pudo aprobar la obra.", updateError);
      setError("No se pudo aprobar la obra. Inténtalo de nuevo.");
    } else {
      setNotice(`"${artwork.title}" fue aprobada y ya aparece en la galería.`);
      await loadArtworks();
    }
    setBusyId(null);
  }

  async function deleteArtwork(artwork: Artwork) {
    const client = supabase;
    if (!client) {
      setError(supabaseConfigurationError);
      return;
    }
    const action = artwork.approved ? "eliminar la obra publicada" : "rechazar y eliminar el envío";
    if (!window.confirm(`¿${action} "${artwork.title}"? Esta acción no se puede deshacer.`)) return;

    setBusyId(artwork.id);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await client.from("artworks").delete().eq("id", artwork.id);
    if (deleteError) {
      console.error("No se pudo eliminar la obra.", deleteError);
      setError("No se pudo eliminar la obra. Inténtalo de nuevo.");
    } else {
      if (artwork.image_url?.includes("/storage/v1/object/public/artworks/")) {
        const objectPath = decodeURIComponent(
          artwork.image_url.split("/storage/v1/object/public/artworks/")[1],
        );
        await client.storage.from("artworks").remove([objectPath]);
      }
      if (editingId === artwork.id) resetForm();
      setNotice(artwork.approved ? "Obra eliminada." : "Envío rechazado y eliminado.");
      await loadArtworks();
    }
    setBusyId(null);
  }

  const pendingArtworks = artworks.filter((artwork) => !artwork.approved);
  const approvedArtworks = artworks.filter((artwork) => artwork.approved);
  const inputClass =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none focus:border-gold/60";
  const actionClass =
    "inline-flex items-center gap-2 rounded-lg border border-gold/20 px-3 py-2 text-xs font-semibold text-gold transition hover:bg-gold/10 disabled:opacity-50";

  return (
    <div>
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Image size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">MULTIMEDIA</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Revisa los envíos de la comunidad y administra las obras publicadas.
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
        onSubmit={submitArtwork}
        className="card-nebula mb-8 rounded-2xl border border-gold/20 p-5 sm:p-6"
      >
        <h2 className="mb-4 font-display text-lg text-gold">
          {editingId ? "EDITAR OBRA" : "PUBLICAR OBRA"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-foreground/80">Título</span>
            <input
              className={inputClass}
              maxLength={120}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              required
            />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-foreground/80">Artista</span>
            <input
              className={inputClass}
              maxLength={80}
              value={draft.artist}
              onChange={(event) => setDraft({ ...draft, artist: event.target.value })}
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-semibold text-foreground/80">Imagen</span>
            <input
              className={inputClass}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) =>
                setDraft({ ...draft, imageFile: event.target.files?.[0] ?? null })
              }
            />
            {draft.imageFile ? (
              <span className="mt-1.5 block truncate text-xs text-muted-foreground">
                {draft.imageFile.name}
              </span>
            ) : editingId ? (
              <span className="mt-1.5 block truncate text-xs text-muted-foreground">
                Actual: {draft.imageUrl}
              </span>
            ) : (
              <span className="mt-1.5 block text-xs text-muted-foreground">
                También puedes conservar una ruta local existente al editar.
              </span>
            )}
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-foreground/80">
              Likes iniciales
            </span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="1"
              value={draft.likes}
              onChange={(event) => setDraft({ ...draft, likes: event.target.value })}
              required
            />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-foreground/80">Orden</span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="1"
              value={draft.orderIndex}
              onChange={(event) => setDraft({ ...draft, orderIndex: event.target.value })}
              required
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 sm:col-span-2">
            <input
              type="checkbox"
              checked={draft.tall}
              onChange={(event) => setDraft({ ...draft, tall: event.target.checked })}
              className="accent-[var(--gold-bright)]"
            />
            Mostrar como obra vertical
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:opacity-50"
            type="submit"
            disabled={saving}
          >
            {editingId ? <Save size={14} /> : <Plus size={14} />}
            {saving ? "GUARDANDO..." : editingId ? "GUARDAR CAMBIOS" : "PUBLICAR OBRA"}
          </button>
          {editingId && (
            <button className={actionClass} type="button" onClick={resetForm}>
              <X size={14} />
              Cancelar
            </button>
          )}
        </div>
      </form>

      {loading && <p className="mb-5 text-sm text-muted-foreground">Cargando obras...</p>}

      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg text-gold">PENDIENTES DE REVISIÓN</h2>
          <span className="text-xs text-muted-foreground">{pendingArtworks.length}</span>
        </div>
        {pendingArtworks.length === 0 && !loading && (
          <p className="card-nebula rounded-2xl p-5 text-sm text-muted-foreground">
            No hay envíos pendientes.
          </p>
        )}
        <div className="space-y-3">
          {pendingArtworks.map((artwork) => (
            <article
              key={artwork.id}
              className="card-nebula flex flex-col gap-4 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:p-5"
            >
              {artwork.image_url && (
                <img
                  src={artwork.image_url}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 rounded-xl border border-gold/10 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-foreground">{artwork.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {artwork.artist} · enviado {new Date(artwork.created_at).toLocaleDateString()}
                </p>
                {artwork.image_url && (
                  <a
                    className="mt-2 inline-block text-xs text-gold underline"
                    href={artwork.image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir imagen original
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className={actionClass}
                  type="button"
                  onClick={() => startEditing(artwork)}
                  aria-label="Editar envío"
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 px-3 py-2 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-400/10 disabled:opacity-50"
                  type="button"
                  onClick={() => void approveArtwork(artwork)}
                  disabled={busyId === artwork.id}
                >
                  <Check size={14} />
                  Aprobar
                </button>
                <button
                  className={`${actionClass} border-pink/20 text-pink hover:bg-pink/10`}
                  type="button"
                  onClick={() => void deleteArtwork(artwork)}
                  disabled={busyId === artwork.id}
                  aria-label="Rechazar y eliminar"
                >
                  <Trash2 size={14} />
                  Rechazar
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg text-foreground">PUBLICADAS</h2>
          <span className="text-xs text-muted-foreground">{approvedArtworks.length}</span>
        </div>
        {!loading && approvedArtworks.length === 0 && (
          <p className="card-nebula rounded-2xl p-5 text-sm text-muted-foreground">
            No hay obras publicadas.
          </p>
        )}
        <div className="space-y-3">
          {approvedArtworks.map((artwork) => (
            <article
              key={artwork.id}
              className="card-nebula flex flex-col gap-4 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:p-5"
            >
              {artwork.image_url && (
                <img
                  src={artwork.image_url}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 rounded-xl border border-gold/10 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-foreground">{artwork.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {artwork.artist} · ♥ {artwork.likes}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className={actionClass}
                  type="button"
                  onClick={() => startEditing(artwork)}
                  aria-label="Editar obra"
                >
                  <Pencil size={14} />
                </button>
                <button
                  className={`${actionClass} border-pink/20 text-pink hover:bg-pink/10`}
                  type="button"
                  onClick={() => void deleteArtwork(artwork)}
                  disabled={busyId === artwork.id}
                  aria-label="Eliminar obra"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
