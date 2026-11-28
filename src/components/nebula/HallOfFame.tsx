import { useState } from "react";
import solgaleo from "@/assets/const-solgaleo.png";
import lunala from "@/assets/const-lunala.png";
import {
  Crown,
  ChevronDown,
  Users,
  Gamepad2,
  Trophy,
  Sparkles,
  ExternalLink,
  Medal,
} from "lucide-react";

const PMD_PORTRAIT = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait";

type Champion = {
  volume: string;
  handle: string;
  avatarSeed: string;
  avatarSrc?: string;
  logoSrc?: string;
  game: string;
  players: string;
  status?: "completed" | "ongoing";
  team: TeamMember[];
  teams?: TeamPaste[];
  runnerUp?: { handle: string; teams: TeamPaste[] };
};

type TeamMember = { id: number; name: string };
type TeamPaste = { label: string; url: string; members?: TeamMember[] };

const CHAMPS: Champion[] = [
  {
    volume: "V1",
    handle: "@Tezcat",
    avatarSeed: "tezcat",
    avatarSrc: "/images/tezcat-winner.svg",
    logoSrc: "/images/copa-nebula-v1.svg",
    game: "Pokémon Negro",
    players: "16 personas",
    team: [
      { id: 409, name: "Leonardos" },
      { id: 135, name: "Wawito" },
      { id: 9, name: "Cumstoise" },
      { id: 169, name: "Shinji" },
      { id: 230, name: "Peni" },
      { id: 625, name: "Ilegal" },
    ],
  },
  {
    volume: "V2",
    handle: "@Tezcat",
    avatarSeed: "tezcat2",
    avatarSrc: "/images/tezcat-winner.svg",
    logoSrc: "/images/copa-nebula-v2.svg",
    game: "Pokémon Platino",
    players: "40 personas",
    team: [
      { id: 454, name: "Tierrita" },
      { id: 94, name: "Voldemort" },
      { id: 474, name: "Red" },
      { id: 475, name: "Rosa" },
      { id: 450, name: "Gustavito" },
      { id: 289, name: "Val" },
    ],
  },
  {
    volume: "V3",
    handle: "@Tezcat",
    avatarSeed: "tezcat3",
    avatarSrc: "/images/tezcat-winner.svg",
    logoSrc: "/images/copa-nebula-v3.svg",
    game: "Pokémon Ultra Sol",
    players: "60 personas",
    team: [
      { id: 778, name: "Yolito origin" },
      { id: 289, name: "Nemesio" },
      { id: 567, name: "Yolito 2" },
      { id: 282, name: "Royito" },
      { id: 639, name: "Volkner" },
      { id: 260, name: "Ulises" },
    ],
  },
  {
    volume: "V4",
    handle: "Roll",
    avatarSeed: "roll",
    logoSrc: "/images/copa-nebula-v4.svg",
    game: "Pokémon X",
    players: "80 personas",
    status: "completed",
    team: [],
    teams: [
      {
        label: "Equipo 1",
        url: "https://pokepast.es/3509e36d3b38540a",
        members: [
          { id: 655, name: "Sabio" },
          { id: 567, name: "Tobitaka" },
          { id: 563, name: "Brazitos" },
          { id: 232, name: "Ruedada" },
          { id: 289, name: "Chikawa" },
          { id: 479, name: "ROBO" },
        ],
      },
      {
        label: "Equipo 2",
        url: "https://pokepast.es/d0ffa2ce7242b114",
        members: [
          { id: 65, name: "Alastor" },
          { id: 630, name: "Yotra" },
          { id: 149, name: "Bai Long" },
          { id: 308, name: "Jakie Chan" },
          { id: 609, name: "Nelly" },
          { id: 715, name: "Sonico" },
        ],
      },
      {
        label: "Equipo 3",
        url: "https://pokepast.es/d865f30a065322d3",
        members: [
          { id: 169, name: "Dracula" },
          { id: 465, name: "Malicius" },
          { id: 282, name: "Yuno" },
          { id: 242, name: "Chansilla" },
          { id: 34, name: "El king" },
          { id: 445, name: "Drayano" },
        ],
      },
    ],
  },
  {
    volume: "V5",
    handle: "@Atomic",
    avatarSeed: "atomic",
    logoSrc: "/images/copa-nebula-v5.svg",
    game: "Pokémon HeartGold",
    players: "80 personas",
    status: "completed",
    team: [],
    teams: [
      {
        label: "Equipo 1",
        url: "https://pokepast.es/5a01f6689240174e",
        members: [
          { id: 405, name: "Higuain" },
          { id: 6, name: "Benzema" },
          { id: 468, name: "Modric" },
          { id: 477, name: "Caparazz" },
          { id: 289, name: "Neymar" },
          { id: 474, name: "Casemiro" },
        ],
      },
      {
        label: "Equipo 2",
        url: "https://pokepast.es/ff7c95a9cc586aa6",
        members: [
          { id: 411, name: "Saliba" },
          { id: 395, name: "Palacios" },
          { id: 448, name: "Koke" },
          { id: 350, name: "Rivaldo" },
          { id: 130, name: "Pele" },
          { id: 197, name: "Tchoameni" },
        ],
      },
      {
        label: "Equipo 3",
        url: "https://pokepast.es/43259d51b70eb6b8",
        members: [
          { id: 143, name: "Batistuta" },
          { id: 372, name: "Harry Kane" },
          { id: 323, name: "Gavi" },
          { id: 452, name: "Casillas" },
          { id: 445, name: "Lamine" },
          { id: 472, name: "Joao Felix" },
        ],
      },
    ],
  },
  {
    volume: "V6",
    handle: "@Tezcat",
    avatarSeed: "tezcat-v6",
    game: "Pokémon Zafiro Alfa",
    players: "80 personas",
    status: "completed",
    team: [],
    teams: [
      {
        label: "Equipo 1",
        url: "https://pokepast.es/4b313f7b46b17db2",
        members: [
          { id: 398, name: "Bryan13" },
          { id: 563, name: "Aro" },
          { id: 130, name: "MarcumicsCapi" },
          { id: 428, name: "Carcrackx" },
          { id: 479, name: "Clover" },
          { id: 445, name: "Ral" },
        ],
      },
      {
        label: "Equipo 2",
        url: "https://pokepast.es/089f4e1f800acc2e",
        members: [
          { id: 466, name: "Sebax" },
          { id: 658, name: "Daren" },
          { id: 169, name: "Molina" },
          { id: 392, name: "Timy 🐒" },
          { id: 212, name: "Clover 2" },
          { id: 248, name: "Kirii" },
        ],
      },
      {
        label: "Equipo 3",
        url: "https://pokepast.es/e744ccb841395102",
        members: [
          { id: 242, name: "Metal" },
          { id: 395, name: "Malevolo" },
          { id: 356, name: "AroYuuki" },
          { id: 478, name: "Nikolas" },
          { id: 365, name: "Soff" },
          { id: 282, name: "Nepherithe" },
        ],
      },
    ],
    runnerUp: {
      handle: "@uyitoo",
      teams: [
        {
          label: "Equipo 1",
          url: "https://pokepast.es/422aeddaffa5a3ae",
          members: [
            { id: 55, name: "As" },
            { id: 477, name: "Kammui" },
            { id: 6, name: "Julio" },
            { id: 350, name: "Mimicropene" },
            { id: 445, name: "Femchomp" },
            { id: 671, name: "Coma" },
          ],
        },
        {
          label: "Equipo 2",
          url: "https://pokepast.es/e1482fe9b3f76553",
          members: [
            { id: 282, name: "Femboy" },
            { id: 479, name: "Turrón" },
            { id: 317, name: "David" },
            { id: 497, name: "Guevo" },
            { id: 160, name: "Poploido" },
            { id: 392, name: "Baila Vini" },
          ],
        },
        {
          label: "Equipo 3",
          url: "https://pokepast.es/156b273df6beb2c9",
          members: [
            { id: 681, name: "Zangetsu" },
            { id: 630, name: "Coja sonica" },
            { id: 142, name: "Electromotor" },
            { id: 254, name: "Valusd" },
            { id: 80, name: "davosoyperua" },
            { id: 257, name: "Josecock" },
          ],
        },
      ],
    },
  },
  {
    volume: "V7",
    handle: "@Hex",
    avatarSeed: "hex",
    game: "Pokémon Negro 2",
    players: "80 personas",
    status: "completed",
    team: [],
    teams: [
      {
        label: "Equipo 1",
        url: "https://pokepast.es/52f85ba65b87df3d",
        members: [
          { id: 637, name: "Jesus" },
          { id: 233, name: "Epilepsia" },
          { id: 452, name: "Tapias" },
          { id: 254, name: "Sceptile" },
          { id: 567, name: "Guacamaya" },
          { id: 115, name: "DinoRey" },
        ],
      },
      {
        label: "Equipo 2",
        url: "https://pokepast.es/33087842d72a50f3",
        members: [
          { id: 510, name: "Velasco" },
          { id: 121, name: "Ginka" },
          { id: 555, name: "Daru" },
          { id: 479, name: "JeyD" },
          { id: 149, name: "Pitahaya" },
          { id: 28, name: "Towers" },
        ],
      },
      {
        label: "Equipo 3",
        url: "https://pokepast.es/9ade88e7e604e2d7",
        members: [
          { id: 405, name: "Sapo1" },
          { id: 6, name: "Chorizard" },
          { id: 196, name: "Solangel" },
          { id: 593, name: "Casper" },
          { id: 373, name: "Sapo2" },
          { id: 227, name: "Sarmaroit" },
        ],
      },
    ],
    runnerUp: {
      handle: "@Rudy",
      teams: [
        {
          label: "Equipo 1",
          url: "https://teams.pokemonshowdown.com/view/2087538-89q2srdjsgv8u89jbrvw",
        },
        {
          label: "Equipo 2",
          url: "https://teams.pokemonshowdown.com/view/2090710-qr1p6emio2w15rgt8rke",
        },
        {
          label: "Equipo 3",
          url: "https://teams.pokemonshowdown.com/view/2090702-zq434eov6vkjkx4i8r0p",
        },
      ],
    },
  },
];

