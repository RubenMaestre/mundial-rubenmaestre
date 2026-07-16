"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

import { Link } from "@/i18n/navigation";

type Props = {
  titulo: string;
  descripcion: string;
  href: string;
  icono: LucideIcon;
  destacado?: boolean;
  retraso?: number;
};

export default function ModuloHud({
  titulo,
  descripcion,
  href,
  icono: Icono,
  destacado = false,
  retraso = 0,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.8,
        delay: retraso,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        href={href}
        className={`modulo-hud group relative flex flex-col gap-3 p-4 md:p-5 ${
          destacado ? "modulo-hud--destacado" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
              destacado
                ? "border-home-cyan/30 bg-home-cyan/10 text-home-cyan"
                : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            <Icono className="h-5 w-5" aria-hidden />
          </div>
          <ArrowUpRight
            className="h-4 w-4 text-slate-600 transition group-hover:text-home-cyan"
            aria-hidden
          />
        </div>
        <div>
          <h3
            className={`text-sm font-bold uppercase tracking-[0.14em] ${
              destacado ? "text-home-cyan" : "text-white"
            }`}
          >
            {titulo}
          </h3>
          <p className="mt-1.5 text-xs font-light leading-relaxed text-slate-500 group-hover:text-slate-400">
            {descripcion}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}
