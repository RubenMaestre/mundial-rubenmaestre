"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { FECHA_INICIO_TORNEO } from "@/lib/torneo";

function formatearHoraEspana(fecha: Date): string {
  return fecha.toLocaleTimeString("es-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatearCuentaAtras(objetivo: Date, ahora: Date): string {
  const diff = objetivo.getTime() - ahora.getTime();
  if (diff <= 0) return "00:00:00";
  const dias = Math.floor(diff / 86400000);
  const horas = Math.floor((diff % 86400000) / 3600000);
  const minutos = Math.floor((diff % 3600000) / 60000);
  const segundos = Math.floor((diff % 60000) / 1000);
  if (dias > 0) {
    return `${dias}d ${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
  }
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
}

export default function FranjaComando() {
  const t = useTranslations("Cabecera.franja");
  const locale = useLocale();
  const otroLocale = locale === "es" ? "en" : "es";
  const [ahora, setAhora] = useState<Date | null>(null);

  useEffect(() => {
    setAhora(new Date());
    const id = window.setInterval(() => setAhora(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const cuentaAtras =
    ahora && ahora < FECHA_INICIO_TORNEO
      ? formatearCuentaAtras(FECHA_INICIO_TORNEO, ahora)
      : null;

  return (
    <div className="border-b border-white/5 bg-mundial-fondo-sec/90 text-xs text-slate-400">
      <div className="mx-auto flex h-9 max-w-[1440px] items-center justify-between gap-4 px-6 md:h-10 md:px-10">
        <p className="truncate font-light md:hidden">{t("contexto_corto")}</p>
        <p className="hidden truncate font-light md:block">
          {t("contexto", {
            selecciones: 48,
            partidos: 104,
            sedes: 16,
          })}
        </p>
        <div className="flex shrink-0 items-center gap-3 font-light">
          {cuentaAtras ? (
            <span className="hidden text-mundial-cyan/90 md:inline">
              {t("cuenta_atras")} {cuentaAtras}
            </span>
          ) : null}
          <span
            className="hidden tabular-nums text-slate-300 md:inline"
            suppressHydrationWarning
          >
            {ahora ? formatearHoraEspana(ahora) : "—:—:—"}{" "}
            <span className="text-slate-500">ES</span>
          </span>
          <span className="hidden text-slate-600 md:inline">·</span>
          <Link
            href="/"
            locale={otroLocale}
            className="uppercase tracking-wide text-slate-300 transition hover:text-mundial-acento"
          >
            {otroLocale}
          </Link>
        </div>
      </div>
    </div>
  );
}
