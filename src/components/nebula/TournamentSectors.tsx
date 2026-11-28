import { useState } from "react";
import { ChevronDown, Crown, Users } from "lucide-react";

type Participant = {
  code: string;
  name: string;
};

type TournamentSector = {
  name: string;
  participants: Participant[];
};

type SectorTournament = {
  volume: string;
  game: string;
  championSector?: string;
  sectors: TournamentSector[];
};

const V6_SECTORS: TournamentSector[] = [
  {
    name: "Orbita",
    participants: [
      { code: "A-01", name: "Eddo" },
      { code: "A-02", name: "Santi" },
      { code: "A-03", name: "Joacoyts" },
      { code: "A-04", name: "Alexis" },
      { code: "A-05", name: "Apocalypse" },
      { code: "A-06", name: "Patricio" },
      { code: "A-07", name: "Just_tkz" },
      { code: "A-08", name: "Dante" },
      { code: "A-09", name: "Banixo" },
      { code: "A-10", name: "Xzel" },
      { code: "A-11", name: "Fher-mrtz" },
      { code: "A-12", name: "Yoni" },
      { code: "A-13", name: "Noa" },
      { code: "A-14", name: "Uyitooo" },
      { code: "A-15", name: "Valusd" },
      { code: "A-16", name: "Papito" },
      { code: "A-17", name: "Yan" },
      { code: "A-18", name: "Metal" },
      { code: "A-19", name: "Gokugod" },
      { code: "A-20", name: "Lanfier" },
    ],
  },
  {
    name: "Cometa",
    participants: [
      { code: "B-01", name: "Atomic03" },
      { code: "B-02", name: "Southmario" },
      { code: "B-03", name: "Cacatua Carmesi (Dani)" },
      { code: "B-04", name: "Crimson" },
      { code: "B-05", name: "Vestaiden" },
      { code: "B-06", name: "Emi" },
      { code: "B-07", name: "Brunensher" },
      { code: "B-08", name: "wolf..." },
      { code: "B-09", name: "Cooler" },
      { code: "B-10", name: "val" },
      { code: "B-11", name: "Niconi1451" },
      { code: "B-12", name: "Mr. Dino" },
      { code: "B-13", name: "nico" },
      { code: "B-14", name: "Topo_Miope" },
      { code: "B-15", name: "Adri" },
      { code: "B-16", name: "JoseEduby02" },
      { code: "B-17", name: "Pokenobots" },
      { code: "B-18", name: "Tiosanto" },
      { code: "B-19", name: "Bigcy" },
      { code: "B-20", name: "ඞRudy" },
    ],
  },
  {
    name: "Eclipse",
    participants: [
      { code: "C-01", name: "Soff" },
      { code: "C-02", name: "Clover" },
      { code: "C-03", name: "Angel" },
      { code: "C-04", name: "Ral" },
      { code: "C-05", name: "Markumics" },
      { code: "C-06", name: "Bryan13" },
      { code: "C-07", name: "Aroyuuki" },
      { code: "C-08", name: "Kiiri" },
      { code: "C-09", name: "Cris011" },
      { code: "C-10", name: "Andueza" },
      { code: "C-11", name: "Sebax" },
      { code: "C-12", name: "Nikolas" },
      { code: "C-13", name: "Carckack" },
      { code: "C-14", name: "Nepherite" },
      { code: "C-15", name: "Timy" },
      { code: "C-16", name: "Malevolo" },
      { code: "C-17", name: "Mr.molla" },
      { code: "C-18", name: "Daren" },
      { code: "C-19", name: "Hex" },
      { code: "C-20", name: "Tezcat" },
    ],
  },
  {
    name: "Vortice",
    participants: [
      { code: "D-01", name: "Heartless" },
      { code: "D-02", name: "Zihul" },
      { code: "D-03", name: "Sir Patho" },
      { code: "D-04", name: "NecroxHD" },
      { code: "D-05", name: "Brix" },
      { code: "D-06", name: "Yoru" },
      { code: "D-07", name: "Jynloas" },
      { code: "D-08", name: "Bullet" },
      { code: "D-09", name: "Alastor" },
      { code: "D-10", name: "El Stefano Pe" },
      { code: "D-11", name: "Easysergio" },
      { code: "D-12", name: "Yomi" },
      { code: "D-13", name: "Josema" },
      { code: "D-14", name: "Desca" },
      { code: "D-15", name: "Ryutatsu" },
      { code: "D-16", name: "Chrismolli" },
      { code: "D-17", name: "Zanenuss" },
      { code: "D-18", name: "Miqui" },
      { code: "D-19", name: "Rodry" },
      { code: "D-20", name: "Parce" },
    ],
  },
];

