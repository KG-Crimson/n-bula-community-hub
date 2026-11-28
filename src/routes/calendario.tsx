import { createFileRoute } from "@tanstack/react-router";
import { TournamentCalendar } from "../components/nebula/TournamentCalendar";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Combates — Nébula" },
      {
        name: "description",
        content: "Reglas, enfrentamientos y recompensas de combate del torneo Nébula.",
      },
    ],
  }),
  component: CalendarioPage,
});

function CalendarioPage() {
  return <TournamentCalendar />;
}
