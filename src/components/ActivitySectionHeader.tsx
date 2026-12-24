import { SectionHeader } from "@/components/SectionHeader";
import { activityNavigationItems, type ActivityCategoryId } from "@/content/activities";
import { defaultActivitiesContent } from "@/content/managed-site";
import { localize } from "@/lib/localized-text";

export function ActivitySectionHeader({ locale, current }: { locale: string; current?: ActivityCategoryId }) {
  const copy = defaultActivitiesContent.copy[locale === "en" ? "en" : "ko"];
  const category = activityNavigationItems.find((item) => item.id === current);
  const title = category ? localize(category.title, locale) : { text: copy.title, lang: undefined };
  const description = category ? localize(category.description, locale) : { text: copy.lede, lang: undefined };
  const tabs = activityNavigationItems.map((item) => {
    const label = localize(item.title, locale);
    return { href: `/activities/${item.id}`, label: label.text, lang: label.lang, current: item.id === current };
  });

  return (
    <SectionHeader title={title.text} titleLang={title.lang} description={description.text} descriptionLang={description.lang} navLabel={copy.title} tabs={tabs} />
  );
}
