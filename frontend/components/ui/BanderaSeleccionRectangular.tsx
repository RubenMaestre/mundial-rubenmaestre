import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Tamano = "sm" | "md" | "lg";

const clasesTamano: Record<Tamano, string> = {
  /** Compacto: menos escalado = menos pixelado */
  sm: "h-5 w-[1.65rem] max-h-5 max-w-[1.65rem]",
  md: "h-6 w-9 max-h-6 max-w-[2.25rem]",
  lg: "h-6 w-9 max-h-6 max-w-[2.25rem] sm:h-7 sm:w-[2.625rem] sm:max-h-7 sm:max-w-[2.625rem]",
};

type Props = {
  codigoIso: string;
  banderaApi: string;
  nombre: string;
  tamano?: Tamano;
};

/**
 * Bandera rectangular (PNG en /media/flags o emoji). `object-contain` para no forzar recorte.
 */
export default function BanderaSeleccionRectangular({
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
        width={tamano === "sm" ? 28 : tamano === "md" ? 36 : 40}
        height={tamano === "sm" ? 18 : tamano === "md" ? 24 : 27}
        className={`${dim} shrink-0 border border-white/15 object-contain object-center`}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className={`flex ${dim} shrink-0 items-center justify-center border border-white/10 bg-white/5 text-base sm:text-lg`}
      aria-hidden
    >
      {emojiBandera(codigoIso)}
    </span>
  );
}
