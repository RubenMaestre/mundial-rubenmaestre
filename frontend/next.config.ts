import fs from "fs";
import path from "path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

/**
 * Lee `.env` en la raíz del monorepo para builds (Mapbox u otras claves NEXT_PUBLIC_*).
 */
function aplicarEnvMonorepo(): void {
  const envRaiz = path.resolve(__dirname, "..", ".env");
  if (!fs.existsSync(envRaiz)) return;

  const quitarComillas = (v: string) => {
    const s = v.trim();
    if (
      (s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith("'") && s.endsWith("'"))
    ) {
      return s.slice(1, -1);
    }
    return s;
  };

  for (const linea of fs.readFileSync(envRaiz, "utf8").split("\n")) {
    const t = linea.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 1) continue;
    const clave = t.slice(0, i).trim();
    const valor = quitarComillas(t.slice(i + 1));
    if (!valor) continue;
    if (clave.startsWith("NEXT_PUBLIC_") && !process.env[clave]) {
      process.env[clave] = valor;
    }
    if (
      (clave === "INTERNAL_API_URL" ||
        clave === "API_PROXY_TARGET" ||
        clave === "NEXT_PUBLIC_SITE_URL") &&
      !process.env[clave]
    ) {
      process.env[clave] = valor;
    }
    if (clave === "TOKEN_MAPBOX" && !process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
      process.env.NEXT_PUBLIC_MAPBOX_TOKEN = valor;
    }
  }

  if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN && process.env.TOKEN_MAPBOX) {
    process.env.NEXT_PUBLIC_MAPBOX_TOKEN = process.env.TOKEN_MAPBOX;
  }
}

aplicarEnvMonorepo();

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    const destino = (
      process.env.API_PROXY_TARGET || "http://127.0.0.1:8031"
    ).replace(/\/$/, "");
    return [{ source: "/api/:path*", destination: `${destino}/api/:path*` }];
  },
};

export default withNextIntl(nextConfig);
