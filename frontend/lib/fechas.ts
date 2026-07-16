const ZONA_ESPANA = "Europe/Madrid";

function esLocale(locale: string): boolean {
  return locale.toLowerCase().startsWith("es");
}

/** Sufijo de hora tipo «21:00h.» (solo locales españoles). */
function sufijoHoraLocale(locale: string): string {
  return esLocale(locale) ? "h." : "";
}

export function fechaHoyIso(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: ZONA_ESPANA });
}

export function formatearDiaCalendario(
  iso: string | null,
  locale: string,
): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  return fecha.toLocaleDateString(locale === "es" ? "es-ES" : "en-GB", {
    timeZone: ZONA_ESPANA,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatearHora(
  iso: string | null,
  locale: string,
): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  const base = fecha.toLocaleTimeString(esLocale(locale) ? "es-ES" : "en-GB", {
    timeZone: ZONA_ESPANA,
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${base}${sufijoHoraLocale(locale)}`;
}

/** Fecha numérica tipo 11/06/2026 (hora de España). */
export function formatearFechaNumericaEspana(
  iso: string | null,
  locale: string,
): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  return fecha.toLocaleDateString(locale === "es" ? "es-ES" : "en-GB", {
    timeZone: ZONA_ESPANA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Día de la semana corto + hora, p. ej. «jue 21:00h.» (España, locale es). */
export function formatearDiaSemanaCortoYHora(
  iso: string | null,
  locale: string,
): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  const loc = esLocale(locale) ? "es-ES" : "en-GB";
  let dia = fecha.toLocaleDateString(loc, {
    timeZone: ZONA_ESPANA,
    weekday: "short",
  });
  dia = dia.replace(/\.$/, "").trim();
  if (dia.length > 0) {
    dia = dia.charAt(0).toLocaleUpperCase(loc) + dia.slice(1);
  }
  const hora = fecha.toLocaleTimeString(loc, {
    timeZone: ZONA_ESPANA,
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dia} ${hora}${sufijoHoraLocale(locale)}`;
}

export function claveDia(iso: string | null): string {
  if (!iso) return "sin-fecha";
  const fecha = new Date(iso);
  return fecha.toLocaleDateString("sv-SE", { timeZone: ZONA_ESPANA });
}

/** True si el pitido inicial aún no ha llegado (comparación con el reloj del cliente). */
export function kickoffEsEstrictamenteFuturo(iso: string | null): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() > Date.now();
}

/** Reloj local en una zona IANA (mismo instante UTC que `iso`). */
export function formatearHoraEnZona(
  iso: string | null,
  timeZone: string,
  locale: string,
): string | null {
  if (!iso || !timeZone?.trim()) return null;
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return null;
  try {
    const base = fecha.toLocaleTimeString(esLocale(locale) ? "es-ES" : "en-GB", {
      timeZone: timeZone.trim(),
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${base}${sufijoHoraLocale(locale)}`;
  } catch {
    return null;
  }
}

function parsearGmtLongOffsetAMinutos(gmtLabel: string): number | null {
  const m = gmtLabel.trim().match(/^GMT([+-])(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const signo = m[1] === "+" ? 1 : -1;
  const h = parseInt(m[2], 10);
  const min = parseInt(m[3], 10);
  return signo * (h * 60 + min);
}

/** Offset de la zona respecto a UTC en el instante dado (minutos; este de Greenwich). */
export function offsetUtcMinutosEnZona(timeZone: string, instant: Date): number | null {
  const tz = timeZone?.trim();
  if (!tz) return null;
  try {
    const etiqueta = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "longOffset",
    })
      .formatToParts(instant)
      .find((p) => p.type === "timeZoneName")?.value;
    if (!etiqueta) return null;
    return parsearGmtLongOffsetAMinutos(etiqueta);
  } catch {
    return null;
  }
}

/**
 * Diferencia en minutos: offset(Madrid) − offset(sede).
 * Positivo: en la sede el reloj va por detrás del de España peninsular.
 */
export function diferenciaMinutosMadridMenosSede(
  iso: string,
  zonaSede: string,
): number | null {
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) return null;
  const madrid = offsetUtcMinutosEnZona(ZONA_ESPANA, instante);
  const sede = offsetUtcMinutosEnZona(zonaSede, instante);
  if (madrid === null || sede === null) return null;
  return madrid - sede;
}

function formatoDeltaHorasMinutos(totalMinutosAbs: number, locale: string): string {
  const h = Math.floor(totalMinutosAbs / 60);
  const min = Math.round(totalMinutosAbs % 60);
  if (min === 0) return `${h} h`;
  return locale === "es" ? `${h} h ${min} min` : `${h} h ${min} min`;
}

/**
 * Texto listo para mostrar: cómo va la sede respecto a España (península),
 * usando el mismo instante del partido (respeta CEST/CET y DST de la sede).
 */
export function textoDeltaVsMadrid(
  iso: string | null,
  zonaSede: string | null,
  locale: string,
  msgs: { igual: string; menos: string; mas: string },
): string | null {
  if (!iso || !zonaSede?.trim()) return null;
  const z = zonaSede.trim();
  if (z === ZONA_ESPANA) return msgs.igual;
  const diff = diferenciaMinutosMadridMenosSede(iso, z);
  if (diff === null) return null;
  if (Math.abs(diff) < 1) return msgs.igual;
  const abs = Math.abs(diff);
  const t = formatoDeltaHorasMinutos(abs, locale);
  if (diff > 0) return msgs.menos.replace("{t}", t);
  return msgs.mas.replace("{t}", t);
}

export function agruparPartidosPorDia<T extends { fecha_hora_espana: string | null }>(
  partidos: T[],
): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const p of partidos) {
    const clave = claveDia(p.fecha_hora_espana);
    const lista = mapa.get(clave) ?? [];
    lista.push(p);
    mapa.set(clave, lista);
  }
  return new Map(
    [...mapa.entries()].sort(([a], [b]) => {
      if (a === "sin-fecha") return 1;
      if (b === "sin-fecha") return -1;
      return a.localeCompare(b);
    }),
  );
}
