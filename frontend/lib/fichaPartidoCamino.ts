/** Orden de fases en el torneo (slugs API `Partido.fase`). */
const FASES_ORDEN = [
  "grupos",
  "dieciseisavos",
  "octavos",
  "cuartos",
  "semifinal",
  "tercer_puesto",
  "final",
] as const;

export type FaseCamino = (typeof FASES_ORDEN)[number];

function esFaseCamino(f: string): f is FaseCamino {
  return (FASES_ORDEN as readonly string[]).includes(f);
}

/**
 * Etiquetas para la escalera “camino al título” desde la fase actual del partido.
 * En fase de grupos, el primer peldaño es el nombre del grupo (p. ej. «Grupo C»).
 */
export function etiquetasCaminoAlTitulo(
  fase: string,
  etiquetaGrupo: string | null,
  tFase: (clave: FaseCamino) => string,
): string[] {
  if (!esFaseCamino(fase)) return [];
  const idx = FASES_ORDEN.indexOf(fase);
  if (idx < 0) return [];
  const slice = FASES_ORDEN.slice(idx);
  return slice.map((clave) => {
    if (clave === "grupos" && etiquetaGrupo) return etiquetaGrupo;
    return tFase(clave);
  });
}
