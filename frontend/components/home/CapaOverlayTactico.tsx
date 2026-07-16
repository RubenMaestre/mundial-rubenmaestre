type Props = {
  variante?: "default" | "hub";
};

export default function CapaOverlayTactico({ variante = "default" }: Props) {
  const esHub = variante === "hub";

  return (
    <>
      <div
        className={`capas-overlay-tactico pointer-events-none absolute inset-0 z-[1] ${
          esHub ? "capas-overlay-tactico--hub" : ""
        }`}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        aria-hidden
        style={{
          background: esHub
            ? "radial-gradient(ellipse 75% 65% at 50% 48%, transparent 42%, rgba(5,7,10,0.55) 72%, rgba(5,7,10,0.88) 100%)"
            : "radial-gradient(ellipse 90% 80% at 50% 45%, transparent 30%, rgba(5,7,10,0.75) 85%, #05070A 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-32"
        aria-hidden
        style={{
          background:
            "linear-gradient(to bottom, rgba(5,7,10,0.9), transparent)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40"
        aria-hidden
        style={{
          background:
            "linear-gradient(to top, rgba(5,7,10,0.95), transparent)",
        }}
      />
    </>
  );
}
