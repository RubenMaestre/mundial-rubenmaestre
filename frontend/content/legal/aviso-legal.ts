import type { LegalDocument } from "./types";

const EMAIL = "contact@rumaza.io";

export const avisoLegal: Record<"es" | "en", LegalDocument> = {
  es: {
    titulo: "Aviso legal",
    fechaActualizacion: "Última actualización: 11 de febrero de 2026",
    bloques: [
      {
        titulo: "1. Identificación de la empresa",
        parrafos: [
          "En cumplimiento del deber de información establecido en la normativa aplicable, se informa de que este sitio web es titularidad de:",
          "RUMAZA DIGITAL LLC, compañía de responsabilidad limitada constituida conforme a las leyes del Estado de Wyoming, Estados Unidos.",
          "Dirección registrada: 30 N Gould St Ste N, Sheridan, WY 82801, United States.",
          `Correo electrónico de contacto: ${EMAIL}`,
        ],
      },
      {
        titulo: "2. Objeto del sitio",
        parrafos: [
          "Este sitio (Mundial 2026 Data Room) es un proyecto informativo y visual para seguir el torneo: calendario, sedes, selecciones, clasificaciones, eliminatorias y datos relacionados.",
          "No está afiliado a la FIFA ni a ninguna organización oficial del Mundial. Los contenidos tienen carácter divulgativo y de referencia; no constituyen asesoramiento profesional ni certificación oficial.",
        ],
      },
      {
        titulo: "3. Condiciones de uso",
        parrafos: [
          "El acceso y uso del sitio atribuye la condición de usuario e implica la aceptación de este aviso legal.",
          "El usuario se compromete a un uso lícito del sitio y de sus contenidos, conforme a la legislación vigente, la buena fe y el orden público.",
          "Queda prohibido utilizar el sitio con fines ilícitos, intentar acceder a sistemas o datos restringidos sin autorización, reproducir o explotar contenidos sin permiso cuando corresponda, o introducir virus o elementos que dañen sistemas informáticos.",
        ],
      },
      {
        titulo: "4. Propiedad intelectual e industrial",
        parrafos: [
          "Los contenidos del sitio (textos, diseños, estructura, código y elementos gráficos, en la medida en que proceda) son titularidad de RUMAZA DIGITAL LLC o se utilizan con la licencia o autorización correspondiente.",
          "La reproducción, distribución o transformación no autorizada de los contenidos puede estar limitada por la ley aplicable.",
        ],
      },
      {
        titulo: "5. Exención de responsabilidad",
        parrafos: [
          "Los datos deportivos, fechas y cruces se ofrecen con fines informativos. Pueden existir errores u omisiones; no se garantiza la coincidencia con la información oficial en todo momento.",
          "RUMAZA DIGITAL LLC no se hace responsable del uso que los usuarios hagan de la información, ni de daños derivados de fallos técnicos, interrupciones del servicio o causas ajenas al control razonable de la empresa.",
          "Los enlaces a sitios de terceros se ofrecen como referencia; RUMAZA DIGITAL LLC no controla ni responde por sus contenidos o políticas.",
        ],
      },
      {
        titulo: "6. Protección de datos",
        parrafos: [
          "El tratamiento de datos personales se describe en la Política de privacidad disponible en este sitio.",
        ],
      },
      {
        titulo: "7. Ley aplicable y jurisdicción",
        parrafos: [
          "Este aviso legal se rige por las leyes del Estado de Wyoming, Estados Unidos.",
          "Cuando el usuario tenga la condición de consumidor y resida en la Unión Europea, conservará los derechos reconocidos por la normativa imperativa que le resulte aplicable.",
          "Las controversias se someterán a los tribunales competentes según la ley aplicable.",
        ],
      },
    ],
  },
  en: {
    titulo: "Legal notice",
    fechaActualizacion: "Last updated: February 11, 2026",
    bloques: [
      {
        titulo: "1. Company identification",
        parrafos: [
          "In compliance with applicable information duties, this website is owned by:",
          "RUMAZA DIGITAL LLC, a limited liability company organized under the laws of the State of Wyoming, United States.",
          "Registered address: 30 N Gould St Ste N, Sheridan, WY 82801, United States.",
          `Contact email: ${EMAIL}`,
        ],
      },
      {
        titulo: "2. Purpose of the site",
        parrafos: [
          "This site (World Cup 2026 Data Room) is an informational and visual project to follow the tournament: schedule, venues, teams, standings, knockout bracket and related data.",
          "It is not affiliated with FIFA or any official World Cup organization. Content is for reference only and does not constitute professional advice or official certification.",
        ],
      },
      {
        titulo: "3. Terms of use",
        parrafos: [
          "Access and use of the site makes you a user and implies acceptance of this legal notice.",
          "You agree to use the site and its content lawfully, in good faith and in line with applicable law and public order.",
          "You must not use the site for unlawful purposes, attempt unauthorized access to restricted systems or data, reproduce or exploit content without permission where required, or introduce malware or harmful elements.",
        ],
      },
      {
        titulo: "4. Intellectual and industrial property",
        parrafos: [
          "Site content (texts, design, structure, code and graphic elements, as applicable) is owned by RUMAZA DIGITAL LLC or used under the relevant licence or permission.",
          "Unauthorized reproduction, distribution or transformation of content may be restricted by applicable law.",
        ],
      },
      {
        titulo: "5. Disclaimer",
        parrafos: [
          "Sports data, dates and matchups are provided for information only. Errors or omissions may occur; alignment with official sources at all times is not guaranteed.",
          "RUMAZA DIGITAL LLC is not liable for how users rely on the information, nor for damages from technical failures, service interruptions or causes beyond reasonable control.",
          "Links to third-party sites are for reference only; RUMAZA DIGITAL LLC does not control and is not responsible for their content or policies.",
        ],
      },
      {
        titulo: "6. Data protection",
        parrafos: [
          "Processing of personal data is described in the Privacy Policy available on this site.",
        ],
      },
      {
        titulo: "7. Applicable law and jurisdiction",
        parrafos: [
          "This legal notice is governed by the laws of the State of Wyoming, United States.",
          "Where you are a consumer resident in the European Union, mandatory consumer protection rules that apply to you remain unaffected.",
          "Disputes shall be submitted to the competent courts in accordance with applicable law.",
        ],
      },
    ],
  },
};
