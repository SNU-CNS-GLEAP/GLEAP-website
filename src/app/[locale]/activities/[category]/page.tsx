import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { publicPageWidth } from "@/components/SectionHeader";
import { ActivitySectionHeader } from "@/components/ActivitySectionHeader";
import { activityCategories, type ActivityPhoto } from "@/content/activities";
import { Link } from "@/i18n/navigation";
import { activityNewsTitles, matchesActivityNewsType } from "@/lib/activity-news";
import { localize } from "@/lib/localized-text";
import { isPreviewNews } from "@/lib/news-presentation";
import { localizedAlternates } from "@/lib/site-metadata";
import { NewsPostCards } from "../../news/NewsPostCards";
import { newsHref, type NewsLocation, type NewsPost } from "../../news/news-view";

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

// Keep the latest published list fresh without rebuilding the program descriptions on every request.
export const revalidate = 60;

export function generateStaticParams() {
  return activityCategories.map((category) => ({ category: category.id }));
}

async function getRelatedPublishedPosts({ section, activity }: NewsLocation) {
  try {
    const { getPosts } = await import("@/lib/posts");
    const published: NewsPost[] = [];
    const now = Date.now();
    const isRelated = (post: NewsPost) => post.publishedAt.getTime() <= now && !isPreviewNews(post)
      && (!activity || matchesActivityNewsType(post.type, activity));

    for (let page = 1; published.length < 3; page++) {
      const result = await getPosts({ page, section });
      published.push(...result.posts.filter(isRelated));
      if (page >= result.totalPages) break;
    }
    return published.slice(0, 3);
  } catch {
    return [];
  }
}

function ProgramPhoto({ photo, locale }: { photo: ActivityPhoto; locale: string }) {
  const alt = localize(photo.alt, locale);
  const frame = "relative aspect-video w-full overflow-hidden rounded-xl";
  const sheet = photo.coverSheet;

  if (sheet) {
    return (
      <figure className={`${frame} grid content-center bg-[#EEF1F6] p-2`} role="img" aria-label={alt.text} lang={alt.lang}>
        <div className="grid grid-cols-4 gap-2" aria-hidden="true">
          {sheet.covers.map((cover) => (
            <div
              key={`${cover.left}-${cover.top}`}
              className="bg-no-repeat"
              style={{
                aspectRatio: `${cover.width} / ${cover.height}`,
                backgroundImage: `url("${photo.src}")`,
                backgroundSize: `${sheet.width / cover.width * 100}% ${sheet.height / cover.height * 100}%`,
                backgroundPosition: `${cover.left / (sheet.width - cover.width) * 100}% ${cover.top / (sheet.height - cover.height) * 100}%`,
              }}
            />
          ))}
        </div>
      </figure>
    );
  }

  return (
    <figure className={frame}>
      <Image
        src={photo.src}
        alt={alt.text}
        lang={alt.lang}
        fill
        sizes="(min-width: 94rem) 634px, (min-width: 80rem) calc(45vw - 43.2px), (min-width: 48rem) calc(45vw - 36px), calc(100vw - 48px)"
        className="object-cover"
        style={photo.cropPosition ? { objectPosition: photo.cropPosition } : undefined}
      />
    </figure>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category: categoryId } = await params;
  const category = activityCategories.find((item) => item.id === categoryId);
  if (!category) return {};

  return {
    title: localize(category.title, locale).text,
    description: localize(category.description, locale).text,
    alternates: localizedAlternates(locale, `/activities/${category.id}`),
  };
}

export default async function ActivityCategoryPage({ params }: Props) {
  const { locale, category: categoryId } = await params;
  setRequestLocale(locale);
  const category = activityCategories.find((item) => item.id === categoryId);
  if (!category) notFound();

  const isEnglish = locale === "en";
  const filters: NewsLocation = category.id === "academic"
    ? { section: "academic" }
    : { section: "activity", activity: category.id };
  const relatedPosts = await getRelatedPublishedPosts(filters);
  const relatedTitle = activityNewsTitles[category.id][isEnglish ? "en" : "ko"];

  return (
    <main className={`flex-1 bg-background ${isEnglish ? "" : "break-keep wrap-break-word"}`}>
      <ActivitySectionHeader locale={locale} current={category.id} />

      <div className={`${publicPageWidth} pt-[clamp(2rem,4.5vw,4.5rem)] ${relatedPosts.length ? "pb-24" : "pb-[clamp(2rem,4.5vw,4.5rem)]"}`}>
        <div className="flex flex-col gap-18">
          {category.programs.map((program) => {
            const name = localize(program.name, locale);
            const detail = program.description && localize(program.description, locale);
            return (
              <section
                key={program.name.ko}
                className={program.photo ? "grid items-center gap-5 md:grid-cols-[45%_minmax(0,1fr)] md:gap-14" : "border-t border-[#E1E6EF] pt-6"}
              >
                {program.photo && <ProgramPhoto photo={program.photo} locale={locale} />}
                <div>
                  <h2 className="text-[28px] leading-tight font-bold text-primary-deep" lang={name.lang}>{name.text}</h2>
                  {detail && <p className="mt-3 text-lg leading-[1.7] text-muted" lang={detail.lang}>{detail.text}</p>}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {relatedPosts.length > 0 && (
        <section className="bg-[#F1F4F9]" aria-labelledby="related-activity-news">
          <div className={`${publicPageWidth} py-16`}>
            <div className="mb-7 flex items-center justify-between gap-4">
              <h2 id="related-activity-news" className="text-2xl leading-tight font-bold text-primary-deep">{relatedTitle}</h2>
              <Link href={newsHref(filters)} className="flex shrink-0 items-center gap-2 text-[15px] font-semibold text-primary hover:underline">
                {isEnglish ? "View all" : "전체 보기"} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <NewsPostCards posts={relatedPosts} locale={locale} from={filters} />
          </div>
        </section>
      )}
    </main>
  );
}
