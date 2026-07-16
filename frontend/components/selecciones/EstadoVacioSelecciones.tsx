import { FlagOff } from "lucide-react";

type Props = {
  titulo: string;
  mensaje: string;
};

export default function EstadoVacioSelecciones({ titulo, mensaje }: Props) {
  return (
    <div className="tarjeta-mundial col-span-full flex flex-col items-center px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <FlagOff className="h-7 w-7 text-slate-500" aria-hidden />
      </div>
      <h2 className="mt-5 text-lg font-bold text-white">{titulo}</h2>
      <p className="mt-2 max-w-md text-sm font-light leading-relaxed text-slate-400">
        {mensaje}
      </p>
    </div>
  );
}
