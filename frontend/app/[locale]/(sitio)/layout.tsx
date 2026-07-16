import CabeceraSitio from "@/components/layout/CabeceraSitio";
import PieSitio from "@/components/layout/PieSitio";

type Props = {
  children: React.ReactNode;
};

export default function DisenoSitio({ children }: Props) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <CabeceraSitio />
      {children}
      <PieSitio />
    </div>
  );
}
