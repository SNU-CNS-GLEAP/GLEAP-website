import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MemberActivationForm } from "@/components/member/MemberActivationForm";
import { getCsrfToken } from "@/lib/csrf";
import { env } from "@/lib/env";

type Props = { params: Promise<{ locale: string }> };

export default async function MemberSignupPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("MemberArea");
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold text-primary-deep">{t("signupTitle")}</h1>
      <MemberActivationForm locale={locale} siteKey={env.turnstileSiteKey} csrfToken={await getCsrfToken()} />
      <Link href="/member/login" className="text-primary underline">{t("loginLink")}</Link>
    </main>
  );
}
