"use client";

import { Menu, Search, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Link, usePathname } from "@/i18n/navigation";
import { LOGO_MARCA_MUNDIAL } from "@/lib/logoMarca";

const RUTAS_NAV = [
  { clave: "inicio", href: "/" },
  { clave: "calendario", href: "/calendario" },
  { clave: "sedes", href: "/sedes" },
  { clave: "selecciones", href: "/selecciones" },
  { clave: "grupos", href: "/grupos" },
  { clave: "eliminatorias", href: "/eliminatorias" },
  { clave: "data_room", href: "/data-room" },
] as const;

function enlaceActivo(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname === "";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function CabeceraPrincipal() {
  const t = useTranslations("Cabecera");
  const pathname = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);

  return (
    <div className="border-b border-white/5 bg-mundial-fondo-sec/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-6 md:h-[4.5rem] md:px-10">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image
            src={LOGO_MARCA_MUNDIAL}
            alt={t("marca_alt")}
            width={160}
            height={48}
            className="h-9 w-auto object-contain md:h-10"
            priority
          />
        </Link>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={t("nav_aria")}
        >
          {RUTAS_NAV.map(({ clave, href }) => {
            const activo = enlaceActivo(pathname, href);
            return (
              <Link
                key={clave}
                href={href}
                className={`px-3 py-2 text-sm font-medium transition ${
                  activo
                    ? "border-b-2 border-mundial-acento text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t(`nav.${clave}`)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label={t("buscar")}
          >
            <Search className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label={menuAbierto ? t("cerrar_menu") : t("abrir_menu")}
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((v) => !v)}
          >
            {menuAbierto ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <Menu className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {menuAbierto ? (
        <nav
          className="border-t border-white/5 px-6 py-4 lg:hidden"
          aria-label={t("nav_aria")}
        >
          <ul className="flex flex-col gap-1">
            {RUTAS_NAV.map(({ clave, href }) => {
              const activo = enlaceActivo(pathname, href);
              return (
                <li key={clave}>
                  <Link
                    href={href}
                    className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                      activo
                        ? "bg-mundial-acento/10 text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    }`}
                    onClick={() => setMenuAbierto(false)}
                  >
                    {t(`nav.${clave}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
