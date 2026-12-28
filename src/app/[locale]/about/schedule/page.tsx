import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AboutContentSection, AboutPageShell } from "@/components/AboutPageShell";
import { scheduleEntries, schedulePageContent } from "@/content/about-navigation";
import { localizedAlternates } from "@/lib/site-metadata";
import styles from "./page.module.css";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const copy = schedulePageContent[locale === "en" ? "en" : "ko"];
  return { title: copy.title, alternates: localizedAlternates(locale, "/about/schedule") };
}

function ScheduleRow({
  title,
  description,
  period,
  firstMonth,
  lastMonth,
}: {
  title: string;
  description: string;
  period: string;
  firstMonth: number;
  lastMonth: number;
}) {
  return (
    <li className={styles.row}>
      <div className={styles.activity}>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className={styles.track}>
        <span
          className={styles.bar}
          data-year-round={firstMonth === 1 && lastMonth === 12 ? "" : undefined}
          style={{ gridColumn: `${firstMonth} / ${lastMonth + 1}` }}
        >
          {period}
        </span>
      </div>
    </li>
  );
}

export default async function AnnualSchedulePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const language = locale === "en" ? "en" : "ko";
  const copy = schedulePageContent[language];
  const monthFormatter = new Intl.DateTimeFormat(language, { month: "short", timeZone: "UTC" });
  const monthLabels = Array.from({ length: 12 }, (_, month) => monthFormatter.format(Date.UTC(2000, month, 1)));

  return (
    <AboutPageShell locale={locale} current="schedule" title={copy.title}>
      <AboutContentSection alignToHeader>
        <div className={styles.axis} aria-hidden="true">
          <div className={styles.months}>
            {monthLabels.map((month) => <span key={month}>{month}</span>)}
          </div>
        </div>
        <ol className={styles.schedule} role="list">
          <ScheduleRow
            title={copy.recurringTitle}
            description={copy.recurring.join(", ")}
            period={copy.recurringPeriod}
            firstMonth={1}
            lastMonth={12}
          />
          {scheduleEntries.map(({ firstMonth, lastMonth, title, description }) => {
            const firstLabel = language === "ko" ? firstMonth : monthLabels[firstMonth - 1];
            const lastLabel = monthLabels[lastMonth - 1];
            const period = firstMonth === lastMonth ? lastLabel : `${firstLabel}–${lastLabel}`;

            return (
              <ScheduleRow
                key={firstMonth}
                title={title[language]}
                description={description[language]}
                period={period}
                firstMonth={firstMonth}
                lastMonth={lastMonth}
              />
            );
          })}
        </ol>
      </AboutContentSection>
    </AboutPageShell>
  );
}
