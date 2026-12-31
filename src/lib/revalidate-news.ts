import { revalidatePath } from "next/cache";
import { routing } from "@/i18n/routing";

/**
 * 관리자가 소식 글을 쓰거나 고치거나 지운 뒤, 그 글이 박혀 있는 캐시된 페이지를 버린다.
 *
 * 필요한 이유는 메인 페이지(`/[locale]`) 하나다 — 이 페이지는 SSG라 빌드 시점의 DB 조회
 * 결과가 HTML에 그대로 들어간다. 이걸 무효화하지 않으면 **DB에서 지운 글이 다음 배포까지
 * 메인의 공지/새소식 목록에 계속 보인다**(2026-11-25에 실제로 발생한 버그).
 *
 * 관리자는 한쪽 로케일 화면에서만 작업하지만 공개 페이지는 ko/en 두 벌이 따로 캐시되므로
 * **항상 두 로케일을 같이 버려야 한다** — 한쪽만 하면 반대 언어 페이지에 유령 글이 남는다.
 *
 * `/news`와 `/news/[id]`는 현재 둘 다 동적 렌더링(`npm run build` 출력에서 `ƒ`)이라
 * 매 요청마다 DB를 새로 읽고, 따라서 아래 호출은 사실상 no-op이다. 그래도 같이 버리는 건
 * 나중에 그 라우트에 `revalidate`가 붙거나 `generateStaticParams`가 생겨 캐시되기
 * 시작해도 조용히 낡지 않게 하려는 것 — 비용이 없는 보험이다.
 */
export function revalidateNewsCache(id?: number) {
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/news`);
    if (id !== undefined) {
      revalidatePath(`/${locale}/news/${id}`);
    }
  }
}
