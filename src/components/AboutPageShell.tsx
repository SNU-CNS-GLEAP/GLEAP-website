import { HomeMotion } from "@/components/HomeMotion";
import { publicPageWidth, SectionHeader } from "@/components/SectionHeader";
import { aboutNavigationItems, type AboutPageKey } from "@/content/about-navigation";
import { defaultAboutContent } from "@/content/managed-site";
import { localize } from "@/lib/localized-text";
import styles from "@/app/[locale]/page.module.css";

type Props = {
  locale: string;
  current: AboutPageKey;
  title: string;
  description?: string;
  children: React.ReactNode;
};

export function AboutPageShell({ locale, current, title, description, children }: Props) {
  const tabs = aboutNavigationItems.map((item) => {
    const label = localize(item.label, locale);
    return { href: item.href, label: label.text, lang: label.lang, current: item.id === current };
  });

  return (
    <main className={`${styles.page} flex-1 ${locale === "ko" ? "break-keep wrap-break-word" : ""}`} data-about-page>
      <HomeMotion key={current} pageSelector="[data-about-page]" showProgress={current === "dean"} />

      <SectionHeader
        title={title}
        description={description}
        backgroundImage={defaultAboutContent.heroImage}
        navLabel={defaultAboutContent.copy[locale === "en" ? "en" : "ko"].title}
        tabs={tabs}
      />
      {children}
    </main>
  );
}

export function AboutContentSection({ children, alignToHeader = false }: { children: React.ReactNode; alignToHeader?: boolean }) {
  return (
    <section className={`${styles.updatesSection} py-[clamp(1.75rem,3.5vw,3.5rem)]! ${alignToHeader ? "px-0!" : ""}`}>
      <div className={`${alignToHeader ? publicPageWidth : styles.sectionInner} ${styles.reveal}`} data-reveal>{children}</div>
    </section>
  );
}
