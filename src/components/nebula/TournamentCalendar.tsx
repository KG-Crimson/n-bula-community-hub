import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Swords,
  Trophy,
  Shield,
  Sparkles,
  Gauge,
  Gavel,
  Gift,
  Skull,
  Target,
  ShieldCheck,
} from "lucide-react";

type RulesSection = {
  id: string;
  icon: React.ReactNode;
  title: string;
  items: string[];
};

function RulesAccordion() {
  const [openSection, setOpenSection] = useState<string | null>("general");

  const sections: RulesSection[] = [
    {
      id: "general",
      icon: <Swords className="w-5 h-5 text-gold" />,
      title: "Reglas generales",
      items: [
        "Cada participante jugará 4 combates en total. Los cruces serán aleatorios y únicamente contra jugadores de su propio grupo.",
        "Los combates se disputarán los viernes y sábados a las 19:00 (hora de Chile).",
        "El Poképaste debe enviarse como máximo 1 hora antes del combate.",
        "Puntuación: victoria, 3 puntos; derrota, 1 punto; no presentarse, 0 puntos.",
        "El equipo de Showdown debe tener exactamente los mismos movimientos y naturalezas que el equipo de la ROM al completar el tramo. Puede ser distinto al de la aventura.",
        "Estadísticas fijas: IVs en 31 y EVs en 1.",
        "Se debe respetar estrictamente el límite de nivel establecido para la jornada.",
      ],
    },
    {
      id: "restricciones",
      icon: <Shield className="w-5 h-5 text-gold" />,
      title: "Restricciones de combate",
      items: [
        "Se permite un máximo de 2 Pokémon especiales por equipo. La lista de Pokémon restringidos se detallará más adelante.",
        "Sleep Clause: pierde automáticamente quien duerma directamente a 2 Pokémon del rival. No cuentan los Pokémon que se duerman por sí mismos (como con Descanso) ni los que se duerman debido a una habilidad.",
        "Todos los Pokémon deben tener al menos 1 ataque de daño directo.",
        "Tambor es válido siempre que el Pokémon no tenga equipada una baya Zidra ni posea el movimiento Relevo.",
        "Un combate solo puede terminar 6-0 si un jugador derrota a todos los Pokémon del rival o si este se rinde.",
        "Habilidades no permitidas por estar desbalanceadas: superguarda y veleta. Los Pokémon que tengan estas habilidades no podrán usarse.",
        "MTs: la MT esquema no se puede utilizar.",
        "1 hit KO: movimientos como frío polar, guillotina o fisura no se pueden utilizar.",
      ],
    },
    {
      id: "boosteo",
      icon: <Gauge className="w-5 h-5 text-gold" />,
      title: "Reglas de boosteo",
      items: [
        "Un Pokémon solo puede subir o bajar una misma estadística un máximo de +2 o -2 niveles mediante movimientos que cambian estadísticas directamente. Danza Espada (+2 Ataque) se puede usar 1 vez; Danza Dragón (+1 Ataque) hasta 2 veces. Llanto Falso (-2 Defensa Especial) se puede usar 1 vez sobre el mismo objetivo; Látigo (-1 Defensa), hasta 2 veces.",
        "Los cambios de estadísticas que sean efectos secundarios de ataques no cuentan para ese límite. Por ejemplo, Puño Meteoro puede subir el Ataque y Psíquico puede bajar la Defensa Especial del rival, aunque se haya alcanzado el límite.",
        "Simple duplica los cambios de estadísticas causados por movimientos directos, pero el máximo sigue siendo +2 o -2. Danza Dragón llega al límite con un uso; Danza Espada no se permite con Simple. La misma regla se aplica a las reducciones.",
        "Respondón invierte los cambios de estadísticas. Abocajarro aumenta en +1 la Defensa y la Defensa Especial por uso, y solo puede usarse 2 veces. Sofoco aumenta en +2 el Ataque Especial por uso, y solo puede usarse 1 vez.",
        "El límite de Respondón no aplica cuando el rival usa Intimidación o baja alguna estadística.",
        "Superar el límite de boost establecido mediante movimientos o efectos directos causa la derrota automática.",
      ],
    },
    {
      id: "especiales",
      icon: <Sparkles className="w-5 h-5 text-gold" />,
      title: "Pokémon especiales",
      items: [
        "Para que la competencia sea lo más justa posible, se permiten ciertos Pokémon 'especiales' que pueden ocupar desde 1 hasta 2 espacios permitidos.",
        "Pseudos: Dragonite, Tyranitar, Salamence, Metagross, Garchomp.",
        "Singulares: Celebi, Manaphy, Shaymin.",
        "Excepciones que cuentan como 2 especiales: Slaking, Darkrai, Mew, Jirachi, Shaymin (Forma Cielo), Deoxys (Forma Velocidad).",
      ],
    },
    {
      id: "penalizaciones",
      icon: <Gavel className="w-5 h-5 text-gold" />,
      title: "Penalizaciones",
      items: [
        "Infracción leve: se dará un aviso y se exigirá que no vuelva a ocurrir. La reincidencia eleva la infracción a moderada.",
        "Infracción moderada: penalización en el torneo, que puede ir desde la reducción de puntos hasta perder el combate por default. La reincidencia eleva la infracción a grave.",
        "Infracción grave: expulsión del torneo o shadow ban en el servidor.",
        "Ban: la reincidencia de una infracción grave o cualquier acto irremediable conllevará la expulsión definitiva del servidor.",
      ],
    },
  ];

  return (
    <div className="mt-10">
      <div className="text-center mb-8">
        <div className="text-[10px] font-bold tracking-[0.4em] text-gold mb-3">NORMATIVA</div>
        <h3 className="font-display text-2xl sm:text-3xl md:text-4xl text-purple-gradient">
          REGLAS DE COMBATE
        </h3>
      </div>

      <div className="card-nebula rounded-3xl p-4 md:p-8 bg-background/40 border border-gold/15 shadow-xl">
        <div className="space-y-3">
          {sections.map((section) => {
            const isOpen = openSection === section.id;
            return (
              <div
                key={section.id}
                className="rounded-2xl border border-gold/10 bg-background/60 overflow-hidden"
              >
                <button
                  onClick={() => setOpenSection(isOpen ? null : section.id)}
                  className="w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-gold/5"
                >
                  <div className="flex items-center gap-3">
                    {section.icon}
                    <span className="font-display text-base sm:text-lg text-white">
                      {section.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-gold transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-0">
                    <ul className="space-y-3">
                      {section.items.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex gap-3 text-sm text-muted-foreground leading-relaxed"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RewardsSection() {
  const combatRewards = [
    {
      label: "Ganador",
      icon: <Trophy className="w-5 h-5 text-emerald-400" />,
      items: [
        "1 captura extra en la siguiente ruta",
        "1 captura extra a elección del tramo anterior",
        "1 giro de la ruleta",
      ],
    },
    {
      label: "Perdedor",
      icon: <Skull className="w-5 h-5 text-rose-400" />,
      items: ["2 capturas extra en la siguiente ruta"],
    },
    {
      label: "No participar",
      icon: <ShieldCheck className="w-5 h-5 text-muted-foreground" />,
      items: ["No obtienes nada"],
    },
  ];

  const rouletteItems = [
    "Nada",
    "Cambio de naturaleza",
    "Objeto competitivo",
    "Elegir 1 de las 3 habilidades de la ROM",
    "Nada",
    "Objeto evolutivo",
    "Pokémon inicial",
    "Pokémon Pseudo",
    "Nada",
    "Elegir próximo rival",
    "Quitarle un Pokémon a tu rival (de los 6 que utilizó en el combate)",
    "Captura extra",
    "Escudo: protege a un Pokémon de morir, pero cuenta la vida perdida",
    "Liberarle un Pokémon de la caja al rival",
    "Megapiedra",
  ];

  return (
    <div className="mt-10">
      <div className="text-center mb-8">
        <div className="text-[10px] font-bold tracking-[0.4em] text-gold mb-3">PREMIOS</div>
        <h3 className="font-display text-2xl sm:text-3xl md:text-4xl text-purple-gradient">
          RECOMPENSAS DE COMBATE
        </h3>
      </div>

      <div className="card-nebula rounded-3xl p-4 md:p-8 bg-background/40 border border-gold/15 shadow-xl space-y-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {combatRewards.map((reward) => (
            <div
              key={reward.label}
              className="rounded-2xl border border-gold/10 bg-background/60 p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                {reward.icon}
                <span className="font-display text-base sm:text-lg text-white">{reward.label}</span>
              </div>
              <ul className="space-y-2">
                {reward.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex gap-2 text-sm text-muted-foreground leading-relaxed"
                  >
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="rounded-xl border border-gold/10 bg-background/60 p-4 text-sm leading-relaxed text-muted-foreground">
          En caso de victoria por ausencia, el ganador obtiene un resultado de 3-0 y las recompensas
          de combate correspondientes.
        </p>

        <div className="rounded-2xl border border-gold/10 bg-background/60 p-4 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Gift className="w-5 h-5 text-gold" />
            <span className="font-display text-base sm:text-lg text-white">Ruleta</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rouletteItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-xl bg-background/40 border border-gold/5 px-3 py-2 text-sm text-muted-foreground"
              >
                <Target className="w-3.5 h-3.5 text-gold/70 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TournamentCalendar() {
  return (
    <section id="calendario" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-10 sm:mb-14">
          <div className="text-[10px] font-bold tracking-[0.4em] text-gold mb-3">COMBATES</div>
          <h2 className="font-display text-3xl sm:text-4xl md:text-6xl text-purple-gradient mb-4">
            PRÓXIMAMENTE
          </h2>
          <p className="text-muted-foreground text-sm md:text-base px-4">
            Los emparejamientos y la información de playoffs están por definirse.
          </p>
        </div>

        <div className="card-nebula rounded-3xl border border-gold/15 bg-background/40 p-8 text-center shadow-xl sm:p-12">
          <CalendarDays className="mx-auto mb-4 h-10 w-10 text-gold" />
          <p className="font-display text-lg text-gold sm:text-xl">Próximamente por definir</p>
          <p className="mt-2 text-sm text-muted-foreground">
            El calendario de enfrentamientos y la información de playoffs se publicarán más
            adelante.
          </p>
        </div>

        <RulesAccordion />
        <RewardsSection />
      </div>
    </section>
  );
}
