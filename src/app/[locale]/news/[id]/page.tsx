import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localize } from "@/lib/localized-text";
import { getPost } from "@/lib/posts";
import { AdminEditButton } from "@/components/write/AdminEditButton";
import { publicPageWidth } from "@/components/SectionHeader";
import { excerpt } from "@/lib/text";
import { localizedAlternates } from "@/lib/site-metadata";
import { defaultNewsContent } from "@/content/managed-site";
import { isPostSection, POST_SECTION_LABELS } from "@/lib/post-sections";
import { isPreviewNews, newsTypeLabel } from "@/lib/news-presentation";
import { getNewsNeighbors, newsHref, newsPostHref, readNewsLocation } from "../news-view";
import { NewsArticleBody } from "./NewsArticleBody";

type Props = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) return {};

  const post = await getPost(postId);
  if (!post || isPreviewNews(post)) return { robots: { index: false } };
  const title = localize({ ko: post.titleKo, en: post.titleEn ?? undefined }, locale);
  const body = localize({ ko: post.bodyKo, en: post.bodyEn ?? undefined }, locale);

  return {
    title: title.text,
    description: excerpt(body.text, 155),
    alternates: localizedAlternates(locale, `/news/${post.id}`),
  };
}

export default async function NewsDetailPage({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const language = locale === "en" ? "en" : "ko";
  const en = language === "en";
  const copy = defaultNewsContent.copy[language];
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();

  const post = await getPost(postId);
  if (!post || isPreviewNews(post)) notFound();

  const section = isPostSection(post.section) ? post.section : undefined;
  const query = await searchParams;
  const from = readNewsLocation(query);
  const back = { ...from, section: query.section === "all" ? undefined : from.section ?? section };
  const { older, newer } = section ? await getNewsNeighbors(post.id, section) : {};
  const adjacentPosts = [
    { post: older, label: copy.prev },
    { post: newer, label: copy.next },
  ];
  const title = localize({ ko: post.titleKo, en: post.titleEn ?? undefined }, locale);
  const body = localize({ ko: post.bodyKo, en: post.bodyEn ?? undefined }, locale);
  const type = newsTypeLabel(post.type);
  const sectionLabel = section && POST_SECTION_LABELS[section][language];
  const missingEnglish = en && (title.lang === "ko" || body.lang === "ko");
  const dateFormatter = new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className={`flex-1 bg-background ${en ? "wrap-break-word" : "break-keep wrap-break-word"}`}>
      <div className={`${publicPageWidth} pt-12 pb-16 md:pt-16`}>
        <article className="mx-auto max-w-[720px]" aria-labelledby="news-title">
          <header className="border-b border-[#E1E6EF] pb-6">
            <p className="text-sm font-semibold text-primary">
              {sectionLabel && <span>{sectionLabel}</span>}
              {type && type !== sectionLabel && (
                <>{sectionLabel && " · "}<span lang={/[가-힣]/.test(type) ? "ko" : undefined}>{type}</span></>
              )}
            </p>
            <h1 id="news-title" className="mt-3 text-4xl leading-tight font-bold tracking-tight text-primary-deep" lang={title.lang}>{title.text}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-[15px] text-muted">
              <time dateTime={post.publishedAt.toISOString()}>{dateFormatter.format(post.publishedAt)}</time>
              <AdminEditButton postId={post.id} />
            </div>
          </header>

          {missingEnglish && <p className="mt-6 rounded-md bg-[#EEF1F6] px-4 py-3 text-sm text-muted">{copy.noEnglishNotice}</p>}

          <NewsArticleBody text={body.text} lang={body.lang} locale={locale} />
        </article>

        <nav aria-label={en ? "Article navigation" : "글 이동"} className="mx-auto mt-10 max-w-[720px] border-t border-[#E1E6EF] pt-6">
          {(older || newer) && (
            <ul className="grid grid-cols-2 gap-x-6">
              {adjacentPosts.map(({ post: neighbor, label }, index) => {
                if (!neighbor) return null;
                const neighborTitle = localize({ ko: neighbor.titleKo, en: neighbor.titleEn ?? undefined }, locale);
                return (
                  <li key={neighbor.id} className={index === 1 ? "col-start-2 min-w-0 text-right" : "min-w-0"}>
                    <Link href={newsPostHref(neighbor.id, back)} className="group inline-block">
                      <span className="block text-sm text-muted">{label}</span>
                      <span className="mt-1 block font-semibold text-primary-deep group-hover:underline" lang={neighborTitle.lang}>{neighborTitle.text}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-6 flex justify-center">
            <Link href={newsHref(back)} className="inline-flex min-h-10 items-center rounded-md border border-[#E1E6EF] px-4 text-sm font-semibold text-primary-deep hover:bg-[#EEF1F6]">{copy.backToList}</Link>
          </div>
        </nav>
      </div>
    </main>
  );
}
