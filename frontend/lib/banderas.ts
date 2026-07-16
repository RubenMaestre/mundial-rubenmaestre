/** Emoji de bandera a partir de código ISO-2; fallback si no aplica. */
export function emojiBandera(codigoIso: string | null | undefined): string {
  if (!codigoIso) return "🏳️";
  const iso = codigoIso.trim().toUpperCase();
  // gb-eng, gb-sct → emoji no aplica bien; el caller usará imagen
  if (iso.length !== 2 || !/^[A-Z]{2}$/.test(iso)) {
    return "🏳️";
  }
  const puntos = [...iso].map((letra) => 127397 + letra.charCodeAt(0));
  return String.fromCodePoint(...puntos);
}

const BASE_BANDERAS = "/media/flags";

/**
 * Ruta pública de bandera local (48 selecciones Mundial 2026).
 * `codigo_iso` debe coincidir con el nombre del PNG sin extensión (ej. `es`, `gb-eng`).
 */
export function urlBanderaLocal(codigoIso: string | null | undefined): string | null {
  if (!codigoIso?.trim()) return null;
  const codigo = codigoIso.trim().toLowerCase();
  return `${BASE_BANDERAS}/${codigo}.png`;
}

/**
 * Ruta de bandera para <img>: siempre prioriza PNG local en /media/flags/
 * (la URL de la API apunta al mismo path; nginx sirve desde frontend/public).
 */
export function srcBanderaSeleccion(
  codigoIso: string | null | undefined,
  banderaApi?: string | null,
): string | null {
  return urlBanderaLocal(codigoIso) || banderaApi?.trim() || null;
}
