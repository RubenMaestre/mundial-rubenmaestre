import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const solicitado = await requestLocale;
  const locale = hasLocale(routing.locales, solicitado)
    ? solicitado
    : routing.defaultLocale;

  const mensajes =
    locale === "es"
      ? (await import("./messages/es.json")).default
      : (await import("./messages/en.json")).default;

  return {
    locale,
    messages: mensajes,
  };
});
