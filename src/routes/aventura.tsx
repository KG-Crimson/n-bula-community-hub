import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Ban,
  BookOpenText,
  ChevronDown,
  Gavel,
  MapPin,
  Repeat,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";

type Milestone = {
  name: string;
  level: number;
};

type AdventureStage = {
  number: number;
  milestones: Milestone[];
  routes: string[];
};

const STAGES: AdventureStage[] = [
  {
    number: 1,
    milestones: [
      { name: "Kaudan", level: 23 },
      { name: "Combate", level: 24 },
    ],
    routes: [
      "Ruta 1",
      "Afueras de Hauoli",
      "Escuela de Entrenadores",
      "Ciudad Hauoli",
      "Ruta 2",
      "Cementerio de Hauoli",
      "Cueva Sotobosque",
      "Ruta 3",
      "Jardines de Melemele",
      "Gruta Unemar",
      "Colina Dequilate",
      "Caldera Remota",
    ],
  },
  {
    number: 2,
    milestones: [
      { name: "Colina Saltagua", level: 30 },
      { name: "Área Volcánica Wela", level: 33 },
      { name: "Jungla Umbría", level: 36 },
      { name: "Mayla", level: 41 },
      { name: "Combate", level: 42 },
    ],
    routes: [
      "Ruta 4 (captura extra Showdown)",
      "Pueblo Ohana",
      "Rancho Ohana",
      "Ruta 5",
      "Colina Saltagua",
      "Colina Saltagua (Sala dominante)",
      "Mar de Melemele (surf o caña)",
      "Ciudad Hauoli Paseo Marítimo",
      "Bahía Kalae",
      "Ruta 6",
      "Ruta 7",
      "Área Volcánica Wela",
      "Ruta 8",
      "Wimpod",
      "Jungla Umbría",
      "Túnel Diglett",
      "Ruta 9",
      "Colina Recuerdo",
      "Afueras de Akala",
      "Playa de Hanohano",
    ],
  },
  {
    number: 3,
    milestones: [
      { name: "Observatorio de Hokulani", level: 44 },
      { name: "Súper Ultraganga", level: 50 },
      { name: "Denio", level: 59 },
      { name: "Combate", level: 60 },
    ],
    routes: [
      "Parque Malíe (captura extra Showdown)",
      "Ruta 10",
      "Cabo de las Afueras",
      "Pico Hokulani",
      "Ruta 11",
      "Ruta 12",
      "Monte Rubor",
      "Ruta 13",
      "Aldea Tapu",
      "Ruta 14",
      "Ruta 15",
      "Supermercado Ultraganga",
      "Desierto de Haina",
      "Ruta 16",
      "Jardines de Ula Ula",
      "Ruta 17",
    ],
  },
  {
    number: 4,
    milestones: [
      { name: "Hela", level: 72 },
      { name: "Cañón de Poni", level: 75 },
      { name: "Liga Pokémon", level: 100 },
      { name: "Combate", level: 100 },
    ],
    routes: [
      "Aldea Marina (captura extra Showdown)",
      "Prado de Poni",
      "Wimpod",
      "Antiguo Paso Poni",
      "Arrecife de Poni",
      "Isla Exeggutor",
      "Exeggutor",
      "Cañón de Poni",
      "Legendario",
      "Monte Lanakila — Ladera de la montaña",
      "Monte Lanakila — Cueva",
    ],
  },
];

const PLAYOFFS = ["Ultraentes", "Tapus", "Árbol de Combate", "Bosque Poni", "Llanura Poni"];

type AdventureRuleGroup = {
  title: string;
  icon: React.ReactNode;
  rules: string[];
};

