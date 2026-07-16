"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useCallback, useTransition } from "react";

import type { GrupoLista, SeleccionLista } from "@/lib/api";
import { fechaHoyIso } from "@/lib/fechas";

export type FiltrosCalendarioUrl = {
  fecha?: string;
  grupo?: string;
  seleccion?: string;
  espana?: string;
  estado?: string;
  fase?: string;
  proximos?: string;
};

type Props = {
  filtrosActuales: FiltrosCalendarioUrl;
  grupos: GrupoLista[];
  selecciones: SeleccionLista[];
};

const FASES = [
  "grupos",
  "dieciseisavos",
  "octavos",
  "cuartos",
  "semifinal",
  "tercer_puesto",
  "final",
] as const;

export default function FiltrosCalendario({
  filtrosActuales,
  grupos,
  selecciones,
}: Props) {
  const t = useTranslations("Calendario");
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();

  const aplicar = useCallback(
    (nuevos: FiltrosCalendarioUrl) => {
      const params = new URLSearchParams();
      const merged = { ...filtrosActuales, ...nuevos };
      Object.entries(merged).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const q = params.toString();
      startTransition(() => {
        router.push(q ? `${pathname}?${q}` : pathname);
      });
    },
    [filtrosActuales, pathname, router],
  );

  const limpiar = () => {
    startTransition(() => router.push(pathname));
  };

  const chipActivo = (clave: keyof FiltrosCalendarioUrl, valor?: string) => {
    if (!valor) return !Object.values(filtrosActuales).some(Boolean);
    return filtrosActuales[clave] === valor;
  };

  const claseChip = (activo: boolean) =>
    `rounded-lg border px-3 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
      activo
        ? "border-mundial-acento/50 bg-mundial-acento/15 text-white"
        : "border-white/10 bg-mundial-fondo-sec/50 text-slate-400 hover:border-white/20 hover:text-slate-200"
    }`;

  return (
    <div
      className={`space-y-4 ${pendiente ? "opacity-70" : ""}`}
      aria-busy={pendiente}
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={claseChip(
            !Object.values(filtrosActuales).some(Boolean),
          )}
          onClick={limpiar}
        >
          {t("filtros.todos")}
        </button>
        <button
          type="button"
          className={claseChip(chipActivo("espana", "true"))}
          onClick={() =>
            aplicar({
              fecha: undefined,
              grupo: undefined,
              seleccion: undefined,
              estado: undefined,
              fase: undefined,
              proximos: undefined,
              espana: filtrosActuales.espana === "true" ? undefined : "true",
            })
          }
        >
          {t("filtros.espana")}
        </button>
        <button
          type="button"
          className={claseChip(
            chipActivo("fecha", fechaHoyIso()) && !filtrosActuales.proximos,
          )}
          onClick={() =>
            aplicar({
              fecha: fechaHoyIso(),
              proximos: undefined,
              espana: undefined,
            })
          }
        >
          {t("filtros.hoy")}
        </button>
        <button
          type="button"
          className={claseChip(chipActivo("proximos", "true"))}
          onClick={() =>
            aplicar({
              proximos: "true",
              fecha: undefined,
              espana: undefined,
            })
          }
        >
          {t("filtros.proximos")}
        </button>
        <button
          type="button"
          className={claseChip(chipActivo("estado", "en_directo"))}
          onClick={() =>
            aplicar({
              estado:
                filtrosActuales.estado === "en_directo"
                  ? undefined
                  : "en_directo",
              proximos: undefined,
            })
          }
        >
          {t("filtros.en_directo")}
        </button>
      </div>

      <div className="tarjeta-mundial grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {t("filtros.fecha")}
          </span>
          <input
            type="date"
            className="rounded-lg border border-white/10 bg-mundial-fondo px-3 py-2 text-sm text-slate-200"
            value={filtrosActuales.fecha ?? ""}
            onChange={(e) =>
              aplicar({
                fecha: e.target.value || undefined,
                proximos: undefined,
              })
            }
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {t("filtros.grupo")}
          </span>
          <select
            className="rounded-lg border border-white/10 bg-mundial-fondo px-3 py-2 text-sm text-slate-200"
            value={filtrosActuales.grupo ?? ""}
            onChange={(e) =>
              aplicar({ grupo: e.target.value || undefined })
            }
          >
            <option value="">{t("filtros.todos_grupos")}</option>
            {grupos.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {t("filtros.seleccion")}
          </span>
          <select
            className="rounded-lg border border-white/10 bg-mundial-fondo px-3 py-2 text-sm text-slate-200"
            value={filtrosActuales.seleccion ?? ""}
            onChange={(e) =>
              aplicar({ seleccion: e.target.value || undefined })
            }
          >
            <option value="">{t("filtros.todas_selecciones")}</option>
            {selecciones.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {t("filtros.fase")}
          </span>
          <select
            className="rounded-lg border border-white/10 bg-mundial-fondo px-3 py-2 text-sm text-slate-200"
            value={filtrosActuales.fase ?? ""}
            onChange={(e) =>
              aplicar({ fase: e.target.value || undefined })
            }
          >
            <option value="">{t("filtros.todas_fases")}</option>
            {FASES.map((f) => (
              <option key={f} value={f}>
                {t(`fases.${f}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {Object.values(filtrosActuales).some(Boolean) ? (
        <button
          type="button"
          onClick={limpiar}
          className="text-xs font-light text-mundial-cyan hover:text-mundial-acento"
        >
          {t("filtros.limpiar")}
        </button>
      ) : null}
    </div>
  );
}
