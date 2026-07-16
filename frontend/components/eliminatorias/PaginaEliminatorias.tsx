"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import EstadoVacioCalendario from "@/components/calendario/EstadoVacioCalendario";
import ListaPartidosPorDia from "@/components/calendario/ListaPartidosPorDia";
import BracketCommandCenter from "@/components/eliminatorias/BracketCommandCenter";
import { usePathname, useRouter } from "@/i18n/navigation";
import { type PartidoLista, obtenerPartidosFresh } from "@/lib/api";
import { CRON_SYNC_PARTIDOS_MS } from "@/lib/refrescoDatosvivo";

const FASES_ELIMINATORIAS = [
  "dieciseisavos",
  "octavos",
  "cuartos",
  "semifinal",
  "tercer_puesto",
  "final",
] as const;

type FaseEliminatoria = (typeof FASES_ELIMINATORIAS)[number];

type Props = {
  locale: string;
  faseInicial: string;
};

export default function PaginaEliminatorias({
  locale,
  faseInicial,
}: Props) {
  const t = useTranslations("Eliminatorias");
  const tCal = useTranslations("Calendario.tarjeta");
  const tLista = useTranslations("Calendario.lista");
  const tCalendario = useTranslations("Calendario");
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();

  const faseValida = FASES_ELIMINATORIAS.includes(faseInicial as FaseEliminatoria)
    ? (faseInicial as FaseEliminatoria)
    : "dieciseisavos";

  const [fase, setFase] = useState<FaseEliminatoria>(faseValida);
  const [partidos, setPartidos] = useState<PartidoLista[] | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = () => {
      obtenerPartidosFresh({ fase }).then((lista) => {
        if (activo) setPartidos(lista ?? []);
      });
    };
    cargar();
    const id = window.setInterval(cargar, CRON_SYNC_PARTIDOS_MS);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, [fase]);

  const claseChip = (activo: boolean) =>
    `rounded-lg border px-3 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
      activo
        ? "border-mundial-acento/50 bg-mundial-acento/15 text-white"
        : "border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
    }`;

  return (
    <div className={`px-6 py-10 md:px-10 md:py-12 ${pendiente ? "opacity-70" : ""}`}>
      <header className="mb-8">
        <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
          {t("etiqueta")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
          {t("titulo")}
        </h1>
      </header>

      <div className="mb-8">
        <BracketCommandCenter locale={locale} />
      </div>

      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {FASES_ELIMINATORIAS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={fase === f}
            className={claseChip(fase === f)}
            onClick={() => {
              setFase(f);
              startTransition(() => {
                router.push(`${pathname}?fase=${f}`);
              });
            }}
          >
            {t(`fases.${f}`)}
          </button>
        ))}
      </div>

      <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-slate-400">
        {t("partidos.titulo", { fase: t(`fases.${fase}`) })}
      </h2>

      {partidos === null ? (
        <p className="text-sm text-slate-500">{t("cargando")}</p>
      ) : partidos.length === 0 ? (
        <EstadoVacioCalendario
          titulo={t("vacio.titulo")}
          mensaje={t("vacio.mensaje")}
        />
      ) : (
        <ListaPartidosPorDia
          partidos={partidos}
          locale={locale}
          etiquetas={{
            estadio: tCal("estadio"),
            tv: tCal("tv"),
            partidoAbiertoTve: tCal("partido_abierto_tve"),
            prefijoPartidoNumerado: tCal("prefijo_partido_numerado"),
            verPartido: tCal("ver_partido"),
            enDirecto: tCal("en_directo"),
            sinFecha: tLista("sin_fecha"),
            rtveLogoAlt: tCal("rtve_logo_alt"),
            previa: tCal("previa"),
            enJuego: tCal("en_juego"),
            minuto: tCal("minuto"),
            etiquetaProgramado: tCal("etiqueta_programado"),
            etiquetaFinalizado: tCal("etiqueta_finalizado"),
            traducirCalendario: (key) => tCalendario(key),
            contadorPartidosDia: (count) =>
              tLista("contador_partidos_dia", { count }),
          }}
        />
      )}
    </div>
  );
}
