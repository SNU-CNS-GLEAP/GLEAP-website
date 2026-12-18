"use server";

import { redirect } from "next/navigation";
import { deletePost } from "@/lib/posts";
import { assertCsrfToken } from "@/lib/csrf";
import { revalidateNewsCache } from "@/lib/revalidate-news";

export async function deletePostAction(locale: string, id: number, formData: FormData) {
  await assertCsrfToken(formData);
  await deletePost(id);
  // redirect()는 예외를 던지므로 반드시 그 전에 캐시를 버려야 한다.
  revalidateNewsCache(id);
  redirect(`/${locale}/write/news`);
}
