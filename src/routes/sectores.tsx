import { createFileRoute } from "@tanstack/react-router";
import { TournamentSectors } from "@/components/nebula/TournamentSectors";

export const Route = createFileRoute("/sectores")({
  head: () => ({
    meta: [
      { title: "Sectores — Nébula" },
      {
        name: "description",
        content: "Sectores y participantes de los torneos de la comunidad Nébula.",
      },
      { property: "og:title", content: "Sectores — Nébula" },
      {
        property: "og:description",
        content: "Conoce los sectores de los torneos de Nébula.",
      },
    ],
  }),
  component: () => (
    <div className="pt-10">
      <TournamentSectors />
    </div>
  ),
});
