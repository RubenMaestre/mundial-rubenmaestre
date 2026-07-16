import BanderaSeleccionCircular from "@/components/ui/BanderaSeleccionCircular";
import { Link } from "@/i18n/navigation";
import type { SeleccionEnSede } from "@/lib/api";

type Props = {
  titulo: string;
  selecciones: SeleccionEnSede[];
};

export default function SeleccionesQueJueganEnSede({ titulo, selecciones }: Props) {
  if (!selecciones.length) return null;

  return (
    <div className="border-t border-white/10 px-3 pb-4 pt-4 md:px-4">
      <h3 className="text-xs font-medium uppercase tracking-wider text-slate-500">
        {titulo}
      </h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {selecciones.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/selecciones/${s.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm text-slate-200 transition hover:border-home-cyan/40 hover:bg-home-cyan/10 hover:text-white"
            >
              <BanderaSeleccionCircular
                codigoIso={s.codigo_iso}
                banderaApi={s.bandera}
                nombre={s.nombre}
                tamano="sm"
              />
              <span className="font-medium">{s.nombre}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
