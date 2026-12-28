import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { formatContentTemplate, localize } from "@/lib/localized-text";
import { Link } from "@/i18n/navigation";
import { ActivitySectionHeader } from "@/components/ActivitySectionHeader";
import { publicPageWidth } from "@/components/SectionHeader";
import { localizedAlternates } from "@/lib/site-metadata";
import { activityNavigationItems } from "@/content/activities";
import { defaultActivitiesContent } from "@/content/managed-site";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const content = defaultActivitiesContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];

  return {
    title: copy.title,
    description: copy.metaDescription,
    alternates: localizedAlternates(locale, "/activities"),
  };
}

export default async function ActivitiesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = defaultActivitiesContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];
  const overviewTitle = locale === "en"
    ? "GLEAP's Three Activities."
    : "GLEAP의 3가지 활동.";
  const programCopy = content.programCopy[locale === "en" ? "en" : "ko"];

  return (
    <main className={`flex-1 bg-background ${locale === "ko" ? "break-keep wrap-break-word" : ""}`}>
      <ActivitySectionHeader locale={locale} />
      <div className={`${publicPageWidth} py-[clamp(1.75rem,3.5vw,3.5rem)]`}>
        <div className="grid gap-4 lg:grid-cols-[.72fr_1.28fr] lg:gap-9">
          <div>
            <p className="section-kicker">{copy.overviewKicker}</p>
            <h2 className="mt-2 max-w-xl text-2xl font-semibold tracking-[-.035em] text-primary-deep sm:text-3xl">{overviewTitle}</h2>
          </div>
          <p className="max-w-2xl text-base leading-7 text-muted lg:pt-4">{copy.lede}</p>
        </div>

        <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-3 lg:gap-6">
          {activityNavigationItems.map((category, index) => {
            const title = localize(category.title, locale);
            return (
              <article key={category.id} className="group border-t border-accent pt-3">
                <Link href={`/activities/${category.id}`} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                    <Image
                      src={content.images[category.id as keyof typeof content.images]}
                      alt={programCopy[category.id as "academic" | "social" | "exchange"].title}
                      fill
                      sizes="(min-width: 1024px) 31vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.025]"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 font-mono text-xs uppercase tracking-[.12em] text-muted">
                    <span>0{index + 1}</span>
                    <span>{formatContentTemplate(copy.programCount, { count: category.programs.length })}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-semibold tracking-[-.025em] sm:text-3xl text-primary-deep group-hover:text-primary" lang={title.lang}>{title.text}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{programCopy[category.id as "academic" | "social" | "exchange"].description}</p>
                  <span className="editorial-link mt-3">{copy.learnMore} <span aria-hidden>↗</span></span>
                </Link>
                <ul className="mt-4 border-t border-border pt-3 text-sm leading-6 text-muted">
                  {category.programs.map((program) => {
                    const name = localize(program.name, locale);
                    return <li key={program.name.ko} className="flex items-center gap-2" lang={name.lang}><span className="text-accent" aria-hidden>—</span>{name.text}</li>;
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
