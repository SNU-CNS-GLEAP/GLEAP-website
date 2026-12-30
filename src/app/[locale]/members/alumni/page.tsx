import { setRequestLocale } from "next-intl/server";
import { ALUMNI_HREF } from "@/content/members";
import { redirect } from "@/i18n/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

// 명단은 기수별 페이지(/members/alumni/[id])에만 있다. 이미 공유된 주소가 계속 열리도록
// 가장 최근 alumni 기수로 넘긴다.
export default async function AlumniPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect({ href: ALUMNI_HREF, locale });
}
