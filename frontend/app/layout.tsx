import type { Metadata } from "next";
import "./globals.css";

const urlSitio =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
  "https://mundial.rubenmaestre.com";

/** Textos por defecto (ES) para Open Graph, Twitter/X y LinkedIn. */
const ogTitulo =
  "Mundial 2026 Data Room — Sala de datos y centro de mando del torneo";
const ogDescripcion =
  "Proyecto web profesional sobre la Copa Mundial FIFA 2026: calendario oficial, grupos y clasificaciones, cuadro eliminatorio alineado con el esquema FIFA, sedes en 16 ciudades de Canadá, Estados Unidos y México, ficha de partidos con contexto y una capa de estadísticas pensada para análisis y seguimiento del torneo. 48 selecciones, 104 partidos, del 11 de junio al 19 de julio de 2026.";

export const metadata: Metadata = {
  metadataBase: new URL(urlSitio),
  title: {
    default: "Mundial 2026 Data Room — Calendario, clasificaciones y estadísticas",
    template: "%s — Mundial 2026 Data Room",
  },
  description: ogDescripcion,
  applicationName: "Mundial 2026 Data Room",
  keywords: [
    "Mundial 2026",
    "Copa Mundial 2026",
    "FIFA 2026",
    "Data Room",
    "calendario Mundial 2026",
    "clasificaciones",
    "eliminatorias",
    "cuadro FIFA",
    "sedes Mundial 2026",
    "estadísticas fútbol",
    "48 selecciones",
    "Canadá Estados Unidos México",
  ],
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "/es",
    siteName: "Mundial 2026 Data Room",
    title: ogTitulo,
    description: ogDescripcion,
    images: [
      {
        url: "/logo/card_og_mundial.png",
        width: 1536,
        height: 1024,
        alt: "Mundial 2026 Data Room: mapa de sedes, fechas del torneo (11 jun – 19 jul 2026) y accesos a calendario, clasificaciones, sedes y estadísticas.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitulo,
    description:
      "Calendario oficial, clasificaciones, eliminatorias, sedes y estadísticas del Mundial 2026 (48 equipos, 104 partidos). Experiencia tipo data room en español.",
    images: ["/logo/card_og_mundial.png"],
  },
  alternates: {
    canonical: "/es",
    languages: {
      es: "/es",
      en: "/en",
    },
  },
};

export default function RaizLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans">
        {children}
      </body>
    </html>
  );
}
