import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Megaphone, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { isSupabaseConfigured, supabase, supabaseConfigurationError } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

type Announcement = Database["public"]["Tables"]["anuncios"]["Row"];
type AnnouncementDraft = {
  tag: string;
  title: string;
  body: string;
  date: string;
  link: string;
  pinned: boolean;
};

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function createEmptyDraft(): AnnouncementDraft {
  return {
    tag: "IMPORTANTE",
    title: "",
    body: "",
    date: today(),
    link: "",
    pinned: false,
  };
}

function iconNameForTag(tag: string) {
  switch (tag.trim().toUpperCase()) {
    case "IMPORTANTE":
      return "Pin";
    case "TIKTOK":
      return "Users";
    default:
      return "Megaphone";
  }
}

export const Route = createFileRoute("/admin/anuncios")({
  component: AdminAnunciosPage,
});

function AdminAnunciosPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [draft, setDraft] = useState<AnnouncementDraft>(createEmptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async () => {
    if (!supabase) {
      setError(supabaseConfigurationError);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from("anuncios")
      .select("*")
      .order("pinned", { ascending: false })
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (queryError) {
      console.error("No se pudieron cargar los anuncios para el panel.", queryError);
      setError(
        "No se pudieron cargar los anuncios. Comprueba que la migración esté aplicada y que tu cuenta tenga rol de staff.",
      );
    } else {
      setAnnouncements(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  function startEditing(announcement: Announcement) {
    setEditingId(announcement.id);
    setDraft({
      tag: announcement.tag,
      title: announcement.title,
      body: announcement.body,
      date: announcement.date,
      link: announcement.link ?? "",
      pinned: announcement.pinned,
    });
    setError(null);
    setNotice(null);
  }

  function resetForm() {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }

    const tag = draft.tag.trim();
    const title = draft.title.trim();
    const body = draft.body.trim();
    const link = draft.link.trim();

    if (!tag || !title || !body || !draft.date) {
      setError("Completa la etiqueta, el título, el contenido y la fecha.");
      return;
    }

    if (link) {
      try {
        const url = new URL(link);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw new Error("Protocolo de enlace no permitido.");
        }
      } catch {
        setError("El enlace debe ser una URL válida que comience con http:// o https://.");
        return;
      }
    }

    const payload = {
      tag,
      title,
      body,
      date: draft.date,
      link: link || null,
      pinned: draft.pinned,
      icon_name: iconNameForTag(tag),
    };

    setSaving(true);
    setError(null);
    setNotice(null);

    const result = editingId
      ? await supabase.from("anuncios").update(payload).eq("id", editingId)
      : await supabase.from("anuncios").insert(payload);

    if (result.error) {
      console.error("No se pudo guardar el anuncio.", result.error);
      setError("No se pudo guardar el anuncio. Verifica los datos y vuelve a intentarlo.");
    } else {
      const successMessage = editingId ? "Anuncio actualizado." : "Anuncio creado.";
      resetForm();
      setNotice(successMessage);
      await loadAnnouncements();
    }

    setSaving(false);
  }

  async function togglePinned(announcement: Announcement) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }

    setBusyId(announcement.id);
    setError(null);
    setNotice(null);
    const { error: updateError } = await supabase
      .from("anuncios")
      .update({ pinned: !announcement.pinned })
      .eq("id", announcement.id);

    if (updateError) {
      console.error("No se pudo cambiar el estado fijado del anuncio.", updateError);
      setError("No se pudo actualizar el anuncio. Comprueba tu conexión e inténtalo de nuevo.");
    } else {
      setNotice(announcement.pinned ? "Anuncio desfijado." : "Anuncio fijado.");
      await loadAnnouncements();
    }
    setBusyId(null);
  }

  async function deleteAnnouncement(announcement: Announcement) {
    if (!supabase) {
      setError(supabaseConfigurationError);
      return;
    }
    if (
      !window.confirm(
        `¿Eliminar el anuncio "${announcement.title}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    setBusyId(announcement.id);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await supabase
      .from("anuncios")
      .delete()
      .eq("id", announcement.id);

    if (deleteError) {
      console.error("No se pudo eliminar el anuncio.", deleteError);
      setError("No se pudo eliminar el anuncio. Comprueba tu conexión e inténtalo de nuevo.");
    } else {
      if (editingId === announcement.id) resetForm();
      setNotice("Anuncio eliminado.");
      await loadAnnouncements();
    }
    setBusyId(null);
  }

  const inputClassName =
    "w-full rounded-xl border border-gold/20 bg-background/50 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-gold/60";
  const labelClassName = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground/80";

  return (
    <div>
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <Megaphone size={20} className="text-gold" />
          <h1 className="font-display text-2xl text-gold-gradient sm:text-3xl">ANUNCIOS</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Crea y administra los comunicados visibles para toda la comunidad.
        </p>
      </div>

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
        onSubmit={handleSubmit}
        className="card-nebula mb-8 rounded-2xl border border-gold/20 p-5 sm:p-6"
      >
        <h2 className="mb-5 font-display text-lg text-gold">
          {editingId ? "EDITAR ANUNCIO" : "NUEVO ANUNCIO"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className={labelClassName}>Etiqueta</span>
            <input
              className={inputClassName}
              value={draft.tag}
              onChange={(event) => setDraft({ ...draft, tag: event.target.value })}
              maxLength={40}
              required
            />
          </label>
          <label>
            <span className={labelClassName}>Fecha</span>
            <input
              className={inputClassName}
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className={labelClassName}>Título</span>
            <input
              className={inputClassName}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              maxLength={160}
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className={labelClassName}>Contenido</span>
            <textarea
              className={`${inputClassName} min-h-32 resize-y`}
              value={draft.body}
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              rows={5}
              required
            />
          </label>
          <label className="sm:col-span-2">
            <span className={labelClassName}>Enlace externo (opcional)</span>
            <input
              className={inputClassName}
              type="url"
              inputMode="url"
              placeholder="https://..."
              value={draft.link}
              onChange={(event) => setDraft({ ...draft, link: event.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 sm:col-span-2">
            <input
              type="checkbox"
              checked={draft.pinned}
              onChange={(event) => setDraft({ ...draft, pinned: event.target.checked })}
              className="accent-[var(--gold-bright)]"
            />
            Fijar este anuncio en la parte superior
          </label>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving || !isSupabaseConfigured}
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-widest disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editingId ? <Pencil size={14} /> : <Plus size={14} />}
            {saving ? "GUARDANDO..." : editingId ? "GUARDAR CAMBIOS" : "CREAR ANUNCIO"}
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
        <h2 className="font-display text-lg text-foreground">PUBLICADOS</h2>
        <span className="text-xs text-muted-foreground">
          {announcements.length} {announcements.length === 1 ? "anuncio" : "anuncios"}
        </span>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Cargando anuncios...</p>}
      {!loading && announcements.length === 0 && !error && (
        <p className="card-nebula rounded-2xl p-5 text-sm text-muted-foreground">
          Aún no hay anuncios. Usa el formulario para crear el primero.
        </p>
      )}
      <div className="space-y-3">
        {announcements.map((announcement) => (
          <article
            key={announcement.id}
            className="card-nebula flex flex-col gap-4 rounded-2xl border border-gold/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold tracking-[0.2em] text-gold">
                  {announcement.tag}
                </span>
                {announcement.pinned && (
                  <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[9px] font-bold text-gold">
                    FIJADO
                  </span>
                )}
                <time className="text-[10px] text-muted-foreground" dateTime={announcement.date}>
                  {announcement.date}
                </time>
              </div>
              <h3 className="truncate font-semibold text-foreground">{announcement.title}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{announcement.body}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void togglePinned(announcement)}
                disabled={busyId === announcement.id}
                aria-label={announcement.pinned ? "Desfijar anuncio" : "Fijar anuncio"}
                title={announcement.pinned ? "Desfijar anuncio" : "Fijar anuncio"}
                className={`grid h-9 w-9 place-items-center rounded-lg border transition disabled:opacity-50 ${
                  announcement.pinned
                    ? "border-gold/40 text-gold hover:bg-gold/10"
                    : "border-gold/10 text-muted-foreground hover:border-gold/40 hover:text-gold"
                }`}
              >
                <Pin size={15} />
              </button>
              <button
                type="button"
                onClick={() => startEditing(announcement)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-gold/10 text-muted-foreground transition hover:border-gold/40 hover:text-gold"
                aria-label="Editar anuncio"
                title="Editar anuncio"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                onClick={() => void deleteAnnouncement(announcement)}
                disabled={busyId === announcement.id}
                className="grid h-9 w-9 place-items-center rounded-lg border border-pink/10 text-muted-foreground transition hover:border-pink/40 hover:text-pink disabled:opacity-50"
                aria-label="Eliminar anuncio"
                title="Eliminar anuncio"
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
