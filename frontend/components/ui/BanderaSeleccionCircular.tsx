import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Tamano = "sm" | "md";

const clasesTamano: Record<Tamano, string> = {
  sm: "h-8 w-8 text-lg",
  md: "h-10 w-10 text-xl",
};

type Props = {
  codigoIso: string;
  banderaApi: string;
  nombre: string;
  tamano?: Tamano;
};

/**
 * Bandera en círculo (PNG /media/flags o emoji). Reutilizable en calendario home y match ticker.
 */
export default function BanderaSeleccionCircular({
  codigoIso,
  banderaApi,
  nombre,
  tamano = "md",
}: Props) {
  const src = srcBanderaSeleccion(codigoIso, banderaApi);
  const dim = clasesTamano[tamano];
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- rutas /media y URLs API; evita remotePatterns.
      <img
        src={src}
        alt={nombre}
        width={40}
        height={40}
        className={`${dim} shrink-0 rounded-full border border-white/15 object-cover`}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className={`flex ${dim} shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5`}
      aria-hidden
    >
      {emojiBandera(codigoIso)}
    </span>
  );
}
