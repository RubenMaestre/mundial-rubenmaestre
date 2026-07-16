import { getTranslations } from "next-intl/server";

type Props = {
  tituloClave: string;
};

export default async function PaginaEnConstruccion({ tituloClave }: Props) {
  const t = await getTranslations("EnConstruccion");
  const titulo = t(`secciones.${tituloClave}`);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-12 md:px-10 md:py-16">
      <div className="tarjeta-mundial mx-auto max-w-xl p-8 text-center md:p-10">
        <p className="text-xs font-light uppercase tracking-[0.2em] text-mundial-cyan/80">
          {t("etiqueta")}
        </p>
        <h1 className="mt-4 text-2xl font-bold text-white md:text-3xl">{titulo}</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">{t("mensaje")}</p>
      </div>
    </main>
  );
}
