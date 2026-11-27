import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/aventura")({
  head: () => ({
    meta: [
      { title: "Aventura — Nébula" },
      {
        name: "description",
        content: "Próximamente: la aventura del torneo Nébula V8 Pokémon Sol y Luna.",
      },
      { property: "og:title", content: "Aventura — Nébula" },
      {
        property: "og:description",
        content: "De camino al torneo V8 Pokémon Sol y Luna.",
      },
    ],
  }),
  component: AventuraPage,
});

function AventuraPage() {
  return (
    <section className="px-4 sm:px-6 lg:px-8 pb-24 pt-10">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-10">
          <div className="text-[10px] font-bold tracking-[0.4em] text-gold mb-3">
            PRÓXIMA AVENTURA
          </div>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-purple-gradient">
            LA AVENTURA
          </h1>
        </div>
        <div className="card-nebula rounded-2xl p-8 sm:p-12 text-center">
          <Sparkles className="h-10 w-10 text-gold mx-auto mb-4" />
          <h2 className="font-display text-2xl sm:text-3xl text-white">
            De camino al torneo V8 Pokémon Sol y Luna
          </h2>
          <p className="mt-4 text-sm font-bold tracking-[0.3em] text-gold">
            PRÓXIMAMENTE
          </p>
        </div>
      </div>
    </section>
  );
}
