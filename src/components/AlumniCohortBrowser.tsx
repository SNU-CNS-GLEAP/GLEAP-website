"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Cohort } from "@/content/members";
import { localize } from "@/lib/localized-text";
import { MemberRoster } from "@/components/MemberCard";
import { Link } from "@/i18n/navigation";

type Props = {
  // The supplied cohorts are in ascending order.
  cohorts: Cohort[];
  locale: string;
  selectedId: number;
  selectLabel: string;
  emptyLabel: string;
  contactMessage: string;
};

export function AlumniCohortBrowser({ cohorts, locale, selectedId, selectLabel, emptyLabel, contactMessage }: Props) {
  const t = useTranslations("MembersPage");
  const selected = cohorts.find((cohort) => cohort.id === selectedId);
  const label = selected ? localize(selected.label, locale) : null;
  const options = [...cohorts].reverse();
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    const active = controls?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!controls || !active) return;

    const start = active.offsetLeft;
    const end = start + active.offsetWidth;
    if (start < controls.scrollLeft) controls.scrollLeft = start;
    else if (end > controls.scrollLeft + controls.clientWidth) controls.scrollLeft = end - controls.clientWidth;
  }, [selectedId]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div ref={controlsRef} role="group" aria-label={selectLabel} className="relative flex max-w-full gap-4 overflow-x-auto">
        {options.map((cohort) => {
          const option = localize(cohort.label, locale);
          const isSelected = cohort.id === selected?.id;
          const className = `inline-flex min-h-11 shrink-0 items-center border-b-2 px-2 text-[15px] whitespace-nowrap hover:text-primary-deep! focus-visible:-outline-offset-2 ${isSelected ? "border-primary-deep font-bold text-primary-deep!" : "border-transparent font-medium text-muted!"}`;

          return (
            <Link
              key={cohort.id}
              href={`/members/alumni/${cohort.id}`}
              aria-current={isSelected ? "page" : undefined}
              lang={option.lang}
              className={className}
              scroll={false}
              prefetch={false}
            >
              {option.text}
            </Link>
          );
        })}
      </div>
      {selected && label && (
        <section className="flex flex-col gap-6" aria-labelledby="alumni-cohort" aria-live="polite">
          <h2 id="alumni-cohort" className="text-[28px] leading-tight font-bold text-primary-deep">
            <span lang={label.lang}>{label.text}</span>
            <span className="ml-2 text-sm font-medium text-muted">{t("peopleCount", { count: selected.members.length })}</span>
          </h2>
          {selected.members.length > 0 ? (
            <>
              <MemberRoster members={selected.members} locale={locale} cohortId={selected.id} />
              <p className="text-center text-xs text-muted">{contactMessage}</p>
            </>
          ) : (
            <p className="text-sm text-muted">{emptyLabel}</p>
          )}
        </section>
      )}
    </div>
  );
}
