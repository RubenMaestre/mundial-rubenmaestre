import { CalendarOff } from "lucide-react";

type Props = {
  titulo: string;
  mensaje: string;
};

export default function EstadoVacioCalendario({ titulo, mensaje }: Props) {
  return (
    <div className="tarjeta-mundial flex flex-col items-center px-6 py-14 text-center md:py-16">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <CalendarOff className="h-7 w-7 text-slate-500" aria-hidden />
      </div>
      <h2 className="mt-6 text-lg font-bold text-white">{titulo}</h2>
      <p className="mt-3 max-w-md text-sm font-light leading-relaxed text-slate-400">
        {mensaje}
      </p>
    </div>
  );
}
