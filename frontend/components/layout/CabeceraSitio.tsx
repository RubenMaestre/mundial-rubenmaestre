import FranjaComando from "./FranjaComando";
import CabeceraPrincipal from "./CabeceraPrincipal";
import TickerPartidos from "./TickerPartidos";

export default function CabeceraSitio() {
  return (
    <header className="sticky top-0 z-50">
      <FranjaComando />
      <TickerPartidos />
      <CabeceraPrincipal />
    </header>
  );
}
