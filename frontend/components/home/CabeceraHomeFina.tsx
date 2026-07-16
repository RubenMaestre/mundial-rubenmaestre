"use client";

import CabeceraPrincipal from "@/components/layout/CabeceraPrincipal";
import FranjaComando from "@/components/layout/FranjaComando";
import TickerPartidos from "@/components/layout/TickerPartidos";

/**
 * Misma pila que `CabeceraSitio` (franja + ticker + nav) para que la home
 * no quede sin menú; el estado del torneo (p. ej. PRE-TORNEO) va en la franja
 * y en la pastilla de `CabeceraPrincipal`.
 */
export default function CabeceraHomeFina() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <FranjaComando />
      <div className="border-b border-white/5 bg-home-fondo-1/40 backdrop-blur-sm">
        <TickerPartidos />
      </div>
      <CabeceraPrincipal />
    </header>
  );
}
