/** Partidos de eliminatorias aún sin rivales definidos (carga desde calendario oficial). */
export function esPartidoCalendarioPlaceholder(partido: {
  seleccion_local_slug: string;
  seleccion_visitante_slug: string;
  notas?: string | null;
}): boolean {
  return (
    partido.seleccion_local_slug === "clasificado-pendiente" &&
    partido.seleccion_visitante_slug === "clasificado-pendiente" &&
    Boolean(partido.notas?.trim())
  );
}
