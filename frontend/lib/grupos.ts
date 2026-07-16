/** Letra del grupo a partir del slug `grupo-a` → A */
export function letraGrupo(slug: string): string {
  const parte = slug.replace(/^grupo-/i, "");
  return parte.toUpperCase();
}
