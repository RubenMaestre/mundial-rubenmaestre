import type { LegalDocument } from "./types";

const EMAIL = "contact@rumaza.io";

export const cookies: Record<"es" | "en", LegalDocument> = {
  es: {
    titulo: "Política de cookies",
    fechaActualizacion: "Última actualización: 11 de febrero de 2026",
    bloques: [
      {
        titulo: "1. ¿Qué son las cookies?",
        parrafos: [
          "Las cookies son pequeños archivos de texto que el navegador almacena en el dispositivo del usuario al visitar un sitio web. Sirven para el funcionamiento técnico, mejorar la experiencia de navegación o, en su caso, obtener información estadística o publicitaria.",
        ],
      },
      {
        titulo: "2. Tipos de cookies en este sitio",
        parrafos: [
          "a) Cookies técnicas (necesarias): permiten la navegación básica, la seguridad del sitio y el correcto funcionamiento de las funciones esenciales. No requieren consentimiento previo según la normativa aplicable.",
          "b) Cookies de analítica o preferencias (no esenciales): solo se instalarán si en el futuro el sitio incorpora un mecanismo de consentimiento y el usuario las acepta expresamente. En la versión actual del sitio, la prioridad es minimizar el uso de cookies no necesarias.",
          "c) Cookies de terceros enlazados: si el sitio enlaza a servicios externos, esos servicios pueden usar sus propias cookies; consulta sus políticas.",
        ],
      },
      {
        titulo: "3. Gestión del consentimiento",
        parrafos: [
          "Si se implementa un panel de cookies, el usuario podrá aceptar, rechazar o configurar las cookies no esenciales. Podrá modificar o retirar su consentimiento en cualquier momento según lo indicado en el propio sitio.",
        ],
      },
      {
        titulo: "4. Duración",
        parrafos: [
          "Las cookies pueden ser de sesión (se eliminan al cerrar el navegador) o persistentes (permanecen un tiempo determinado). La duración concreta depende del tipo de cookie y de la configuración del navegador.",
        ],
      },
      {
        titulo: "5. Desactivación en el navegador",
        parrafos: [
          "Puedes configurar tu navegador para bloquear o eliminar cookies. Bloquear cookies técnicas puede afectar al funcionamiento de algunas partes del sitio.",
        ],
      },
      {
        titulo: "6. Transferencias internacionales",
        parrafos: [
          "Si se utilizan herramientas de terceros con servidores fuera del Espacio Económico Europeo, las transferencias se realizarán con las salvaguardas previstas en la normativa de protección de datos aplicable.",
        ],
      },
      {
        titulo: "7. Cambios",
        parrafos: [
          "RUMAZA DIGITAL LLC puede modificar esta política para adaptarla a cambios normativos o técnicos. La versión vigente será la publicada en el sitio.",
          `Para cualquier consulta relacionada con cookies o privacidad: ${EMAIL}.`,
        ],
      },
    ],
  },
  en: {
    titulo: "Cookie policy",
    fechaActualizacion: "Last updated: February 11, 2026",
    bloques: [
      {
        titulo: "1. What are cookies?",
        parrafos: [
          "Cookies are small text files stored on your device when you visit a website. They support technical operation, improve browsing or, where used, collect statistical or advertising information.",
        ],
      },
      {
        titulo: "2. Types of cookies on this site",
        parrafos: [
          "a) Technical (necessary) cookies: enable basic browsing, site security and essential features. Under applicable law they do not require prior consent.",
          "b) Analytics or preference (non-essential) cookies: will only be installed if the site adds a consent mechanism and you expressly accept them. The current version of the site prioritises minimising non-essential cookies.",
          "c) Third-party services: if the site links to external services, those services may set their own cookies; see their policies.",
        ],
      },
      {
        titulo: "3. Consent management",
        parrafos: [
          "If a cookie banner or settings panel is added, you will be able to accept, reject or configure non-essential cookies and withdraw or change consent as described on the site.",
        ],
      },
      {
        titulo: "4. Retention",
        parrafos: [
          "Cookies may be session cookies (removed when you close the browser) or persistent (remain for a defined period). Duration depends on the cookie type and your browser settings.",
        ],
      },
      {
        titulo: "5. Browser controls",
        parrafos: [
          "You can configure your browser to block or delete cookies. Blocking technical cookies may affect how some parts of the site work.",
        ],
      },
      {
        titulo: "6. International transfers",
        parrafos: [
          "If third-party tools use servers outside the European Economic Area, transfers will follow safeguards required by applicable data protection law.",
        ],
      },
      {
        titulo: "7. Updates",
        parrafos: [
          "RUMAZA DIGITAL LLC may update this policy to reflect legal or technical changes. The current version is the one published on the site.",
          `For questions about cookies or privacy: ${EMAIL}.`,
        ],
      },
    ],
  },
};
