import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AboutContentSection, AboutPageShell } from "@/components/AboutPageShell";
import { historyPageContent } from "@/content/about-navigation";
import { localizedAlternates } from "@/lib/site-metadata";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const copy = historyPageContent[locale === "en" ? "en" : "ko"];
  return { title: copy.title, description: copy.lede, alternates: localizedAlternates(locale, "/about/history") };
}

export default async function HistoryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const copy = historyPageContent[locale === "en" ? "en" : "ko"];

  return (
    <AboutPageShell locale={locale} current="history" title={copy.title} description={copy.lede}>
      <AboutContentSection alignToHeader>
        <ol className="mx-auto max-w-[880px] divide-y divide-border border-t-2 border-primary-deep" role="list">
          {copy.entries.map((entry) => (
            <li key={entry.year} className="grid items-start gap-2 py-6 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-7 sm:py-8">
              <p className="text-2xl leading-tight font-bold text-primary-deep tabular-nums sm:text-[28px]">
                {entry.year === "NOW" ? copy.present : entry.year}
              </p>
              <div>
                <h2 className="text-xl leading-tight font-bold text-primary-deep sm:text-2xl">{entry.title}</h2>
                <p className="mt-2 text-[17px] leading-7 text-muted">{entry.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </AboutContentSection>
    </AboutPageShell>
  );
}
