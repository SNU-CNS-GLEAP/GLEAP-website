import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localize } from "@/lib/localized-text";
import { localizedAlternates } from "@/lib/site-metadata";
import { defaultNewsContent } from "@/content/managed-site";
import { POST_SECTIONS, POST_SECTION_LABELS, type PostSection } from "@/lib/post-sections";
import { activityNewsTitles } from "@/lib/activity-news";
import { AdminEditButton } from "@/components/write/AdminEditButton";
import { publicPageWidth, SectionHeader } from "@/components/SectionHeader";
import { CsrfField } from "@/components/CsrfField";
import { getNewsListing, newsHref, newsPostHref, readNewsLocation, type NewsLocation, type NewsPost } from "./news-view";
import { searchNews } from "./actions";
import { NewsPostCards } from "./NewsPostCards";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type PostListProps = {
  posts: NewsPost[];
  locale: string;
  dateFormatter: Intl.DateTimeFormat;
  from: NewsLocation;
};

const sections: (PostSection | undefined)[] = [undefined, ...POST_SECTIONS];
const headingClass = "text-2xl font-bold text-primary-deep";

function PostRows({ posts, locale, dateFormatter, from }: PostListProps) {
  return (
    <ul className="divide-y divide-[#E1E6EF]">
      {posts.map((post) => {
        const title = localize({ ko: post.titleKo, en: post.titleEn ?? undefined }, locale);
        return (
          <li key={post.id} className="py-[22px]">
            <Link href={newsPostHref(post.id, from)} className="group flex items-baseline justify-between gap-4">
              <span className="min-w-0 text-lg font-semibold text-primary-deep group-hover:text-primary" lang={title.lang}>{title.text}</span>
              <time className="shrink-0 text-[15px] text-muted" dateTime={post.publishedAt.toISOString()}>{dateFormatter.format(post.publishedAt)}</time>
            </Link>
            <AdminEditButton postId={post.id} />
          </li>
        );
      })}
    </ul>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const copy = defaultNewsContent.copy[locale === "en" ? "en" : "ko"];
  return {
    title: copy.title,
    description: copy.metaDescription,
    alternates: localizedAlternates(locale, "/news"),
  };
}

export default async function NewsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const language = locale === "en" ? "en" : "ko";
  const en = language === "en";
  const copy = defaultNewsContent.copy[language];
  const from = readNewsLocation(await searchParams);
  const { page, ...filters } = from;
  const { q, type, section, activity } = filters;
  const { notices, posts, total, totalPages, showOverview } = await getNewsListing(filters, page);
  const dateFormatter = new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { year: "numeric", month: "long", day: "numeric" });
  const listProps = { locale, dateFormatter, from };
  const cardHeading = activity ? activityNewsTitles[activity][language] : section ? POST_SECTION_LABELS[section][language] : copy.latest;
  const tabs = sections.map((value) => ({
    href: newsHref({ q, type, section: value }),
    label: value ? POST_SECTION_LABELS[value][language] : copy.sectionAll,
    current: section === value,
  }));
  const pageNumbers = [1, page - 1, page, page + 1, totalPages]
    .filter((value, index, values) => value >= 1 && value <= totalPages && values.indexOf(value) === index)
    .sort((a, b) => a - b);

  return (
    <main className={`flex-1 bg-background ${en ? "wrap-break-word" : "break-keep wrap-break-word"}`}>
      <SectionHeader title={copy.title} navLabel={copy.filterLabel} tabs={tabs} />

      <div className={`${publicPageWidth} pt-8 pb-16`}>
        <form action={searchNews.bind(null, locale)} role="search" className="relative ml-auto w-[260px] max-w-full">
          <CsrfField />
          {section && <input type="hidden" name="section" value={section} />}
          {type && <input type="hidden" name="type" value={type} />}
          {activity && <input type="hidden" name="activity" value={activity} />}
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="pointer-events-none absolute top-1/2 left-3 size-[17px] -translate-y-1/2 text-muted">
            <circle cx="10.75" cy="10.75" r="6.25" /><path d="m15.25 15.25 4 4" />
          </svg>
          <input
            key={q ?? ""}
            type="search"
            name="q"
            aria-label={copy.searchLabel}
            defaultValue={q ?? ""}
            placeholder={copy.searchPlaceholder}
            className={`h-10 min-h-0! w-full appearance-none rounded-md! border-[#E1E6EF]! py-0! pl-9! [&::-webkit-search-cancel-button]:hidden ${q ? "pr-10!" : "pr-3!"}`}
          />
          {q && (
            <Link href={newsHref({ section, type, activity })} aria-label={copy.clearSearch} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted hover:text-primary-deep">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="size-4"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </Link>
          )}
          <button type="submit" tabIndex={-1} className="sr-only">{copy.search}</button>
        </form>

        <div className="mt-8 space-y-10">
          {q && <p role="status" className="text-sm text-muted">{en ? `${total} ${total === 1 ? "result" : "results"} for ‘${q}’` : `'${q}' 검색 결과 ${total}건`}</p>}
          {notices.length > 0 && (
            <section aria-labelledby="news-notices">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="news-notices" className={headingClass}>{POST_SECTION_LABELS.notice[language]}</h2>
                <Link href={newsHref({ section: "notice", type })} className="text-sm font-semibold text-primary-deep hover:underline">{copy.viewMore}</Link>
              </div>
              <PostRows posts={notices} {...listProps} />
            </section>
          )}

          {posts.length > 0 && (q || section === "notice" ? (
            <PostRows posts={posts} {...listProps} />
          ) : (
            <section aria-labelledby="news-cards">
              <h2 id="news-cards" className={showOverview ? `${headingClass} mb-5` : "sr-only"}>
                {cardHeading}
              </h2>
              <NewsPostCards posts={posts} locale={locale} from={from} editable />
            </section>
          ))}

          {!posts.length && !notices.length && <p className="py-12 text-center text-muted">{copy.empty}</p>}

          {totalPages > 1 && (
            <nav aria-label={en ? "News pages" : "소식 페이지"} className="flex justify-center gap-1 text-sm">
              {pageNumbers.map((number, index) => (
                <div key={number} className="flex items-center gap-1">
                  {index > 0 && number - pageNumbers[index - 1] > 1 && <span aria-hidden="true" className="px-2 text-muted">…</span>}
                  <Link
                    href={newsHref({ ...filters, page: number })}
                    aria-label={en ? `Page ${number}` : `${number}페이지`}
                    aria-current={number === page ? "page" : undefined}
                    className={`grid size-10 place-items-center rounded-md font-medium hover:bg-[#EEF1F6] ${number === page ? "bg-[#EEF1F6] font-bold text-primary-deep" : "text-muted"}`}
                  >{number}</Link>
                </div>
              ))}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
