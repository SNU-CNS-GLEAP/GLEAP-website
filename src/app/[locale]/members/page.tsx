import { withPublicLinks } from "@/lib/public-roster";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MemberRoster } from "@/components/MemberCard";
import { MembersPageShell } from "@/components/MembersPageShell";
import { localize } from "@/lib/localized-text";
import { localizedAlternates } from "@/lib/site-metadata";
import { defaultMembersContent } from "@/content/managed-site";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const content = defaultMembersContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];

  return {
    title: copy.title,
    description: copy.metaDescription,
    alternates: localizedAlternates(locale, "/members"),
  };
}

export default async function MembersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("MembersPage");
  const content = defaultMembersContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];
  const sortedCohorts = (await withPublicLinks(content.cohorts)).sort((a, b) => a.id - b.id);
  const latestCohortId = Math.max(...sortedCohorts.map((cohort) => cohort.id));
  const currentCohorts = sortedCohorts.filter(
    (cohort) => cohort.id > latestCohortId - content.currentCohortCount,
  );

  return (
    <MembersPageShell locale={locale} title={copy.title} current="members">
      <div className="flex flex-col gap-20">
        {currentCohorts.map((cohort) => {
          const label = localize(cohort.label, locale);

          return (
            <section key={cohort.id} className="flex flex-col gap-6" aria-labelledby={`cohort-${cohort.id}`}>
              <h2 id={`cohort-${cohort.id}`} className="text-2xl leading-tight font-bold text-primary-deep">
                <span lang={label.lang}>{label.text}</span>
                <span className="ml-2 text-sm font-medium text-muted">{t("peopleCount", { count: cohort.members.length })}</span>
              </h2>
              <MemberRoster members={cohort.members} locale={locale} cohortId={cohort.id} />
            </section>
          );
        })}
      </div>
    </MembersPageShell>
  );
}
