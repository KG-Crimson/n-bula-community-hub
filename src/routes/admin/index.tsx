import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { profile } = useAuth();

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <LayoutDashboard size={20} className="text-gold" />
          <h1 className="font-display text-2xl sm:text-3xl text-gold-gradient">DASHBOARD</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Bienvenido al panel de staff,{" "}
          <span className="text-gold font-semibold">@{profile?.username}</span>. Desde aquí
          gestionas todo el contenido de Nébula.
        </p>
      </div>

      <div className="card-nebula rounded-2xl border border-gold/20 p-5 sm:p-6">
        <div className="font-display text-sm tracking-widest text-gold mb-2">
          FASE 3 · TORNEOS Y HALL OF FAME
        </div>
        <p className="text-sm text-muted-foreground">
          La gestión de anuncios, torneos y Salón de la Fama está disponible desde la navegación del
          panel. Otras secciones se incorporarán en las siguientes fases.
        </p>
      </div>
    </div>
  );
}
