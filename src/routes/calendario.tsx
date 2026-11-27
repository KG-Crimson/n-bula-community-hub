import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";

export const Route = createFileRoute("/calendario")({
  component: CalendarioPage,
});

function CalendarioPage() {
  return (
    <section className="px-4 sm:px-6 lg:px-8 pb-24 pt-10">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-10">
          <div className="text-[10px] font-bold tracking-[0.4em] text-gold mb-3">CALENDARIO</div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-purple-gradient">
            PRÓXIMAMENTE
          </h1>
        </div>
        <div className="card-nebula rounded-2xl p-8 sm:p-12 text-center">
          <CalendarDays className="h-10 w-10 text-gold mx-auto mb-4" />
          <p className="text-muted-foreground">
            El calendario de enfrentamientos estará disponible próximamente.
          </p>
        </div>
      </div>
    </section>
  );
}