const RULE_GROUPS: AdventureRuleGroup[] = [
  {
    title: "VIDAS Y CAPTURAS",
    icon: <Shield className="h-5 w-5 text-gold" />,
    rules: [
      "Cada jugador contará con 20 vidas, más la vida 0. Perder la vida 0 significa la eliminación definitiva del torneo.",
      "Solo se permite atrapar el primer Pokémon que aparezca por ruta. Una ruta nueva cuenta únicamente si cambia el nombre que aparece en pantalla.",
      "Es obligatorio ponerle un mote a cada Pokémon atrapado.",
      "Si un Pokémon se debilita en combate, se considera muerto y debe guardarse permanentemente en una caja del PC llamada “MUERTOS”. No se podrá volver a usar.",
      "El Shiny Hunt está estrictamente prohibido. Si aparece un Pokémon variocolor de forma natural, se permite capturarlo como extra, con un máximo de uno por tramo.",
    ],
  },
  {
    title: "OBJETOS Y COMBATES",
    icon: <Swords className="h-5 w-5 text-gold" />,
    rules: [
      "No se pueden comprar pociones ni objetos curativos. En combates contra Kahunas, Gladio, Guzmán, el Alto Mando y el campeón, solo se pueden usar objetos curativos encontrados durante la aventura y después de que el rival use uno.",
      "En cada tienda se permite solo una unidad de cada objeto, incluidas las bayas Zidra y Ziuela.",
      "Se permite un máximo de una Master Ball.",
      "Está prohibido comprar o usar objetos para atraer o atrapar Pokémon, como mieles, flautas y similares.",
      "Está prohibida la compra de Escamas Corazón.",
    ],
  },
  {
    title: "ACCIONES PROHIBIDAS",
    icon: <Ban className="h-5 w-5 text-gold" />,
    rules: [
      "La crianza de Pokémon está totalmente prohibida.",
      "Está prohibido farmear objetos rompiendo rocas del mapa.",
      "Está prohibido usar el movimiento Ladrón o el robo de objetos (Prestidigitador) para farmear objetos de Pokémon salvajes. Se permite usarlos en combates contra entrenadores.",
      "Está prohibido capturar Pokémon salvajes en hordas; no se pueden capturar Pokémon aliados.",
      "Está prohibido usar la habilidad Recogida para farmear objetos.",
    ],
  },
  {
    title: "HABILIDADES Y MOVIMIENTOS PROHIBIDOS",
    icon: <ShieldAlert className="h-5 w-5 text-gold" />,
    rules: [
      "Superguarda y Veleta están prohibidas. No se pueden usar Pokémon que posean estas habilidades.",
      "Esquema (Sketch) está prohibido mediante MT o Recuerda Movimientos. Sí se permite cuando el Pokémon lo aprende y se puede usar una sola vez.",
      "Están prohibidos los movimientos de K.O. directo: Frío Polar, Guillotina, Fisura y Perforador.",
      "Ráfaga está prohibido en los combates de Showdown porque aumenta una estadística en +3 niveles.",
      "Impostor está prohibido en Pokémon con 100 PS base o más.",
    ],
  },
  {
    title: "POKÉMON ESPECIALES",
    icon: <Sparkles className="h-5 w-5 text-gold" />,
    rules: [
      "Cada equipo puede ocupar un máximo de 2 espacios especiales.",
      "Cuestan 1 espacio: pseudolegendarios (Dragonite, Tyranitar, Salamence, Garchomp, Metagross, Hydreigon, Goodra y Kommo-o); megaevoluciones de Pokémon normales; Pokémon con Potencia o Energía Pura y Ataque base de 90 o más; Pokémon con Pelaje Recio y Defensa Especial base de 80 o más y/o PS base de 95 o más; Pokémon con Primer Auxilio y PS base de 100 o más; Dusclops y Porygon2 con Mineral Evolutivo.",
      "Cuestan 2 espacios: megaevoluciones de Pokémon pseudolegendarios.",
      "Están prohibidos los Pokémon legendarios, singulares y Slaking. Si el primer encuentro de una ruta es un Pokémon prohibido, ignóralo y busca el siguiente Pokémon válido; ese será la única captura permitida en la zona.",
    ],
  },
  {
    title: "REGLAS DE MEGAEVOLUCIÓN",
    icon: <Sparkles className="h-5 w-5 text-gold" />,
    rules: [
      "Las megaevoluciones se habilitan a partir de la tercera isla.",
      "Si obtienes una Perma-Mega, debes destransformarla y jugar con el Pokémon en su forma normal. Puedes pedir la Megapiedra.",
      "No se permite usar la Perma-Mega durante la aventura.",
    ],
  },
  {
    title: "PENALIZACIONES",
    icon: <Gavel className="h-5 w-5 text-gold" />,
    rules: [
      "Quien incumpla las reglas establecidas recibirá una penalización según la gravedad de la infracción.",
      "Infracción leve: se dará un aviso y se exigirá que no vuelva a ocurrir. La reincidencia pasa a moderada.",
      "Leve: no enviar capturas de pantalla.",
      "Leve: no enviar el Poképaste antes del combate.",
      "Leve: no avisar a tiempo que no se podrá asistir al combate.",
      "Infracción moderada: la penalización puede ir desde una reducción de puntos hasta perder el combate por default. La reincidencia pasa a grave.",
      "Moderada: asignar EVs a los Pokémon para combatir.",
      "Moderada: llevar más de 2 Pokémon especiales en el equipo de aventura o de combate.",
      "Moderada: ver el equipo del rival antes de combatir.",
      "Infracción grave: expulsión del torneo o shadow ban en el servidor.",
      "Grave: cambiar habilidades o naturalezas de los Pokémon con PKHAX u otra aplicación.",
      "Grave: escoger capturas a conveniencia en lugar de capturar el primer Pokémon de la ruta.",
      "Grave: fingir que un Pokémon no murió porque era bueno.",
      "Ban: reincidir en una infracción grave o cometer una falta irremediable implica la expulsión definitiva del servidor.",
    ],
  },
  {
    title: "CONDICIÓN DE DERROTA",
    icon: <Trophy className="h-5 w-5 text-gold" />,
    rules: [
      "Pierdes si te quedas sin Pokémon en el equipo y en la caja, o si te quedas sin vidas.",
    ],
  },
];

