import { setRequestLocale } from "next-intl/server";

import DocumentoLegal from "@/components/legal/DocumentoLegal";
import { avisoLegal } from "@/content/legal/aviso-legal";
import { localeLegal } from "@/content/legal/resolverLocale";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Aviso legal" : "Legal notice",
  };
}

export default async function PaginaAvisoLegal({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = localeLegal(locale);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 md:px-10 md:py-14">
      <DocumentoLegal doc={avisoLegal[loc]} />
    </main>
  );
}
