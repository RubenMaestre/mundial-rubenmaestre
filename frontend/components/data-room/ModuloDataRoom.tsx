import type { LucideIcon } from "lucide-react";
import { Lock } from "lucide-react";

type Props = {
  titulo: string;
  icono: LucideIcon;
  fase: string;
};

export default function ModuloDataRoom({
  titulo,
  icono: Icono,
  fase,
}: Props) {
  return (
    <div className="modulo-hud relative flex h-full flex-col p-5 opacity-90">
      <div className="absolute right-3 top-3">
        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
          <Lock className="h-3 w-3" aria-hidden />
          {fase}
        </span>
      </div>
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-mundial-acento/10 text-mundial-acento">
        <Icono className="h-5 w-5" aria-hidden />
      </div>
      <h3 className="mt-4 text-sm font-bold uppercase tracking-[0.12em] text-white">
        {titulo}
      </h3>
    </div>
  );
}