export const Route = createFileRoute("/aventura")({
  head: () => ({
    meta: [
      { title: "Aventura — Nébula" },
      {
        name: "description",
        content: "Roadmap del torneo Nébula V8: tramos, niveles, rutas y playoffs.",
      },
      { property: "og:title", content: "Aventura — Nébula" },
      {
        property: "og:description",
        content: "Roadmap del torneo V8 Pokémon Sol y Luna.",
      },
    ],
  }),
  component: AventuraPage,
});

function AventuraPage() {
  const [openRuleGroup, setOpenRuleGroup] = useState<string | null>(RULE_GROUPS[0].title);

  return (
    <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 text-center">
          <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold">
            <Sparkles className="h-3.5 w-3.5" />
            TORNEO LUNA V8
          </div>
          <h1 className="font-display text-4xl text-purple-gradient sm:text-5xl md:text-6xl">
            RECORRRIDO INSULAR
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground">
            Sigue los cuatro tramos del recorrido, revisa los levelcaps y descubre las zonas
            disponibles para capturar.
          </p>
        </header>

        <div className="space-y-6">
          {STAGES.map((stage) => (
            <article
              key={stage.number}
              className="card-nebula relative overflow-hidden rounded-2xl p-4 sm:p-6"
            >
              <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/30" />
              <div className="relative">
                <header className="mb-5 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold/10 font-display text-lg text-gold">
                    {stage.number}
                  </span>
                  <div>
                    <h2 className="font-display text-2xl text-gold">TRAMO {stage.number}</h2>
                  </div>
                </header>

                <div className="grid gap-5 lg:grid-cols-[minmax(220px,0.7fr)_minmax(0,1.3fr)]">
                  <section className="rounded-xl border border-gold/20 bg-background/40 p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.25em] text-gold/80">
                      <Swords className="h-3.5 w-3.5" />
                      LEVELCAPS
                    </h3>
                    <ul className="space-y-2">
                      {stage.milestones.map((milestone) => (
                        <li
                          key={`${milestone.name}-${milestone.level}`}
                          className="flex items-center justify-between gap-3 rounded-lg bg-background/50 px-3 py-2.5"
                        >
                          <span className="flex min-w-0 items-center gap-2 text-sm text-foreground/90">
                            {milestone.name === "Combate" ? (
                              <Swords className="h-3.5 w-3.5 shrink-0 text-pink" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
                            )}
                            <span className="truncate">{milestone.name}</span>
                          </span>
                          <span className="shrink-0 rounded-full border border-gold/30 px-2.5 py-1 text-[10px] font-bold tracking-wider text-gold">
                            Nv. {milestone.level}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="rounded-xl border border-gold/20 bg-background/40 p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.25em] text-gold/80">
                      <MapPin className="h-3.5 w-3.5" />
                      RUTAS DISPONIBLES PARA CAPTURAR
                    </h3>
                    <ol className="grid gap-1.5 sm:grid-cols-2">
                      {stage.routes.map((route, index) => (
                        <li
                          key={`${stage.number}-${route}`}
                          className="flex items-start gap-2 rounded-lg bg-background/50 px-2.5 py-2 text-xs text-foreground/85"
                        >
                          <span className="w-5 shrink-0 pt-0.5 text-right font-mono text-[10px] text-gold/65">
                            {index + 1}.
                          </span>
                          <span>{route}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              </div>
            </article>
          ))}
        </div>

        <section className="card-nebula relative mt-8 overflow-hidden rounded-2xl p-4 sm:p-6">
          <div className="pointer-events-none absolute inset-0 rounded-2xl border border-pink/30" />
          <div className="relative">
            <h2 className="mb-4 flex items-center gap-2 font-display text-2xl text-pink">
              <Trophy className="h-5 w-5" />
              PLAYOFFS
            </h2>
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PLAYOFFS.map((playoff, index) => (
                <li
                  key={playoff}
                  className="flex items-center gap-3 rounded-xl border border-pink/20 bg-background/40 px-3 py-3 text-sm text-foreground/90"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pink/10 font-mono text-xs text-pink">
                    {index + 1}
                  </span>
                  {playoff}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="mt-5 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
          <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <p className="text-sm text-foreground/85">
            En el Centro Pokémon, los intercambios random están habilitados.
            <span className="ml-1 text-muted-foreground">Un NPC puede cambiar.</span>
          </p>
        </aside>

        <section className="card-nebula relative mt-8 overflow-hidden rounded-2xl p-4 sm:p-6">
          <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/30" />
          <div className="relative">
            <header className="mb-6 flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold">
                <BookOpenText className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">
                  AVENTURA · RANDOM NUZLOCKE
                </div>
                <h2 className="font-display text-xl text-gold sm:text-2xl">
                  REGLAMENTO DEL TORNEO
                </h2>
              </div>
            </header>

            <div className="space-y-3">
              {RULE_GROUPS.map((group) => (
                <section
                  key={group.title}
                  className="overflow-hidden rounded-2xl border border-gold/10 bg-background/60"
                >
                  <button
                    type="button"
                    aria-expanded={openRuleGroup === group.title}
                    onClick={() =>
                      setOpenRuleGroup(openRuleGroup === group.title ? null : group.title)
                    }
                    className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-gold/5"
                  >
                    <span className="flex items-center gap-3">
                      {group.icon}
                      <span className="font-display text-base text-white sm:text-lg">
                        {group.title}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-gold transition-transform duration-300 ${
                        openRuleGroup === group.title ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openRuleGroup === group.title && (
                    <ul className="space-y-3 px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                      {group.rules.map((rule) => (
                        <li key={rule} className="flex gap-3">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <aside className="mt-4 flex items-start gap-3 rounded-xl border border-pink/30 bg-pink/5 p-4">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-pink" />
              <p className="text-sm leading-relaxed text-foreground/90">
                Está prohibido consultar las ROMs con aplicaciones externas para revisar
                habilidades, movimientos, objetos en las rutas o Pokémon salvajes.
              </p>
            </aside>
          </div>
        </section>
      </div>
    </section>
  );
}
