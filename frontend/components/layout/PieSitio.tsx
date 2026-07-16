import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { LOGO_MARCA_MUNDIAL } from "@/lib/logoMarca";

export default async function PieSitio() {
  const t = await getTranslations("Pie");

  const columnas = [
    {
      titulo: t("columnas.torneo"),
      enlaces: [
        { etiqueta: t("enlaces.calendario"), href: "/calendario" },
        { etiqueta: t("enlaces.grupos"), href: "/grupos" },
        { etiqueta: t("enlaces.clasificaciones"), href: "/clasificaciones" },
        { etiqueta: t("enlaces.eliminatorias"), href: "/eliminatorias" },
      ],
    },
    {
      titulo: t("columnas.explorar"),
      enlaces: [
        { etiqueta: t("enlaces.sedes"), href: "/sedes" },
        { etiqueta: t("enlaces.selecciones"), href: "/selecciones" },
        { etiqueta: t("enlaces.mapa"), href: "/sedes" },
      ],
    },
    {
      titulo: t("columnas.especial"),
      enlaces: [
        { etiqueta: t("enlaces.espana"), href: "/selecciones/espana" },
        { etiqueta: t("enlaces.proximos"), href: "/calendario" },
        { etiqueta: t("enlaces.data_room"), href: "/data-room" },
      ],
    },
  ] as const;

  return (
    <footer className="relative mt-auto border-t border-white/5 bg-mundial-fondo-sec">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% 100%, rgba(59,130,246,0.08), transparent)",
        }}
      />
      <div className="relative mx-auto max-w-[1440px] px-6 py-12 md:px-10 md:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="flex items-center gap-3">
              <Image
                src={LOGO_MARCA_MUNDIAL}
                alt=""
                width={120}
                height={40}
                className="h-8 w-auto opacity-90"
              />
            </div>
            <div>
              <p className="text-lg font-bold text-white">{t("marca")}</p>
              <p className="mt-1 text-sm font-medium text-mundial-cyan/90">
                {t("tagline")}
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                {t("descripcion")}
              </p>
            </div>
            <p className="text-sm text-slate-500">
              {t("autor")}{" "}
              <a
                href="https://rubenmaestre.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-mundial-cyan transition hover:text-mundial-acento"
              >
                rubenmaestre.com
              </a>
            </p>
          </div>

          {columnas.map((col) => (
            <div key={col.titulo}>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-300">
                {col.titulo}
              </p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.enlaces.map((e) => (
                  <li key={e.etiqueta + e.href}>
                    <Link
                      href={e.href}
                      className="text-sm text-slate-400 transition hover:text-mundial-acento"
                    >
                      {e.etiqueta}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        </div>

        <div className="mt-10 border-t border-white/5 pt-8">
          <p className="text-center text-xs leading-relaxed text-slate-500 md:text-left">
            {t("disclaimer")}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-400 md:justify-start">
            <Link href="/legal/aviso-legal" className="hover:text-mundial-acento">
              {t("legal.aviso")}
            </Link>
            <span className="text-slate-600">·</span>
            <Link href="/legal/privacidad" className="hover:text-mundial-acento">
              {t("legal.privacidad")}
            </Link>
            <span className="text-slate-600">·</span>
            <Link href="/legal/cookies" className="hover:text-mundial-acento">
              {t("legal.cookies")}
            </Link>
            <span className="text-slate-600">·</span>
            <Link href="/contacto" className="hover:text-mundial-acento">
              {t("legal.contacto")}
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-white/5 pt-6 text-[11px] leading-relaxed text-slate-600 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1 text-left">
            <p>
              Designed by{" "}
              <a
                href="https://www.rumaza.io"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-mundial-cyan transition hover:text-mundial-acento"
              >
                RUMAZA STUDIO
              </a>
            </p>
            <p>© 2026 RUMAZA DIGITAL LLC. All rights reserved.</p>
          </div>
          <p className="text-left sm:text-right sm:shrink-0">
            <span className="text-slate-500">RUMAZA DIGITAL LLC</span>
            {" · "}
            <span>Wyoming, USA</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
