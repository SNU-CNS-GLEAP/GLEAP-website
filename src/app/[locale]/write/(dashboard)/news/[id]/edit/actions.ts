"use server";

import { redirect } from "next/navigation";
import { isUploadedPostPhoto, updatePost } from "@/lib/posts";
import { requireAdmin } from "@/lib/auth";
import { assertCsrfToken } from "@/lib/csrf";
import { isPostSection } from "@/lib/post-sections";
import { sendPostBackupEmail } from "@/lib/post-backup-email";
import { revalidateNewsPages } from "../../revalidate";

export async function updatePostAction(locale: string, id: number, formData: FormData) {
  await requireAdmin(locale);
  await assertCsrfToken(formData);
  const type = String(formData.get("type") ?? "").trim();
  const sectionRaw = String(formData.get("section") ?? "").trim();
  const titleKo = String(formData.get("title_ko") ?? "").trim();
  const titleEn = String(formData.get("title_en") ?? "").trim();
  const bodyKo = String(formData.get("body_ko") ?? "").trim();
  const bodyEn = String(formData.get("body_en") ?? "").trim();
  const authorName = String(formData.get("author_name") ?? "").trim();
  const publishedAtRaw = String(formData.get("published_at") ?? "");
  const photo = formData.get("photo");

  if (!type || !isPostSection(sectionRaw) || !titleKo || !bodyKo) {
    redirect(`/${locale}/write/news/${id}/edit?error=1`);
  }
  if (photo !== null && photo !== "" && !isUploadedPostPhoto(photo)) {
    redirect(`/${locale}/write/news/${id}/edit?error=photo`);
  }

  const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(publishedAtRaw)
    ? new Date(`${publishedAtRaw}T00:00:00.000Z`)
    : new Date();

  await updatePost(id, {
    type,
    section: sectionRaw,
    titleKo,
    titleEn: titleEn || null,
    bodyKo,
    bodyEn: bodyEn || null,
    authorName: authorName || null,
    publishedAt,
    photo: photo === "" ? null : photo ?? undefined,
  });
  revalidateNewsPages(id);

  await sendPostBackupEmail({
    id,
    action: "updated",
    type,
    section: sectionRaw,
    titleKo,
    titleEn: titleEn || null,
    bodyKo,
    bodyEn: bodyEn || null,
    authorName: authorName || null,
    publishedAt,
  });

  // redirect()는 예외를 던지므로 반드시 그 전에 캐시를 버려야 한다.
  revalidateNewsCache(id);
  redirect(`/${locale}/news/${id}`);
}
