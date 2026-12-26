"use client";

import { useEffect, useRef, useState } from "react";
import type { Cohort } from "@/content/members";
import { localize } from "@/lib/localized-text";
import { MemberRoster } from "@/components/MemberCard";
import { Link } from "@/i18n/navigation";

type Props = {
  // The supplied cohorts are in ascending order.
  cohorts: Cohort[];
  locale: string;
  defaultCohortId: number;
  selectLabel: string;
  emptyLabel: string;
  linkCohorts?: boolean;
  contactMessage?: string;
};

export function AlumniCohortBrowser({ cohorts, locale, defaultCohortId, selectLabel, emptyLabel, linkCohorts = false, contactMessage }: Props) {
  const [selectedId, setSelectedId] = useState(defaultCohortId);
  const currentId = linkCohorts ? defaultCohortId : selectedId;
  const selected = cohorts.find((cohort) => cohort.id === currentId) ?? cohorts.at(-1);
  const label = selected ? localize(selected.label, locale) : null;
  const options = [...cohorts].reverse();
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    const active = controls?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]');
    if (!controls || !active) return;

    const start = active.offsetLeft;
    const end = start + active.offsetWidth;
    if (start < controls.scrollLeft) controls.scrollLeft = start;
    else if (end > controls.scrollLeft + controls.clientWidth) controls.scrollLeft = end - controls.clientWidth;
  }, [currentId]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div ref={controlsRef} role="group" aria-label={selectLabel} className="relative flex max-w-full gap-4 overflow-x-auto">
        {options.map((cohort) => {
          const option = localize(cohort.label, locale);
          const isSelected = cohort.id === selected?.id;
          const className = `inline-flex min-h-11 shrink-0 items-center border-b-2 px-2 text-[15px] whitespace-nowrap hover:text-primary-deep! focus-visible:-outline-offset-2 ${isSelected ? "border-primary-deep font-bold text-primary-deep!" : "border-transparent font-medium text-muted!"}`;

          return linkCohorts ? (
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
          ) : (
            <button
              key={cohort.id}
              type="button"
              aria-pressed={isSelected}
              lang={option.lang}
              className={className}
              onClick={() => setSelectedId(cohort.id)}
            >
              {option.text}
            </button>
          );
        })}
      </div>
      {selected && label && (
        <section className="flex flex-col gap-6" aria-labelledby="alumni-cohort" aria-live="polite">
          <h2 id="alumni-cohort" className="text-[28px] leading-tight font-bold text-primary-deep" lang={label.lang}>{label.text}</h2>
          {selected.members.length > 0 ? (
            <>
              <MemberRoster members={selected.members} locale={locale} showPhotos={false} />
              {contactMessage && <p className="text-center text-xs text-muted">{contactMessage}</p>}
            </>
          ) : (
            <p className="text-sm text-muted">{emptyLabel}</p>
          )}
        </section>
      )}
    </div>
  );
}
