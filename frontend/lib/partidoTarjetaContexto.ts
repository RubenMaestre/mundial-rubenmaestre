/** Etiqueta superior tipo ticker (jornada · grupo o fase). */

export function etiquetaContextoSuperiorPartido(partido: {
  jornada_etiqueta?: string | null;
  grupo_nombre?: string | null;
  fase_etiqueta: string;
}): string {
  const j = partido.jornada_etiqueta?.trim();
  const g = partido.grupo_nombre?.trim();
  if (j && g) {
    return `${j} · ${g.toLocaleUpperCase("es")}`;
  }
  if (j) {
    return j;
  }
  if (g) {
    return g.toLocaleUpperCase("es");
  }
  return partido.fase_etiqueta;
}
