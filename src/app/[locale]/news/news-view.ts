import type { getPosts } from "@/lib/posts";
import { isActivityNewsFilter, matchesActivityNewsType, type ActivityNewsFilter } from "@/lib/activity-news";
import { isPreviewNews } from "@/lib/news-presentation";
import { isPostSection, type PostSection } from "@/lib/post-sections";

type Filters = Omit<Parameters<typeof getPosts>[0], "page">;
type NewsFilters = Filters & { activity?: ActivityNewsFilter };
export type NewsLocation = NewsFilters & { page?: number };
export type NewsPost = Awaited<ReturnType<typeof getPosts>>["posts"][number];

function visiblePosts(posts: NewsPost[]) {
  return posts.filter((post) => !isPreviewNews(post));
}

export async function getNewsListing({ activity, ...filters }: NewsFilters, page: number) {
  const pageSize = filters.section === "notice" ? 10 : 9;
  const start = (page - 1) * pageSize;
  const showOverview = !filters.section && !filters.q;
  const notices: NewsPost[] = [];
  const posts: NewsPost[] = [];
  let total = 0;
  const now = Date.now();

  function collect(rows: NewsPost[]) {
    for (const post of visiblePosts(rows)) {
      if (activity && (!matchesActivityNewsType(post.type, activity) || post.publishedAt.getTime() > now)) continue;
      if (showOverview && post.section === "notice") {
        if (notices.length < 3) notices.push(post);
      } else {
        if (total >= start && posts.length < pageSize) posts.push(post);
        total++;
      }
    }
  }

  try {
    const { getPosts } = await import("@/lib/posts");
    const first = await getPosts({ ...filters, page: 1 });
    collect(first.posts);
    // Keep the storage pagination intact while the public list uses smaller pages.
    for (let offset = 2; offset <= first.totalPages; offset += 4) {
      const end = Math.min(offset + 4, first.totalPages + 1);
      const batches = await Promise.all(Array.from({ length: end - offset }, (_, index) =>
        getPosts({ ...filters, page: offset + index }),
      ));
      for (const result of batches) collect(result.posts);
    }
    return { notices, posts, total, totalPages: Math.ceil(total / pageSize), showOverview };
  } catch {
    return { notices: [], posts: [], total: 0, totalPages: 0, showOverview };
  }
}

export async function getNewsNeighbors(id: number, section: PostSection) {
  let newer: NewsPost | undefined;
  let found = false;

  try {
    const { getPosts } = await import("@/lib/posts");
    let page = 1;
    let totalPages: number;
    do {
      const result = await getPosts({ page, section });
      totalPages = result.totalPages;
      for (const post of visiblePosts(result.posts)) {
        if (found) return { older: post, newer };
        if (post.id === id) found = true;
        else newer = post;
      }
      page++;
    } while (page <= totalPages);
  } catch {
    return {};
  }
  return found ? { newer } : {};
}

export function readNewsLocation(params: Record<string, string | string[] | undefined>) {
  const q = typeof params.q === "string" ? params.q.trim() || undefined : undefined;
  const type = typeof params.type === "string" ? params.type.trim() || undefined : undefined;
  const sectionRaw = typeof params.section === "string" ? params.section.trim() : "";
  const section = isPostSection(sectionRaw) ? sectionRaw : undefined;
  const activity = section === "activity" && typeof params.activity === "string" && isActivityNewsFilter(params.activity)
    ? params.activity
    : undefined;
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 ? requestedPage : 1;
  return { q, type, section, page, activity };
}

function newsParams(filters: NewsLocation) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.type) params.set("type", filters.type);
  if (filters.section) params.set("section", filters.section);
  if (filters.section === "activity" && filters.activity) params.set("activity", filters.activity);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params;
}

export function newsHref(filters: NewsLocation = {}) {
  const search = newsParams(filters).toString();
  return search ? `/news?${search}` : "/news";
}

export function newsPostHref(id: number, from: NewsLocation) {
  const params = newsParams(from);
  params.set("section", from.section ?? "all");
  return `/news/${id}?${params}`;
}
