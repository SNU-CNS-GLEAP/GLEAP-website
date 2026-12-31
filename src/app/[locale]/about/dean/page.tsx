import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { AboutContentSection, AboutPageShell } from "@/components/AboutPageShell";
import { deanPageContent } from "@/content/about-navigation";
import { isPublicPageVisible } from "@/content/public-page-visibility";
import { localizedAlternates } from "@/lib/site-metadata";
import styles from "../../page.module.css";

type Props = { params: Promise<{ locale: string }> };
const path = "/about/dean";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isPublicPageVisible(path)) return {};
  const { locale } = await params;
  const copy = deanPageContent[locale === "en" ? "en" : "ko"];
  return {
    title: copy.title,
    description: copy.lede,
    alternates: localizedAlternates(locale, path),
  };
}

export default async function DeanMessagePage({ params }: Props) {
  if (!isPublicPageVisible(path)) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const copy = deanPageContent[locale === "en" ? "en" : "ko"];

  return (
    <AboutPageShell locale={locale} current="dean" title={copy.title}>
      <AboutContentSection>
        <div className="mx-auto max-w-[42rem] border-y border-border py-8 text-center">
          <p className="text-sm font-semibold text-primary">{copy.status}</p>
          <h2 className="mt-3 text-xl font-semibold tracking-[-.025em] text-[#0b1c30] sm:text-2xl">{copy.lede}</h2>
          <p className={`${styles.identityDescription} mx-auto mt-3!`}>{copy.description}</p>
        </div>
      </AboutContentSection>
    </AboutPageShell>
  );
}
