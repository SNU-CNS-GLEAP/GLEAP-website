import { activityCategories, type ActivityCategoryId } from "@/content/activities";

export type ActivityNewsFilter = Exclude<ActivityCategoryId, "academic">;

export const activityNewsTitles = {
  academic: { ko: "학술 소식", en: "Academic News" },
  social: { ko: "사회공헌 소식", en: "Social Impact News" },
  exchange: { ko: "교류 소식", en: "Exchange News" },
};

const alternateTags: Record<ActivityNewsFilter, string[]> = {
  social: ["Social Outreach", "Social Contribution", "Science Concert", "글리밍", "GLEAMING"],
  exchange: ["국내 교류", "해외 교류", "학생 교류", "해외탐방", "글립의 밤", "GLEAP Night"],
};

export function isActivityNewsFilter(value: string): value is ActivityNewsFilter {
  return value === "social" || value === "exchange";
}

function normalizeTag(tag: string) {
  return tag.normalize("NFKC").toLowerCase().replace(/[\s#_\p{Pd}\p{Ps}\p{Pe}]+/gu, "");
}

const activityTags = new Map<ActivityNewsFilter, Set<string>>();
for (const { id, title, programs } of activityCategories) {
  if (!isActivityNewsFilter(id)) continue;

  const names = [...Object.values(title), ...programs.flatMap(({ name }) => Object.values(name)), ...alternateTags[id]];
  activityTags.set(id, new Set(names.map(normalizeTag)));
}

export function matchesActivityNewsType(type: string, activity: ActivityNewsFilter) {
  const tags = activityTags.get(activity);
  return type.normalize("NFKC").split(/[,;:|/·\n]|\s+(?=#)/u).some((tag) => tags?.has(normalizeTag(tag)));
}
