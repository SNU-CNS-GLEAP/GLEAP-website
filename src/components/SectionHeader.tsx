import Image from "next/image";
import { SectionHeaderTabs, type SectionHeaderTab } from "@/components/SectionHeaderTabs";

export const publicPageWidth = "mx-auto w-full! max-w-[94rem] px-6 md:px-10 xl:px-12";

type Props = {
  title: string;
  description?: string;
  titleLang?: string;
  descriptionLang?: string;
  backgroundImage?: string;
  navLabel: string;
  tabs: SectionHeaderTab[];
};

export function SectionHeader({ title, description, titleLang, descriptionLang, backgroundImage, navLabel, tabs }: Props) {
  return (
    <header data-section-header className="relative isolate bg-primary-deep text-white">
      {backgroundImage && <Image src={backgroundImage} alt="" fill sizes="100vw" className="-z-10 object-cover" />}
      <div className={`${publicPageWidth} grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 gap-y-3 py-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center`}>
        <div className="min-w-0">
          <h1 lang={titleLang} className="text-4xl leading-[44px] font-semibold tracking-tight">{title}</h1>
          {description && <p lang={descriptionLang} className="mt-2 max-w-[640px] text-base leading-7 whitespace-pre-line text-white/85">{description}</p>}
        </div>

        <SectionHeaderTabs label={navLabel} tabs={tabs} />
      </div>
    </header>
  );
}