const V7_SECTORS: TournamentSector[] = [
  {
    name: "Zero",
    participants: [
      { code: "Z-01", name: "zihul" },
      { code: "Z-02", name: "rudy" },
      { code: "Z-03", name: "zanenuss" },
      { code: "Z-04", name: "just" },
      { code: "Z-05", name: "patricio" },
      { code: "Z-06", name: "timy" },
      { code: "Z-07", name: "soff" },
      { code: "Z-08", name: "yomi" },
      { code: "Z-09", name: "dani" },
      { code: "Z-10", name: "brix" },
      { code: "Z-11", name: "sir patho" },
      { code: "Z-12", name: "crimson" },
      { code: "Z-13", name: "daren" },
      { code: "Z-14", name: "adr1" },
      { code: "Z-15", name: "griffith" },
      { code: "Z-16", name: "parce" },
      { code: "Z-17", name: "ryutatsu" },
      { code: "Z-18", name: "osamabin tonto" },
      { code: "Z-19", name: "sebax" },
      { code: "Z-20", name: "apocalypsefalso" },
    ],
  },
  {
    name: "Cénit",
    participants: [
      { code: "C-01", name: "JOSEMA" },
      { code: "C-02", name: "JYNLOAS" },
      { code: "C-03", name: "VALUSD" },
      { code: "C-04", name: "ALEXIS" },
      { code: "C-05", name: "YORU" },
      { code: "C-06", name: "DUQUE" },
      { code: "C-07", name: "EASYSERGIO" },
      { code: "C-08", name: "CARRERA" },
      { code: "C-09", name: "COOLER" },
      { code: "C-10", name: "ALASTOR" },
      { code: "C-11", name: "SHIMIGO" },
      { code: "C-12", name: "SOUL" },
      { code: "C-13", name: "DERIUR" },
      { code: "C-14", name: "MAXIMO" },
      { code: "C-15", name: "MARKUMICS" },
      { code: "C-16", name: "THEROBERT" },
      { code: "C-17", name: "ALEE" },
      { code: "C-18", name: "YOYOWAAIMO" },
      { code: "C-19", name: "POKEFAN" },
      { code: "C-20", name: "JOSK" },
    ],
  },
  {
    name: "Origen",
    participants: [
      { code: "O-01", name: "Uyitooo" },
      { code: "O-02", name: "Lanfirer" },
      { code: "O-03", name: "Xzel" },
      { code: "O-04", name: "Luxoportuano" },
      { code: "O-05", name: "Desca" },
      { code: "O-06", name: "Bryan13" },
      { code: "O-07", name: "Civ" },
      { code: "O-08", name: "SirSkeleton" },
      { code: "O-09", name: "Angel" },
      { code: "O-10", name: "LuckyGap" },
      { code: "O-11", name: "Atomic03" },
      { code: "O-12", name: "PadLauncher" },
      { code: "O-13", name: "Frionixo" },
      { code: "O-14", name: "Stefano" },
      { code: "O-15", name: "Val" },
      { code: "O-16", name: "Yoni" },
      { code: "O-17", name: "Wolf" },
      { code: "O-18", name: "Darex" },
      { code: "O-19", name: "Necrox" },
      { code: "O-20", name: "Hex" },
    ],
  },
  {
    name: "Abismo",
    participants: [
      { code: "A-01", name: "TEZCAT" },
      { code: "A-02", name: "NIKOLAS" },
      { code: "A-03", name: "HEARTLESS" },
      { code: "A-04", name: "SOUTHSEBASS" },
      { code: "A-05", name: "FHER" },
      { code: "A-06", name: "CLOVER" },
      { code: "A-07", name: "JOSEEDUBY" },
      { code: "A-08", name: "NICO" },
      { code: "A-09", name: "SOUTHTOTO" },
      { code: "A-10", name: "YAN" },
      { code: "A-11", name: "AROYUUKI" },
      { code: "A-12", name: "KIIRI" },
      { code: "A-13", name: "DARK REVIVAL" },
      { code: "A-14", name: "GERCK" },
      { code: "A-15", name: "RIZZO" },
      { code: "A-16", name: "METAL" },
      { code: "A-17", name: "DANTE" },
      { code: "A-18", name: "EDDO" },
      { code: "A-19", name: "LIZU" },
      { code: "A-20", name: "SHARKOT25" },
    ],
  },
];

