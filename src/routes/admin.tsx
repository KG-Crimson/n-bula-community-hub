import { useEffect } from "react";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  Grid3x3,
  Image,
  LayoutDashboard,
  Map,
  Megaphone,
  Star,
  Sword,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Panel Staff — Nébula" }],
  }),
  component: AdminLayout,
});

type AdminNavItem = {
  label: string;
  icon: LucideIcon;
  to?:
    | "/admin"
    | "/admin/anuncios"
    | "/admin/torneos"
    | "/admin/salon"
    | "/admin/sectores"
    | "/admin/aventura"
    | "/admin/combates"
    | "/admin/multimedia";
  exact?: boolean;
};

const ADMIN_NAV: AdminNavItem[] = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Anuncios", to: "/admin/anuncios", icon: Megaphone },
  { label: "Torneos", to: "/admin/torneos", icon: Trophy },
  { label: "Sectores", to: "/admin/sectores", icon: Grid3x3 },
  { label: "Hall of Fame", to: "/admin/salon", icon: Star },
  { label: "Aventura", to: "/admin/aventura", icon: Map },
  { label: "Combates", to: "/admin/combates", icon: Sword },
  { label: "Multimedia", to: "/admin/multimedia", icon: Image },
  { label: "Staff", icon: Users },
];

function AdminLayout() {
  const { isStaff, loading, profile, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && (!user || !isStaff)) {
      void navigate({ to: "/login", replace: true });
    }
  }, [isStaff, loading, navigate, user]);

  if (loading || !user || !isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gold animate-pulse font-display tracking-widest">
          VERIFICANDO ACCESO...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 shrink-0 border-r border-gold/20 bg-background/40 backdrop-blur-xl sticky top-16 h-[calc(100vh-4rem)] flex flex-col pt-6 pb-4 px-3 overflow-y-auto">
        <div className="mb-6 px-3">
          <div className="text-[10px] font-bold tracking-[0.3em] text-gold mb-1">PANEL STAFF</div>
          <div className="text-xs text-muted-foreground truncate">@{profile?.username}</div>
        </div>

        <nav className="flex flex-col gap-1 flex-1" aria-label="Navegación del panel">
          {ADMIN_NAV.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                activeOptions={{ exact: item.exact ?? false }}
                activeProps={{
                  className:
                    "text-gold bg-gold/10 border border-gold/30 shadow-[0_0_12px_-4px_var(--gold-bright)]",
                }}
                inactiveProps={{
                  className:
                    "text-foreground/60 hover:text-gold hover:bg-gold/5 border border-transparent",
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-[0.1em] transition-all duration-200"
              >
                <item.icon size={15} />
                {item.label}
              </Link>
            ) : (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-[0.1em] text-foreground/35"
                title="Disponible en una próxima fase"
              >
                <span className="flex items-center gap-3">
                  <item.icon size={15} />
                  {item.label}
                </span>
                <span className="text-[8px] tracking-normal">PRONTO</span>
              </div>
            ),
          )}
        </nav>

        <div className="mt-auto pt-4 border-t border-gold/10 px-3">
          <Link
            to="/"
            className="text-xs text-muted-foreground hover:text-gold transition tracking-widest"
          >
            ← Ver sitio
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 p-6 lg:p-8">
        <Outlet />
      </div>
    </div>
  );
}
