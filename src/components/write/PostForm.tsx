import { getTranslations } from "next-intl/server";
import { PostEditor } from "./PostEditor";
import { PostFormFooter } from "./PostFormFooter";
import { CsrfField } from "@/components/CsrfField";
import { POST_SECTIONS, POST_SECTION_LABELS, type PostSection } from "@/lib/post-sections";

const ACTIVITY_TYPE_PRESETS = ["교류", "사회공헌"] as const;

type Props = {
  action: (formData: FormData) => void;
  types: string[];
  submitLabel: string;
  error?: string;
  defaultValues?: {
    type?: string;
    section?: PostSection;
    titleKo?: string;
    titleEn?: string;
    bodyKo?: string;
    bodyEn?: string;
    authorName?: string;
    publishedAt?: string;
    photo?: string;
  };
};

function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export async function PostForm({ action, types, submitLabel, error, defaultValues = {} }: Props) {
  const t = await getTranslations("AdminArea");

  return (
    <>
      {error && (
        <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {t(error === "photo" ? "photoInvalid" : "requiredError")}
        </p>
      )}
      <form action={action} className="flex flex-col gap-6">
        <CsrfField />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor="section">{t("section")}</label>
            <select id="section" name="section" required defaultValue={defaultValues.section ?? "notice"}>
              {POST_SECTIONS.map((section) => (
                <option key={section} value={section}>{POST_SECTION_LABELS[section].ko}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor="type">{t("category")}</label>
            <input
              id="type"
              name="type"
              list="post-types"
              required
              maxLength={80}
              defaultValue={defaultValues.type}
              placeholder={t("categoryPlaceholder")}
            />
            <datalist id="post-types">
              {[...new Set([...types, ...ACTIVITY_TYPE_PRESETS])].map((type) => <option key={type} value={type} />)}
            </datalist>
          </div>
        </div>
        <p className="-mt-3 text-xs leading-5 text-muted">{t("sectionHint")}</p>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium" htmlFor="title_ko">
            {t("titleKo")}
          </label>
          <input
            id="title_ko"
            name="title_ko"
            required
            maxLength={200}
            defaultValue={defaultValues.titleKo}
            className="min-h-11 border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium" htmlFor="title_en">
            {t("titleEn")}
          </label>
          <input
            id="title_en"
            name="title_en"
            maxLength={200}
            defaultValue={defaultValues.titleEn}
            className="min-h-11 border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">{t("bodyKo")}</label>
          <PostEditor name="body_ko" defaultValue={defaultValues.bodyKo} />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">{t("bodyEn")}</label>
          <PostEditor name="body_en" defaultValue={defaultValues.bodyEn} />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium" htmlFor="author_name">
            {t("authorName")}
          </label>
          <input
            id="author_name"
            name="author_name"
            defaultValue={defaultValues.authorName}
            className="min-h-11 w-full border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none sm:w-72"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium" htmlFor="published_at">
            {t("publishedAt")}
          </label>
          <input
            id="published_at"
            name="published_at"
            type="date"
            required
            defaultValue={defaultValues.publishedAt ?? todayDateString()}
            className="min-h-11 w-full border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none sm:w-72"
          />
        </div>

        <PostFormFooter initialPhoto={defaultValues.photo} submitLabel={submitLabel} />
      </form>
    </>
  );
}
