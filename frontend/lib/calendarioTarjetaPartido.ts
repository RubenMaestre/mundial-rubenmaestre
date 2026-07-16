import type { PartidoLista } from "@/lib/api";

const FASES_ELIMINATORIA = [
  "dieciseisavos",
  "octavos",
  "cuartos",
  "semifinal",
  "tercer_puesto",
  "final",
] as const;

/**
 * Texto de fase para la primera línea centrada de la tarjeta de partido.
 * ``traducir`` debe ser ``getTranslations("Calendario")`` (claves ``tarjeta.*`` y ``fases.*``).
 */
export function etiquetaFaseCabeceraDesdePartido(
  partido: Pick<PartidoLista, "fase" | "fase_etiqueta">,
  traducir: (key: string) => string,
): string {
  if (partido.fase === "grupos") return traducir("tarjeta.cabecera_fase_grupos");
  if ((FASES_ELIMINATORIA as readonly string[]).includes(partido.fase)) {
    return traducir(`fases.${partido.fase}`);
  }
  return partido.fase_etiqueta;
}
