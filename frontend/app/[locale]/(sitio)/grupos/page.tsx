import { redirect } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

/** Los grupos se consultan vía clasificaciones en Fase 1. */
export default async function PaginaGrupos({ params }: Props) {
  const { locale } = await params;
  redirect({ href: "/clasificaciones", locale });
}