const TOURNAMENTS: SectorTournament[] = [
  {
    volume: "V6",
    game: "Pokémon Zafiro Alfa",
    championSector: "Orbita",
    sectors: V6_SECTORS,
  },
  {
    volume: "V7",
    game: "Pokémon Negro 2",
    championSector: "Zero",
    sectors: V7_SECTORS,
  },
  {
    volume: "V8",
    game: "Pokémon Luna",
    sectors: [
      { name: "Arkan", participants: [] },
      { name: "Nexum", participants: [] },
      { name: "Galax", participants: [] },
      { name: "Xenon", participants: [] },
    ],
  },
];

const SECTOR_SCORES = [
  { action: "Victoria en Showdown", points: "+5" },
  { action: "Cada 5 vidas conservadas", points: "+1" },
  { action: "Clasificar a Playoffs", points: "+10" },
  { action: "Pasar una ronda de Playoffs", points: "+5" },
  { action: "Misiones especiales", points: "Variable" },
];

const SECTOR_NAMES = ["Arkan", "Nexum", "Galax", "Xenon"];

const MISSION_TYPES = [
  "Resolver acertijos o misterios.",
  "Encontrar información.",
  "Conseguir determinados objetos.",
  "Completar objetivos dentro del Locke.",
  "Participar en combates aleatorios.",
  "Asistir a eventos especiales y cumplir desafíos colectivos.",
];

const COLLABORATION_OPTIONS = [
  "Intercambiar objetos y Pokémon según las reglas.",
  "Compartir recursos e información obtenida legalmente.",
  "Dar consejos y ayudarse con misiones.",
  "Resolver acertijos en conjunto.",
];

const INDIVIDUAL_RECOGNITIONS = [
  {
    title: "MVP DEL SECTOR",
    description: "Participante que más puntos haya generado para su sector.",
  },
  {
    title: "MEJOR COMBATIENTE",
    description: "Participante con más victorias en Showdown.",
  },
  {
    title: "ÚLTIMO EN CAER",
    description: "Participante que sea subcampeón del torneo principal.",
  },
  {
    title: "MEJOR COMPAÑERO",
    description: "Participante que más destaque por ayudar a los integrantes de su sector.",
  },
  {
    title: "SORPRESA DEL TORNEO",
    description:
      "Participante poco conocido o con malas rachas anteriores que logre llegar a Playoffs.",
  },
];

export function TournamentSectors() {
  return (
    <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-14 text-center">
          <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold">
            <Users className="h-3.5 w-3.5" />
            COMUNIDAD
          </div>
          <h1 className="mb-4 font-display text-3xl text-gold-gradient sm:text-4xl md:text-6xl">
            SECTORES
          </h1>
          <p className="px-4 text-sm text-muted-foreground md:text-base">
            Conoce los sectores y sus participantes en cada torneo.
          </p>
        </header>

        <div className="space-y-8">
          {TOURNAMENTS.map((tournament) => (
            <TournamentCard key={tournament.volume} tournament={tournament} />
          ))}
        </div>

        <SectorChampionshipInfo />
      </div>
    </section>
  );
}

