import { MemberProfileForm } from "@/components/member/MemberProfileForm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requestPublicLinks, updateMyProfile } from "../community/actions";
import { requireMember } from "@/lib/member-auth";
import { getCsrfToken } from "@/lib/csrf";
import { getMemberProfile } from "@/lib/member-community";
import { linkChanges } from "@/lib/member-links";
import { rosterById } from "@/lib/member-roster";
import { MemberPortalHeader } from "@/components/member/MemberPortalHeader";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ saved?: string }> };

export default async function MyMemberProfilePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("MemberArea");
  const member = await requireMember(locale);
  const profile = await getMemberProfile(member.user.id);
  const csrfToken = await getCsrfToken();
  const { saved } = await searchParams;
  // 편집자가 명단 파일을 고쳐 배포하면 두 링크가 같아지므로 요청도 끝난 것으로 본다.
  const publicLinks = profile?.rosterId ? rosterById.get(profile.rosterId)?.links : undefined;
  const requestPending = Boolean(profile?.publishLinks && linkChanges(publicLinks ?? {}, profile.links).length > 0);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-10 sm:py-14">
      <MemberPortalHeader
        kicker={t("privateArea")}
        title={t("profilePageTitle")}
        description={t("profilePageDescription")}
        index="02"
      />

      {saved === "profile" && (
        <p role="status" className="border-x border-b border-border bg-emerald-50 p-4 text-sm text-emerald-900">
          {t("profileSaved")}
        </p>
      )}

      <MemberProfileForm
        defaultValues={{
          requestPending,
          linked: Boolean(profile?.rosterId),
          assignedCohort: profile?.assignedCohort,
          name: profile?.name ?? member.user.name,
          cohort: profile?.cohort ?? "",
          bio: profile?.bio ?? "",
          interests: profile?.interests ?? [],
          links: profile?.links ?? {},
        }}
        action={updateMyProfile.bind(null, locale)}
        requestAction={requestPublicLinks.bind(null, locale)}
        csrfToken={csrfToken}
      />
    </main>
  );
}
