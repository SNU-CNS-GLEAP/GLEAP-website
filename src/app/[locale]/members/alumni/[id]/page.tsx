import { withPublicLinks } from "@/lib/public-roster";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alumniCohorts } from "@/content/members";
import { AlumniCohortBrowser } from "@/components/AlumniCohortBrowser";
import { MembersPageShell } from "@/components/MembersPageShell";
import { localize } from "@/lib/localized-text";
import { localizedAlternates } from "@/lib/site-metadata";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

export function generateStaticParams() {
  return alumniCohorts.map((cohort) => ({ id: String(cohort.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const cohort = alumniCohorts.find((c) => c.id === Number(id));
  if (!cohort) return {};

  const t = await getTranslations({ locale, namespace: "AlumniPage" });

  return {
    title: `${t("title")} ${localize(cohort.label, locale).text}`,
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, `/members/alumni/${cohort.id}`),
  };
}

export default async function AlumniCohortPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const cohorts = await withPublicLinks(alumniCohorts);
  const cohort = cohorts.find((c) => c.id === Number(id));
  if (!cohort) {
    notFound();
  }

  const t = await getTranslations("AlumniPage");

  return (
    <MembersPageShell locale={locale} title={t("title")} current="alumni">
      <p className="mb-6 max-w-2xl text-base leading-7 text-muted">{t("lede")}</p>
      <AlumniCohortBrowser
        cohorts={cohorts}
        locale={locale}
        selectedId={cohort.id}
        selectLabel={t("selectCohort")}
        emptyLabel={t("empty")}
        contactMessage={t("contactMessage")}
      />
    </MembersPageShell>
  );
}
