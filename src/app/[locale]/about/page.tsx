import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localize } from "@/lib/localized-text";
import { localizedAlternates } from "@/lib/site-metadata";
import { defaultAboutContent, defaultHomeContent } from "@/content/managed-site";
import { AboutPageShell } from "@/components/AboutPageShell";
import { publicPageWidth } from "@/components/SectionHeader";
import styles from "../page.module.css";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const content = defaultAboutContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];

  return {
    title: copy.title,
    description: copy.metaDescription,
    alternates: localizedAlternates(locale, "/about"),
  };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = defaultAboutContent;
  const copy = content.copy[locale === "en" ? "en" : "ko"];
  const homeCopy = defaultHomeContent.copy[locale === "en" ? "en" : "ko"];
  const motto = localize(content.motto, locale);
  const imageCaption = localize(content.imageCaption, locale);
  const activities = [
    { id: "academic", image: defaultHomeContent.assets.academic, alt: homeCopy.media.academicAlt },
    { id: "exchange", image: defaultHomeContent.assets.exchange, alt: homeCopy.media.exchangeAlt },
    { id: "social", image: defaultHomeContent.assets.social, alt: homeCopy.media.socialAlt },
  ] as const;

  return (
    <AboutPageShell locale={locale} current="overview" title={copy.title} description={copy.lede}>
      <section className={`${styles.identitySection} px-0! py-[clamp(1.75rem,3.5vw,3.5rem)]!`} aria-labelledby="about-story-title">
        <div className={`${styles.identityInner} ${publicPageWidth} gap-7! lg:gap-12!`}>
          <div className={`${styles.reveal} ${styles.identityCopy} max-w-[34rem]`} data-reveal>
            <h2 id="about-story-title" lang="en" className="text-balance" style={{ marginTop: 0, fontSize: "clamp(1.75rem, 3vw, 2.75rem)", lineHeight: 1.12, whiteSpace: "normal" }}>
              {motto.text}
            </h2>
            <div className="mt-4 flex flex-col gap-4">
              {content.paragraphs.map((paragraph, i) => {
                const { text, lang } = localize(paragraph, locale);
                return <p key={i} className={`${styles.identityDescription} mt-0!`} lang={lang}>{text}</p>;
              })}
            </div>
          </div>

          <figure className={`${styles.reveal} ${styles.identityMedia}`} data-reveal>
            <Image
              src={content.image}
              alt={copy.imageAlt}
              width={content.imageWidth}
              height={content.imageHeight}
              unoptimized
              className="block h-auto w-full"
            />
            <figcaption className="mt-2 text-center text-xs font-medium text-muted" lang={imageCaption.lang}>{imageCaption.text}</figcaption>
          </figure>
        </div>
      </section>

      <section className={`${styles.activitiesSection} px-0! py-[clamp(1.75rem,3.5vw,3.5rem)]!`} aria-labelledby="about-activities-title">
        <div className={publicPageWidth}>
          <header className={`${styles.reveal} ${styles.activitiesHeader}`} data-reveal>
            <h2 id="about-activities-title" className="mt-0!">{copy.pillarsTitle}</h2>
          </header>

          <div className={`${styles.activityGrid} mt-8!`}>
            {activities.map(({ id, image, alt }) => (
              <Link key={id} href={`/activities/${id}`} className={`${styles.reveal} ${styles.activityCard}`} data-activity={id} data-reveal>
                <div className={styles.activityMedia}>
                  <Image src={image} alt={alt} fill sizes="(min-width: 900px) 31vw, (min-width: 600px) 50vw, 100vw" className={styles.activityImage} />
                  <span className={styles.activityShade} aria-hidden="true" />
                  <div className={styles.activityHeading}>
                    <h3>{copy.values[id].title}</h3>
                  </div>
                </div>

                <div className={styles.activityBody}>
                  <p>{copy.values[id].description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </AboutPageShell>
  );
}
