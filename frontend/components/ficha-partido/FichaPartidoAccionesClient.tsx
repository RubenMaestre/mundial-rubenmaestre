"use client";

import { CalendarPlus, ChevronDown, Share2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

type Props = {
  tituloCalendario: string;
  /** Texto breve para publicaciones (sin URL; se añade en los intents). */
  textoCompartir: string;
  fechaIso: string | null;
  etiquetas: {
    anadirCalendario: string;
    compartir: string;
    compartirEn: string;
    compartirCopiarEnlace: string;
    compartirX: string;
    compartirWhatsapp: string;
    compartirFacebook: string;
    compartirLinkedin: string;
    compartirNativo: string;
    copiado: string;
    compartirNoDisponible: string;
  };
};

function urlGoogleCalendar(titulo: string, inicioIso: string | null): string {
  if (!inicioIso) return "#";
  const inicio = new Date(inicioIso);
  if (Number.isNaN(inicio.getTime())) return "#";
  const fin = new Date(inicio.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: titulo,
    dates: `${fmt(inicio)}/${fmt(fin)}`,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

function urlsCompartir(url: string, texto: string) {
  const bloque = `${texto}\n\n${url}`;
  return {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(bloque)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(bloque)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };
}

export default function FichaPartidoAccionesClient({
  tituloCalendario,
  textoCompartir,
  fechaIso,
  etiquetas,
}: Props) {
  const idMenu = useId();
  const refPanel = useRef<HTMLDivElement>(null);
  const refBtn = useRef<HTMLButtonElement>(null);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [hrefPagina, setHrefPagina] = useState("");
  const calUrl = urlGoogleCalendar(tituloCalendario, fechaIso);

  useEffect(() => {
    setHrefPagina(typeof window !== "undefined" ? window.location.href : "");
  }, []);

  const url = hrefPagina;
  const enlaces = urlsCompartir(url, textoCompartir);

  const puedeCompartirNativo =
    typeof navigator !== "undefined" &&
    "share" in navigator &&
    typeof (navigator as Navigator & { share?: (data: ShareData) => Promise<void> }).share ===
      "function";

  const cerrarMenu = useCallback(() => setMenuAbierto(false), []);

  useEffect(() => {
    if (!menuAbierto) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (refPanel.current?.contains(t) || refBtn.current?.contains(t)) return;
      cerrarMenu();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [menuAbierto, cerrarMenu]);

  const copiarEnlace = useCallback(async () => {
    setMensaje(null);
    try {
      await navigator.clipboard.writeText(url);
      setMensaje(etiquetas.copiado);
      cerrarMenu();
    } catch {
      setMensaje(etiquetas.compartirNoDisponible);
    }
  }, [cerrarMenu, etiquetas.copiado, etiquetas.compartirNoDisponible, url]);

  const compartirNativo = useCallback(async () => {
    setMensaje(null);
    const share = (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }).share;
    if (!share) return;
    try {
      await share({
        title: tituloCalendario,
        text: textoCompartir,
        url,
      });
      cerrarMenu();
    } catch {
      /* AbortError o no disponible */
    }
  }, [cerrarMenu, textoCompartir, tituloCalendario, url]);

  const itemMenuClass =
    "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-white";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {fechaIso ? (
        <a
          href={calUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-mundial-cyan/40 hover:text-white"
        >
          <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-mundial-cyan/90" aria-hidden />
          {etiquetas.anadirCalendario}
        </a>
      ) : null}

      <div className="relative inline-flex" ref={refPanel}>
        <button
          ref={refBtn}
          type="button"
          id={`${idMenu}-trigger`}
          aria-expanded={menuAbierto}
          aria-controls={`${idMenu}-menu`}
          aria-haspopup="menu"
          onClick={() => {
            setMensaje(null);
            setMenuAbierto((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-mundial-cyan/40 hover:text-white"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0 text-mundial-cyan/90" aria-hidden />
          {etiquetas.compartir}
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-slate-500 transition ${menuAbierto ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {menuAbierto ? (
          <div
            id={`${idMenu}-menu`}
            role="menu"
            aria-labelledby={`${idMenu}-trigger`}
            className="absolute right-0 top-full z-[100] mt-1.5 min-w-[14rem] rounded-lg border border-white/12 bg-[#0b1220] py-1.5 shadow-xl shadow-black/40"
          >
            <p className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {etiquetas.compartirEn}
            </p>
            {puedeCompartirNativo ? (
              <button
                type="button"
                role="menuitem"
                className={itemMenuClass}
                onClick={() => void compartirNativo()}
              >
                {etiquetas.compartirNativo}
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              className={itemMenuClass}
              onClick={() => void copiarEnlace()}
            >
              {etiquetas.compartirCopiarEnlace}
            </button>
            <a
              role="menuitem"
              href={enlaces.x}
              target="_blank"
              rel="noopener noreferrer"
              className={itemMenuClass}
              onClick={cerrarMenu}
            >
              {etiquetas.compartirX}
            </a>
            <a
              role="menuitem"
              href={enlaces.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={itemMenuClass}
              onClick={cerrarMenu}
            >
              {etiquetas.compartirWhatsapp}
            </a>
            <a
              role="menuitem"
              href={enlaces.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className={itemMenuClass}
              onClick={cerrarMenu}
            >
              {etiquetas.compartirFacebook}
            </a>
            <a
              role="menuitem"
              href={enlaces.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={itemMenuClass}
              onClick={cerrarMenu}
            >
              {etiquetas.compartirLinkedin}
            </a>
          </div>
        ) : null}
      </div>

      {mensaje ? (
        <span className="text-xs font-light text-mundial-verde" role="status">
          {mensaje}
        </span>
      ) : null}
    </div>
  );
}
