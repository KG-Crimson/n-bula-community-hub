import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

const NAV = [
  { label: "INICIO", to: "/" as const },
  { label: "TORNEOS", to: "/torneos" as const },
  { label: "SECTORES", to: "/sectores" as const },
  { label: "AVENTURA", to: "/aventura" as const },
  { label: "COMBATES", to: "/calendario" as const },
  { label: "ANUNCIOS", to: "/anuncios" as const },
  { label: "MULTIMEDIA", to: "/multimedia" as const },
  { label: "SALÓN DE LA FAMA", to: "/salon" as const },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [authActionError, setAuthActionError] = useState(false);
  const { authError, isStaff, loading, signOut, user } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    setAuthActionError(false);
    try {
      const error = await signOut();
      if (error) throw error;
      setOpen(false);
      void navigate({ to: "/" });
    } catch (error) {
      console.error("No se pudo cerrar la sesión.", error);
      setAuthActionError(true);
    }
  }

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl border-b border-gold/20 bg-background/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 font-display text-xl tracking-widest text-gold-gradient"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-pink animate-pulse-gold" />
          NÉBULA
        </Link>
        <nav className="hidden 2xl:flex items-center gap-1 lg:gap-2">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              activeProps={{
                className: "text-gold-bright bg-gold/10 shadow-[0_0_12px_-2px_var(--gold-bright)]",
              }}
              inactiveProps={{ className: "text-foreground/70 hover:text-gold hover:bg-gold/5" }}
              className="px-3 py-1.5 rounded-full text-xs font-semibold tracking-[0.18em] transition-all duration-200 whitespace-nowrap"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden 2xl:flex items-center gap-2">
          {!loading &&
            (user ? (
              <>
                {isStaff && (
                  <>
                    <span className="rounded-full border border-gold/30 px-3 py-1.5 text-[10px] font-bold tracking-widest text-gold">
                      STAFF
                    </span>
                    <Link
                      to="/admin"
                      className="rounded-full border border-gold/30 px-4 py-2 text-[10px] font-bold tracking-widest text-gold hover:bg-gold/10"
                    >
                      PANEL
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-full border border-gold/30 px-4 py-2 text-[10px] font-bold tracking-widest text-foreground hover:bg-gold/10"
                >
                  CERRAR SESIÓN
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-full border border-gold/30 px-4 py-2 text-[10px] font-bold tracking-widest text-gold hover:bg-gold/10"
              >
                INICIAR SESIÓN
              </Link>
            ))}
          <a
            href="https://discord.gg/GDPyeD7A3R"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest btn-gold hover:btn-gold-hover whitespace-nowrap"
          >
            UNIRSE AL DISCORD
          </a>
        </div>
        <button
          className="2xl:hidden text-gold p-1"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="2xl:hidden border-t border-gold/20 bg-background/95 px-4 py-4 flex flex-col gap-2">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              activeOptions={{ exact: true }}
              activeProps={{ className: "text-gold-bright bg-gold/10" }}
              inactiveProps={{ className: "text-foreground/80" }}
              className="px-3 py-2 rounded-lg text-sm font-semibold tracking-widest transition-colors"
            >
              {n.label}
            </Link>
          ))}
          {!loading &&
            (user ? (
              <>
                {isStaff && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-gold/30 px-5 py-2 text-xs font-bold tracking-widest text-gold text-center"
                  >
                    PANEL STAFF
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-full border border-gold/30 px-5 py-2 text-xs font-bold tracking-widest text-foreground"
                >
                  CERRAR SESIÓN
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="rounded-full border border-gold/30 px-5 py-2 text-xs font-bold tracking-widest text-gold text-center"
              >
                INICIAR SESIÓN
              </Link>
            ))}
          <a
            href="https://discord.gg/GDPyeD7A3R"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full px-5 py-2 text-xs font-bold tracking-widest btn-gold text-center"
          >
            UNIRSE AL DISCORD
          </a>
        </div>
      )}
      {(authActionError || (user && !loading && authError)) && (
        <p
          role="alert"
          className="border-t border-red-500/20 bg-red-500/10 px-4 py-2 text-center text-xs text-red-300"
        >
          {authActionError ? "No se pudo cerrar la sesión. Inténtalo de nuevo." : authError}
        </p>
      )}
    </header>
  );
}
