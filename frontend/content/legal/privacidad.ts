import type { LegalDocument } from "./types";

const EMAIL = "contact@rumaza.io";

export const privacidad: Record<"es" | "en", LegalDocument> = {
  es: {
    titulo: "Política de privacidad",
    fechaActualizacion: "Última actualización: 11 de febrero de 2026",
    bloques: [
      {
        titulo: "1. Responsable del tratamiento",
        parrafos: [
          "El responsable del tratamiento de los datos personales recogidos a través de este sitio es:",
          "RUMAZA DIGITAL LLC. Dirección registrada: 30 N Gould St Ste N, Sheridan, WY 82801, United States.",
          `Correo electrónico de contacto: ${EMAIL}`,
          "RUMAZA DIGITAL LLC es una sociedad de responsabilidad limitada constituida conforme a las leyes del Estado de Wyoming (Estados Unidos).",
        ],
      },
      {
        titulo: "2. Normativa aplicable",
        parrafos: [
          "Esta política regula el tratamiento de datos personales realizado a través de este sitio.",
          "Cuando el usuario resida en la Unión Europea, el tratamiento se ajustará, en su caso, al Reglamento (UE) 2016/679 (RGPD) y a la normativa de protección de datos que resulte aplicable.",
        ],
      },
      {
        titulo: "3. Datos que podemos tratar",
        parrafos: [
          "Datos de identificación y contacto si nos escribes (por ejemplo, nombre o dirección de correo que incluyas en el mensaje).",
          "Datos técnicos derivados de la navegación (por ejemplo, dirección IP, tipo de navegador o dispositivo, registros básicos del servidor) y cookies según se describe en la Política de cookies.",
          "Este sitio no gestiona, en la versión actual, registro de usuarios, tienda en línea ni pagos; si en el futuro se incorporaran funcionalidades adicionales, esta política se actualizará.",
        ],
      },
      {
        titulo: "4. Finalidades del tratamiento",
        parrafos: [
          "Atender solicitudes de contacto o consultas enviadas al correo indicado.",
          "Garantizar el funcionamiento, la seguridad y la mejora técnica del sitio.",
          "Cumplir obligaciones legales que resulten aplicables.",
          "Cuando exista base legal, analizar de forma agregada el uso del sitio mediante herramientas de analítica (solo si se activan cookies no esenciales y el usuario las acepta).",
        ],
      },
      {
        titulo: "5. Base legal",
        parrafos: [
          "El interés legítimo en mantener y asegurar el sitio web.",
          "El consentimiento del usuario cuando corresponda (p. ej., cookies no esenciales o comunicaciones opcionales).",
          "La ejecución de medidas precontractuales o la relación que surja si nos contactas.",
          "El cumplimiento de obligaciones legales.",
        ],
      },
      {
        titulo: "6. Conservación",
        parrafos: [
          "Los datos se conservarán el tiempo necesario para cumplir las finalidades descritas y las obligaciones legales aplicables (por ejemplo, en mensajes de contacto, el plazo razonable para dar respuesta y el eventual archivo interno).",
        ],
      },
      {
        titulo: "7. Encargados y proveedores",
        parrafos: [
          "Podemos utilizar proveedores de alojamiento, infraestructura o servicios técnicos que traten datos en nuestro nombre y bajo nuestras instrucciones (encargados del tratamiento), con las garantías exigidas por la normativa aplicable.",
          "Si algún proveedor se encuentra fuera del Espacio Económico Europeo, se aplicarán las salvaguardas previstas en la normativa (por ejemplo, cláusulas contractuales tipo u otros mecanismos válidos).",
        ],
      },
      {
        titulo: "8. Derechos de las personas interesadas",
        parrafos: [
          "Si te encuentras en la Unión Europea (y en la medida en que la normativa te lo reconozca), puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad cuando proceda.",
          `Para ejercer tus derechos puedes escribir a ${EMAIL}. También puedes presentar una reclamación ante la autoridad de control de tu país de residencia.`,
        ],
      },
      {
        titulo: "9. Seguridad",
        parrafos: [
          "RUMAZA DIGITAL LLC adopta medidas técnicas y organizativas razonables para proteger los datos. Ningún sistema es completamente invulnerable.",
        ],
      },
      {
        titulo: "10. Cambios en esta política",
        parrafos: [
          "Podemos modificar esta política para adaptarla a cambios legales o en el sitio. La versión vigente será la publicada en esta página con la fecha de actualización indicada.",
        ],
      },
    ],
  },
  en: {
    titulo: "Privacy policy",
    fechaActualizacion: "Last updated: February 11, 2026",
    bloques: [
      {
        titulo: "1. Data controller",
        parrafos: [
          "The controller of personal data collected through this website is:",
          "RUMAZA DIGITAL LLC. Registered address: 30 N Gould St Ste N, Sheridan, WY 82801, United States.",
          `Contact email: ${EMAIL}`,
          "RUMAZA DIGITAL LLC is a limited liability company incorporated under the laws of the State of Wyoming (United States).",
        ],
      },
      {
        titulo: "2. Applicable regulations",
        parrafos: [
          "This policy governs personal data processing carried out through this site.",
          "Where you reside in the European Union, processing will comply, as applicable, with Regulation (EU) 2016/679 (GDPR) and other applicable data protection laws.",
        ],
      },
      {
        titulo: "3. Categories of data we may process",
        parrafos: [
          "Identification and contact data if you email us (for example, name or email address you include in your message).",
          "Technical data from browsing (for example, IP address, browser or device type, basic server logs) and cookies as described in the Cookie Policy.",
          "The current version of the site does not operate user accounts, an online store or payments; if additional features are added in the future, this policy will be updated.",
        ],
      },
      {
        titulo: "4. Purposes of processing",
        parrafos: [
          "Respond to contact or information requests sent to the email address provided.",
          "Ensure operation, security and technical improvement of the site.",
          "Comply with applicable legal obligations.",
          "Where there is a legal basis, analyse site usage in aggregate through analytics tools (only if non-essential cookies are enabled and you consent).",
        ],
      },
      {
        titulo: "5. Legal bases",
        parrafos: [
          "Legitimate interests in operating and securing the website.",
          "Your consent where required (for example, non-essential cookies or optional communications).",
          "Pre-contractual steps or the relationship arising if you contact us.",
          "Compliance with legal obligations.",
        ],
      },
      {
        titulo: "6. Retention",
        parrafos: [
          "Data will be kept for as long as necessary to fulfil the purposes described and applicable legal obligations (for contact messages, a reasonable period to respond and any internal record-keeping).",
        ],
      },
      {
        titulo: "7. Processors and service providers",
        parrafos: [
          "We may use hosting, infrastructure or technical providers that process data on our behalf and under our instructions (processors), with safeguards required by applicable law.",
          "If a provider is located outside the European Economic Area, appropriate safeguards under applicable law will apply (for example, standard contractual clauses or other valid mechanisms).",
        ],
      },
      {
        titulo: "8. Your rights",
        parrafos: [
          "If you are in the European Union (and to the extent the law grants them), you may exercise rights of access, rectification, erasure, objection, restriction of processing and data portability where applicable.",
          `To exercise your rights, email ${EMAIL}. You may also lodge a complaint with the supervisory authority in your country of residence.`,
        ],
      },
      {
        titulo: "9. Security",
        parrafos: [
          "RUMAZA DIGITAL LLC implements reasonable technical and organisational measures to protect personal data. No system is completely secure.",
        ],
      },
      {
        titulo: "10. Changes to this policy",
        parrafos: [
          "We may update this policy to reflect legal or site changes. The current version is the one published on this page with the updated date shown.",
        ],
      },
    ],
  },
};
