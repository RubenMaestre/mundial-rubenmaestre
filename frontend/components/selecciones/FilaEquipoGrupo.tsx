import { Link } from "@/i18n/navigation";
import type { SeleccionLista } from "@/lib/api";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = {
  seleccion: SeleccionLista;
  /** `fifa` → código de 3 letras; `nombre` → nombre del país */
  etiqueta?: "fifa" | "nombre";
  compacto?: boolean;
  centrado?: boolean;
};

export default function FilaEquipoGrupo({
  seleccion,
  etiqueta = "nombre",
  compacto = false,
  centrado = false,
}: Props) {
  const srcBandera =
    srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera) || "";
  const texto =
    etiqueta === "fifa"
      ? (seleccion.codigo_fifa || seleccion.codigo_iso.toUpperCase())
      : seleccion.nombre;

  return (
    <Link
      href={`/selecciones/${seleccion.slug}`}
      title={seleccion.nombre}
      className={`flex items-center transition hover:opacity-90 ${
        compacto ? "gap-1 py-0.5" : "gap-2.5 py-1.5"
      } ${centrado ? "w-full justify-center" : ""} text-slate-200`}
    >
      {srcBandera ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={srcBandera}
          alt=""
          className={`shrink-0 object-contain ${
            compacto ? "h-3 w-4" : "h-5 w-7"
          }`}
          loading="lazy"
        />
      ) : (
        <span
          className={`shrink-0 text-center leading-none ${
            compacto ? "w-4 text-xs" : "w-7 text-base"
          }`}
          aria-hidden
        >
          {emojiBandera(seleccion.codigo_iso)}
        </span>
      )}
      <span
        className={`font-medium ${centrado ? "" : "min-w-0 truncate"} ${
          compacto
            ? "text-[11px] tracking-wide"
            : "text-sm font-normal"
        } ${etiqueta === "fifa" ? "uppercase tabular-nums" : ""}`}
      >
        {texto}
      </span>
    </Link>
  );
}
