export type LocaleLegal = "es" | "en";

export function localeLegal(locale: string): LocaleLegal {
  return locale === "en" ? "en" : "es";
}