function SectorChampionshipInfo() {
  return (
    <section className="mt-14 space-y-8">
      <header className="text-center">
        <div className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gold">
          COPA NÉBULA V8
        </div>
        <h2 className="font-display text-2xl text-gold-gradient sm:text-3xl md:text-4xl">
          CAMPEONATO DE SECTORES
        </h2>
        <p className="mx-auto mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
          Cada participante tendrá un sector asignado y permanecerá en él
          durante toda la competición.
        </p>
      </header>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">
          ¿QUÉ SIGNIFICA PERTENECER A UN SECTOR?
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Aunque la Copa Nébula es individual, los resultados de cada
          participante también afectan a su sector. Ganar combates de Showdown,
          clasificar a Playoffs y conservar vidas aporta al rendimiento del
          equipo; por eso, cada integrante tiene motivos para ayudar a que su
          sector logre el mejor resultado.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <div className="mb-5">
          <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">
            PUNTUACIÓN
          </div>
          <h3 className="font-display text-xl text-gold sm:text-2xl">
            ¿CÓMO SUMAN PUNTOS LOS SECTORES?
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gold/20 text-xs uppercase tracking-wider text-gold">
                <th className="px-3 py-3 font-bold">Acción</th>
                <th className="px-3 py-3 text-right font-bold">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {SECTOR_SCORES.map(({ action, points }) => (
                <tr key={action} className="border-b border-gold/10 last:border-0">
                  <td className="px-3 py-3 text-foreground/90">{action}</td>
                  <td className="px-3 py-3 text-right font-bold text-gold">{points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="mt-5 rounded-xl border border-pink/25 bg-pink/5 p-4">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-pink">IMPORTANTE</h4>
          <p className="text-sm leading-relaxed text-foreground/85">
            El campeonato de sectores no cambia los combates de Showdown: siguen
            siendo individuales y todos deben competir normalmente. Está
            prohibido dejarse ganar, perder intencionalmente o alterar un
            resultado para beneficiar a un sector.
          </p>
        </aside>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">SISTEMA DE VIDAS</h3>
        <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <li>Cada participante comienza el Locke con 20 vidas.</li>
          <li>
            Cada sector puede reunir como máximo 400 vidas entre sus 20
            participantes. Cada 5 vidas conservadas otorgan 1 punto, por lo que
            el máximo del sector en este apartado es de 80 puntos.
          </li>
          <li>Las vidas se contabilizarán al cierre de cada tramo.</li>
        </ul>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">
          MISIONES Y EVENTOS ESPECIALES
        </h3>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          Durante el Locke podrán aparecer misiones especiales relacionadas con
          el S.S. NOVA para que los integrantes de los sectores colaboren.
          También serán una forma importante de conseguir puntos; su valor
          dependerá de la dificultad.
        </p>
        <ul className="mb-5 grid gap-2 sm:grid-cols-2">
          {MISSION_TYPES.map((mission) => (
            <li
              key={mission}
              className="rounded-xl border border-gold/10 bg-background/50 px-3 py-2 text-sm text-foreground/85"
            >
              {mission}
            </li>
          ))}
        </ul>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Cada misión indicará claramente su objetivo, el tiempo disponible, la
          recompensa y las reglas específicas.
        </p>
        <div className="mt-5 rounded-xl border border-gold/10 bg-background/50 p-4">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-gold">
            COMBATES ALEATORIOS
          </h4>
          <p className="text-sm leading-relaxed text-muted-foreground">
            El jugador podrá recibir ayuda de sus compañeros. Cada luchador
            estará en un canal de voz individual junto a un administrador que
            supervisará la llamada. Los compañeros pueden ayudar a analizar la
            situación, tomar decisiones y elegir estrategias, pero el jugador
            debe ejecutar las acciones dentro del juego.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
          <h3 className="mb-3 font-display text-xl text-gold">
            COLABORACIÓN ENTRE INTEGRANTES
          </h3>
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
            Los integrantes de un mismo sector pueden ayudarse durante el
            Locke, siempre que la colaboración esté permitida por las reglas
            generales.
          </p>
          <ul className="space-y-2 text-sm text-foreground/85">
            {COLLABORATION_OPTIONS.map((option) => (
              <li key={option} className="flex gap-2">
                <span className="text-gold">•</span>
                <span>{option}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
          <h3 className="mb-3 font-display text-xl text-gold">INTERCAMBIOS</h3>
          <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>
              Cada jugador puede realizar un máximo de 2 intercambios por tramo
              —objetos o Pokémon—, hasta un total de 8 durante el torneo. Los
              intercambios no son acumulables y cada especie de Pokémon solo
              puede intercambiarse una vez entre todos los tramos.
            </li>
            <li>
              Los intercambios son definitivos: no se pueden revertir ni
              recuperar los Pokémon entregados.
            </li>
            <li>
              El intercambio de objetos no tiene límite de cantidad, pero ambos
              objetos deben pertenecer a la misma categoría. Por ejemplo:
              bayas por bayas, objetos competitivos por competitivos, objetos
              evolutivos por evolutivos y objetos curativos por curativos. No se
              permite intercambiar objetos de categorías diferentes.
            </li>
            <li>
              Todos los intercambios deben quedar registrados en un Excel o en
              una página.
            </li>
          </ul>
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">COMPARTIR INFORMACIÓN</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Se puede compartir información sobre rivales a los que los integrantes
          podrían enfrentarse, siempre que se haya obtenido de manera legal y
          legítima durante el torneo. Compartir información de un rival al que
          no se enfrentó el jugador o que se obtuvo ilegalmente puede causar una
          resta de puntos al sector. La confianza, la honestidad y el juego
          limpio son fundamentales.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-pink/25 bg-pink/5 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-pink">REGLAS IMPORTANTES</h3>
        <p className="mb-4 text-sm leading-relaxed text-foreground/85">
          El Campeonato de Sectores no reemplaza ni modifica el reglamento
          principal de la Copa Nébula. Todas las reglas del Locke y de Showdown
          siguen siendo obligatorias.
        </p>
        <p className="mb-2 text-sm font-semibold text-foreground">Está prohibido:</p>
        <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          {[
            "Dejarse ganar o perder intencionalmente para beneficiar a un sector.",
            "Alterar resultados o manipular combates.",
            "Romper las reglas del Locke para conseguir puntos.",
            "Utilizar información obtenida de forma prohibida.",
            "Realizar cualquier acción que perjudique deliberadamente la competición.",
          ].map((rule) => (
            <li key={rule} className="flex gap-2">
              <span className="text-pink">•</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <div className="mb-5">
          <div className="text-[10px] font-bold tracking-[0.3em] text-gold/70">
            CLASIFICACIÓN
          </div>
          <h3 className="font-display text-xl text-gold sm:text-2xl">
            TABLA GENERAL DE SECTORES
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gold/20 text-xs uppercase tracking-wider text-gold">
                <th className="px-3 py-3">Posición</th>
                <th className="px-3 py-3">Sector</th>
                <th className="px-3 py-3 text-right">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {SECTOR_NAMES.map((sector, index) => (
                <tr key={sector} className="border-b border-gold/10 last:border-0">
                  <td className="px-3 py-3 font-mono text-gold">{index + 1}</td>
                  <td className="px-3 py-3 font-semibold text-foreground/90">{sector}</td>
                  <td className="px-3 py-3 text-right text-muted-foreground">0</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          La tabla se actualizará periódicamente para mostrar el rendimiento de
          cada sector.
        </p>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-5 font-display text-xl text-gold sm:text-2xl">
          RECOMPENSAS POR SECTOR
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <RewardCard
            place="PRIMER LUGAR — SECTOR CAMPEÓN"
            rewards={[
              "Rol exclusivo de Sector Campeón V8.",
              "1 ticket de reserva para V9, sorteado entre los 20 integrantes.",
              "Reconocimiento dentro del S.S. NOVA.",
            ]}
          />
          <RewardCard
            place="SEGUNDO LUGAR"
            rewards={[
              "Título de Subcampeón de Sectores V8.",
              "1 ticket de reserva para V9, sorteado entre 5 integrantes que el sector deberá seleccionar.",
            ]}
          />
          <RewardCard place="TERCER LUGAR" rewards={["Reconocimiento de tercer lugar."]} />
          <RewardCard
            place="CUARTO LUGAR"
            rewards={["Reconocimiento por participar en el Campeonato de Sectores."]}
          />
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-5 font-display text-xl text-gold sm:text-2xl">
          RECONOCIMIENTOS INDIVIDUALES
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Además de la clasificación por sectores, puede haber reconocimientos
          individuales:
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INDIVIDUAL_RECOGNITIONS.map(({ title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-gold/10 bg-background/50 p-4"
            >
              <h4 className="mb-2 text-xs font-bold tracking-wider text-gold">{title}</h4>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card-nebula rounded-2xl border border-gold/15 bg-background/40 p-5 sm:p-7">
        <h3 className="mb-3 font-display text-xl text-gold">
          BENEFICIO PARA LOS PRIMEROS LUGARES
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Quienes finalicen entre el 1.º y el 4.º lugar del torneo podrán elegir
          el sector en el que competirán en el próximo torneo. Además, cada uno
          podrá seleccionar hasta 2 participantes para que se unan a su sector
          antes de la distribución general.
        </p>
      </section>
    </section>
  );
}

function RewardCard({ place, rewards }: { place: string; rewards: string[] }) {
  return (
    <div className="rounded-xl border border-gold/10 bg-background/50 p-4">
      <h4 className="mb-3 text-xs font-bold tracking-wider text-gold">{place}</h4>
      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        {rewards.map((reward) => (
          <li key={reward} className="flex gap-2">
            <span className="text-gold">•</span>
            <span>{reward}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TournamentCard({ tournament }: { tournament: SectorTournament }) {
  const [open, setOpen] = useState(false);
  const detailsId = `tournament-${tournament.volume.toLowerCase()}-sectors`;

  return (
    <article className="card-nebula relative overflow-hidden rounded-2xl p-4 sm:p-6">
      <div className="pointer-events-none absolute inset-0 rounded-2xl border border-gold/40" />
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={detailsId}
          className="flex w-full items-center justify-between gap-4 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80">
                COPA NÉBULA
                <span className="text-gold">{tournament.volume}</span>
              </div>
              <h2 className="font-display text-xl text-foreground sm:text-2xl">
                {tournament.game}
              </h2>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-2 text-[10px] font-bold tracking-wider text-gold">
              <Crown className="h-3.5 w-3.5" />
              {tournament.championSector
                ? `SECTOR CAMPEÓN: ${tournament.championSector.toUpperCase()}`
                : "SECTOR CAMPEÓN: POR DEFINIR"}
            </div>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-gold transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        <div
          id={detailsId}
          aria-hidden={!open}
          className={`grid transition-[grid-template-rows] duration-500 ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-3 pt-6 sm:grid-cols-2">
              {tournament.sectors.map((sector) => {
                const isChampion = sector.name === tournament.championSector;

                return (
                  <section
                    key={sector.name}
                    className={`rounded-xl border bg-background/40 p-4 ${
                      isChampion
                        ? "border-gold/60 shadow-[0_0_20px_-8px_var(--gold-bright)]"
                        : "border-gold/20"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="font-display text-lg text-gold">
                        SECTOR {sector.name.toUpperCase()}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        {sector.participants.length}/20
                      </span>
                    </div>
                    {isChampion && (
                      <div className="mb-3 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-gold">
                        <Crown className="h-3 w-3" />
                        SECTOR CAMPEÓN
                      </div>
                    )}
                    {sector.participants.length > 0 ? (
                      <ul className="space-y-1">
                        {sector.participants.map((participant) => (
                          <li
                            key={participant.code}
                            className="flex items-center gap-3 rounded-md bg-background/40 px-2 py-1.5 text-xs"
                          >
                            <span className="w-10 shrink-0 font-mono text-[10px] text-gold/70">
                              {participant.code}
                            </span>
                            <span className="min-w-0 break-words text-foreground/90 uppercase">
                              {participant.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Participantes: por definir.
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
