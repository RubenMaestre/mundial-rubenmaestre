import type { SedeLista } from "@/lib/api";

/**
 * Elige otras sedes distintas a `slugExcluir`. Orden pseudoaleatorio estable por sede
 * (semilla = slug actual) para SSR y caché coherentes.
 */
export function elegirSedesSugeridas(
  sedes: SedeLista[],
  slugExcluir: string,
  cantidad = 6,
): SedeLista[] {
  const otras = sedes.filter((s) => s.slug !== slugExcluir);
  if (otras.length === 0) return [];

  let seed = 2166136261;
  for (let i = 0; i < slugExcluir.length; i++) {
    seed ^= slugExcluir.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const arr = [...otras];
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j]!;
    arr[j] = tmp!;
  }

  const n = Math.min(cantidad, arr.length);
  return arr.slice(0, n);
}
