import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AlumniCohortBrowser } from "@/components/AlumniCohortBrowser";
import { MembersPageShell } from "@/components/MembersPageShell";
import { localizedAlternates } from "@/lib/site-metadata";
import { defaultMembersContent } from "@/content/managed-site";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const content = defaultMembersContent;
  const copy = content.alumniCopy[locale === "en" ? "en" : "ko"];

  return {
    title: copy.title,
    description: copy.metaDescription,
    alternates: localizedAlternates(locale, "/members/alumni"),
  };
}

export default async function AlumniPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = defaultMembersContent;
  const copy = content.alumniCopy[locale === "en" ? "en" : "ko"];
  const sortedCohorts = [...content.cohorts].sort((a, b) => a.id - b.id);
  const latestCohortId = Math.max(...sortedCohorts.map((cohort) => cohort.id));
  const alumniCohorts = sortedCohorts.filter(
    (cohort) => cohort.id <= latestCohortId - content.currentCohortCount,
  );
  const defaultCohortId = latestCohortId - content.currentCohortCount;

  return (
    <MembersPageShell locale={locale} title={copy.title} current="alumni">
      <p className="mb-6 max-w-2xl text-base leading-7 text-muted">{copy.lede}</p>
      <AlumniCohortBrowser
        cohorts={alumniCohorts}
        locale={locale}
        defaultCohortId={defaultCohortId}
        selectLabel={copy.selectCohort}
        emptyLabel={copy.empty}
      />
    </MembersPageShell>
  );
}
