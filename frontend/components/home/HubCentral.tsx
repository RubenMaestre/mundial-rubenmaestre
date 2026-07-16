"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

export default function HubCentral() {
  const t = useTranslations("Home.hub");

  return (
    <motion.div
      className="pointer-events-none relative z-10 mt-1 text-center sm:mt-2 md:mt-3"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-px w-[min(90vw,520px)] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-home-cyan/30 to-transparent"
        aria-hidden
      />
      <div
        className="absolute left-1/2 top-1/2 h-[min(50vh,320px)] w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-home-cyan/15 to-transparent"
        aria-hidden
      />
      <p className="text-[10px] font-light uppercase tracking-[0.45em] text-home-cyan/70 md:text-xs">
        {t("etiqueta")}
      </p>
      <h1 className="hub-glow mt-2 text-3xl font-black uppercase leading-none tracking-[0.12em] text-white sm:text-4xl md:text-5xl">
        {t("titulo_linea1")}
      </h1>
      <p className="mt-1.5 text-xl font-bold uppercase tracking-[0.3em] text-home-cyan sm:text-2xl md:text-3xl">
        {t("titulo_linea2")}
      </p>
      <p className="mx-auto mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-400/90">
        {t("subtitulo")}
      </p>
    </motion.div>
  );
}
