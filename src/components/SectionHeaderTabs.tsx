"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";

export type SectionHeaderTab = { href: string; label: string; lang?: string; current?: boolean };

export function SectionHeaderTabs({ label, tabs }: { label: string; tabs: SectionHeaderTab[] }) {
  const navRef = useRef<HTMLElement>(null);
  const currentTab = tabs.find((tab) => tab.current)?.href;

  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !link) return;

    const start = link.offsetLeft;
    const end = start + link.offsetWidth;
    if (start < nav.scrollLeft) nav.scrollLeft = start;
    else if (end > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = end - nav.clientWidth;
  }, [currentTab]);

  return (
    <nav ref={navRef} aria-label={label} className="relative flex min-w-0 gap-x-4 overflow-x-auto [scrollbar-width:none] sm:gap-x-6">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          lang={tab.lang}
          aria-current={tab.current ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center border-b-2 text-sm font-semibold whitespace-nowrap transition-colors hover:text-white focus-visible:-outline-offset-2 focus-visible:outline-white md:border-t-2 md:border-t-transparent ${tab.current ? "border-b-white text-white" : "border-b-transparent text-white/75"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
