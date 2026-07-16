import { setRequestLocale } from "next-intl/server";

import PaginaContactoRumaza from "@/components/contacto/PaginaContactoRumaza";
import { contactoRumazaPromo } from "@/content/contacto-rumaza/promo";
import { localeLegal } from "@/content/legal/resolverLocale";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const loc = localeLegal(locale);
  const doc = contactoRumazaPromo[loc];
  return {
    title: doc.titulo,
    description: doc.metaDescripcion,
  };
}

export default async function PaginaContacto({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = localeLegal(locale);
  const doc = contactoRumazaPromo[loc];

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10 md:px-10 md:py-14">
      <PaginaContactoRumaza doc={doc} />
    </main>
  );
}