export function HallOfFame() {
  return (
    <section id="salon" className="relative py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <img
        src={solgaleo}
        alt=""
        aria-hidden
        loading="lazy"
        width={512}
        height={512}
        className="pointer-events-none absolute -left-12 sm:left-0 top-20 sm:top-24 md:top-32 lg:top-40 w-40 sm:w-48 md:w-64 lg:w-72 opacity-15 sm:opacity-20 lg:opacity-25 animate-float-slow z-0"
      />
      <img
        src={lunala}
        alt=""
        aria-hidden
        loading="lazy"
        width={512}
        height={512}
        className="pointer-events-none absolute -right-12 sm:right-0 top-32 sm:top-40 md:top-56 lg:top-72 w-44 sm:w-52 md:w-72 lg:w-80 opacity-15 sm:opacity-20 lg:opacity-25 animate-float-slow z-0"
        style={{ animationDelay: "2s" }}
      />

      <div className="mx-auto max-w-6xl relative z-10">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-gold mb-3">
            <Crown className="h-3.5 w-3.5" /> LEGADO
          </div>
          <h2 className="font-display text-3xl sm:text-4xl md:text-6xl text-gold-gradient mb-4">SALÓN DE LA FAMA</h2>
          <p className="text-muted-foreground text-sm md:text-base px-4">
            Toca una tarjeta para ver los detalles del torneo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-start">
          {CHAMPS.map((c) => (
            <ChampionCard key={c.volume} champ={c} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TournamentLogo({ champ }: { champ: Champion }) {
  if (champ.logoSrc) {
    return (
      <img
        src={champ.logoSrc}
        alt={`Logo Copa Nebula ${champ.volume}`}
        width={160}
        height={160}
        loading="lazy"
        decoding="async"
        onError={(event) => {
          event.currentTarget.src = "/images/copa-nebula-v5.svg";
        }}
        className="h-full w-full object-cover object-center"
      />
    );
  }
  // Stylized placeholder for tournaments without a logo yet
  return (
    <div className="relative h-full w-full grid place-items-center bg-[radial-gradient(circle_at_30%_30%,oklch(0.55_0.22_305/0.9),oklch(0.15_0.05_290)_70%)]">
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_70%_70%,oklch(0.83_0.16_85/0.4),transparent_60%)]" />
      <Sparkles className="absolute top-2 left-2 h-3 w-3 text-gold/70" />
      <Sparkles className="absolute bottom-3 right-3 h-2.5 w-2.5 text-pink/70" />
      <div className="relative text-center">
        <div className="text-[9px] font-bold tracking-[0.3em] text-gold/90">COPA</div>
        <div className="font-display text-2xl sm:text-3xl text-gold-gradient leading-none">{champ.volume}</div>
        <div className="text-[8px] tracking-[0.25em] text-white/70 mt-0.5">NEBULA</div>
      </div>
    </div>
  );
}

function TeamRoster({ members }: { members: TeamMember[] }) {
  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 place-items-center">
      {members.map((member) => (
        <div key={member.id} className="group/poke flex flex-col items-center">
          <div
            title={member.name}
            className="relative inline-flex items-center justify-center rounded-md bg-background/60 overflow-hidden hover:shadow-[0_0_16px_oklch(0.83_0.16_85/0.5)] transition-all"
          >
            <img
              src={`${PMD_PORTRAIT}/${String(member.id).padStart(4, "0")}/Normal.png`}
              alt={member.name}
              loading="lazy"
              decoding="async"
              width={40}
              height={40}
              onError={(event) => {
                event.currentTarget.src = "/images/tezcat-winner.svg";
              }}
              style={{ imageRendering: "pixelated" }}
              className="block h-10 w-10 sm:h-12 sm:w-12 object-contain"
            />
            <div className="absolute inset-0 rounded-[inherit] border border-gold/30 group-hover/poke:border-gold pointer-events-none z-10" />
          </div>
          <div className="mt-1 text-[9px] text-muted-foreground truncate max-w-[64px] text-center">
            {member.name}
          </div>
        </div>
      ))}
    </div>
  );
}

function TeamPasteList({
  heading,
  teams,
}: {
  heading: string;
  teams: TeamPaste[];
}) {
  return (
    <section className="space-y-5">
      <h3 className="text-[10px] font-bold tracking-[0.3em] text-gold/80">{heading}</h3>
      {teams.map((team) => (
        <div key={team.label}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10px] font-bold tracking-[0.3em] text-gold/80">
              {team.label.toUpperCase()}
            </div>
            <a
              href={team.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-3 py-1.5 text-[10px] font-bold tracking-wider text-gold transition-colors hover:bg-gold/10"
            >
              VER EN {team.url.includes("pokepast.es") ? "POKÉPASTE" : "POKÉMON SHOWDOWN"}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          {team.members?.length ? (
            <TeamRoster members={team.members} />
          ) : (
            <p className="text-xs text-muted-foreground italic">
              Abre el enlace para ver el equipo completo.
            </p>
          )}
        </div>
      ))}
    </section>
  );
}

function ChampionCard({ champ }: { champ: Champion }) {
  const [open, setOpen] = useState(false);
  const isOngoing = champ.status === "ongoing";

  return (
    <article
      className={`group card-nebula rounded-2xl relative overflow-hidden transition-all duration-500 ${
        open ? "ring-2 ring-gold/60 shadow-[0_0_40px_oklch(0.83_0.16_85/0.25)]" : "hover:-translate-y-1"
      }`}
    >
      <div className="absolute inset-0 rounded-2xl border border-gold/40 pointer-events-none" />
      <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-primary/30 blur-3xl pointer-events-none" />

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative w-full text-left p-4 sm:p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-2xl"
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
          {/* Tournament logo */}
          <div className="relative shrink-0">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl btn-gold p-[2px]">
              <div className="h-full w-full rounded-[10px] overflow-hidden bg-background">
                <TournamentLogo champ={champ} />
              </div>
            </div>
            {isOngoing && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-pink" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold tracking-[0.3em] text-gold/80">COPA NEBULA</span>
              <span className="text-[10px] font-black text-gold">{champ.volume}</span>
            </div>
            <div className="font-display text-lg sm:text-xl text-foreground truncate">{champ.game}</div>
            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {champ.players}
              </span>
              {isOngoing ? (
                <span className="text-pink font-bold tracking-wider">EN CURSO</span>
              ) : (
                <span className="flex items-center gap-1 text-gold truncate">
                  <Trophy className="h-3 w-3" />
                  <span className="truncate">{champ.handle}</span>
                </span>
              )}
            </div>
          </div>

          <ChevronDown
            className={`h-5 w-5 text-gold shrink-0 transition-transform duration-500 ${open ? "rotate-180" : ""}`}
          />
        </div>
      </button>

      {/* Expandable body */}
      <div
        className={`grid transition-[grid-template-rows] duration-500 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 sm:px-6 pb-5 sm:pb-6 pt-1 relative">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/50 to-transparent mb-4" />

            {/* Winner + game info */}
            <div
              className={`grid grid-cols-1 gap-3 mb-5 ${
                champ.runnerUp ? "sm:grid-cols-3" : "sm:grid-cols-2"
              }`}
            >
              <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80 mb-2">
                  <Trophy className="h-3 w-3" /> GANADOR
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-full overflow-hidden bg-background border border-gold/40 shrink-0">
                    <img
                      src={
                        champ.avatarSrc ||
                        `https://api.dicebear.com/9.x/adventurer/svg?seed=${champ.avatarSeed}&backgroundColor=6b21a8,7c3aed,9333ea`
                      }
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.src = "/images/tezcat-winner.svg";
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="font-display text-base text-foreground truncate">{champ.handle}</div>
                </div>
              </div>
              <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80 mb-2">
                  <Gamepad2 className="h-3 w-3" /> JUEGO
                </div>
                <div className="font-display text-base text-foreground truncate">{champ.game}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{champ.players}</div>
              </div>
              {champ.runnerUp && (
                <div className="rounded-xl border border-gold/25 bg-background/50 p-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] text-gold/80 mb-2">
                    <Medal className="h-3 w-3" /> SUBCAMPEÓN
                  </div>
                  <div className="font-display text-base text-foreground truncate">
                    {champ.runnerUp.handle}
                  </div>
                </div>
              )}
            </div>

            {/* Champion team */}
            {champ.teams?.length ? (
              <TeamPasteList heading="EQUIPOS DEL CAMPEÓN" teams={champ.teams} />
            ) : champ.team.length > 0 ? (
              <>
                <div className="text-[10px] font-bold tracking-[0.3em] text-gold/80 mb-3">
                  EQUIPO CAMPEÓN
                </div>
                <TeamRoster members={champ.team} />
              </>
            ) : (
              <div className="text-xs text-muted-foreground italic text-center py-3">
                {isOngoing
                  ? "El torneo aún está en curso. ¡Pronto conoceremos al equipo campeón!"
                  : "Equipo campeón pendiente de añadir."}
              </div>
            )}
            {champ.runnerUp && (
              <div className="mt-6 border-t border-gold/20 pt-5">
                <TeamPasteList
                  heading={`EQUIPOS DEL SUBCAMPEÓN · ${champ.runnerUp.handle}`}
                  teams={champ.runnerUp.teams}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
