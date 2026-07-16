"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import type { GrupoLista } from "@/lib/api";
import { useTransition } from "react";

type Props = {
  grupos: GrupoLista[];
  grupoActivo: string;
};

export default function SelectorGrupoClasificacion({
  grupos,
  grupoActivo,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();

  const clase = (activo: boolean) =>
    `rounded-lg border px-3 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
      activo
        ? "border-mundial-acento/50 bg-mundial-acento/15 text-white"
        : "border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
    }`;

  return (
    <div
      className={`flex flex-wrap gap-2 ${pendiente ? "opacity-70" : ""}`}
      role="tablist"
    >
      {grupos.map((g) => (
        <button
          key={g.id}
          type="button"
          role="tab"
          aria-selected={grupoActivo === g.slug}
          className={clase(grupoActivo === g.slug)}
          onClick={() => {
            startTransition(() => {
              router.push(`${pathname}?grupo=${g.slug}`);
            });
          }}
        >
          {g.nombre}
        </button>
      ))}
    </div>
  );
}
