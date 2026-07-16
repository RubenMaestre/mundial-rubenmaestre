/** Logo RTVE (archivo en `public/media/logos/logo_tve.jpg`). */

type Props = {
  variant: "ticker" | "ficha" | "chip";
  alt: string;
  className?: string;
};

const SRC = "/media/logos/logo_tve.jpg";

export default function LogoRtveAbierto({ variant, alt, className = "" }: Props) {
  const size =
    variant === "ticker"
      ? "h-3.5 w-auto max-w-[3.25rem] object-contain opacity-95"
      : variant === "chip"
        ? "h-2.5 w-auto max-w-[2.35rem] object-contain opacity-90 sm:h-3 sm:max-w-[2.75rem]"
        : "h-10 w-auto max-w-[10rem] object-contain md:h-11 md:max-w-[11rem]";

  const w = variant === "ticker" ? 52 : variant === "chip" ? 36 : 120;
  const h = variant === "ticker" ? 14 : variant === "chip" ? 10 : 44;

  return (
    <img
      src={SRC}
      alt={alt}
      width={w}
      height={h}
      className={`${size} ${className}`.trim()}
      loading="lazy"
      decoding="async"
    />
  );
}
