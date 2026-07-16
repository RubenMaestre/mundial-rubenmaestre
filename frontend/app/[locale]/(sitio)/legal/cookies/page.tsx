import { setRequestLocale } from "next-intl/server";

import DocumentoLegal from "@/components/legal/DocumentoLegal";
import { cookies } from "@/content/legal/cookies";
import { localeLegal } from "@/content/legal/resolverLocale";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Política de cookies" : "Cookie policy",
  };
}

export default async function PaginaCookies({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = localeLegal(locale);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 md:px-10 md:py-14">
      <DocumentoLegal doc={cookies[loc]} />
    </main>
  );
}
