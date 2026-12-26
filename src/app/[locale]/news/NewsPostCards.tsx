import { AdminEditButton } from "@/components/write/AdminEditButton";
import { Link } from "@/i18n/navigation";
import { localize } from "@/lib/localized-text";
import { newsTypeLabel } from "@/lib/news-presentation";
import { NewsCardPhoto } from "./NewsCardPhoto";
import { newsPostHref, type NewsLocation, type NewsPost } from "./news-view";

type Props = {
  posts: NewsPost[];
  locale: string;
  from: NewsLocation;
  editable?: boolean;
};

export function NewsPostCards({ posts, locale, from, editable }: Props) {
  const dateFormatter = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ko-KR", { year: "numeric", month: "long", day: "numeric" });

  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => {
        const title = localize({ ko: post.titleKo, en: post.titleEn ?? undefined }, locale);
        const type = newsTypeLabel(post.type);
        const typeLang = /[가-힣]/.test(type) ? "ko" : undefined;
        return (
          <li key={post.id} className="min-w-0">
            <Link href={newsPostHref(post.id, from)} className="group block">
              <div className="relative grid aspect-video place-items-center overflow-hidden rounded-xl bg-[#EEF1F6]">
                {post.photo ? (
                  <NewsCardPhoto src={post.photo} />
                ) : (
                  <span className="px-4 text-center text-sm font-semibold text-primary-deep" lang={typeLang}>{type}</span>
                )}
              </div>
              <p className="mt-4 text-sm font-medium text-primary-deep" lang={typeLang}>{type}</p>
              <h3 className="mt-1 line-clamp-2 text-xl leading-snug font-bold text-primary-deep group-hover:text-primary" lang={title.lang}>{title.text}</h3>
              <time className="mt-2 block text-sm text-muted" dateTime={post.publishedAt.toISOString()}>{dateFormatter.format(post.publishedAt)}</time>
            </Link>
            {editable && <AdminEditButton postId={post.id} />}
          </li>
        );
      })}
    </ul>
  );
}
