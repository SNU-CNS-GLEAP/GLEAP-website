import { roster } from "@/lib/member-roster";
import { COHORT_PATTERN, invitationStatus } from "@/lib/member-policy";
import { currentCohorts } from "@/content/members";
import { dismissLinkRequest, editMemberAccess, restoreMemberAccess, approveMemberEmail, removeMemberAccess, resendMemberInvitation } from "../community/actions";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CsrfField } from "@/components/CsrfField";
import { requireMember } from "@/lib/member-auth";
import { getLinkRequests, getMemberAccessList } from "@/lib/member-community";
import { linksSnippet } from "@/lib/member-links";
import { isMemberEmailConfigured } from "@/lib/member-email";
import { ConfirmSubmitButton } from "@/components/write/ConfirmSubmitButton";
import { RosterSelect } from "@/components/member/RosterSelect";
import { MemberPortalHeader } from "@/components/member/MemberPortalHeader";

type Props = { searchParams: Promise<{status?: string}>; params: Promise<{ locale: string }> };

function cohortOrder(cohort: string) {
  const matched = cohort.match(/^\s*(\d+)/);
  return matched ? Number(matched[1]) : null;
}

export default async function MemberAdminPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("MemberArea");
  const member = await requireMember(locale);
  if (member.role !== "admin") {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
        <h1 className="text-2xl font-semibold">{t("accessDenied")}</h1>
        <p className="text-muted">{t("accessDeniedDescription")}</p>
        <Link href="/member" className="text-primary">{t("returnMemberHome")}</Link>
      </main>
    );
  }

  const [approvedMembers, linkRequests, linkLabel] = await Promise.all([
    getMemberAccessList(), getLinkRequests(), getTranslations("MemberCard"),
  ]);
  const status = (await searchParams).status;
  const showStatus = status && ["saved", "sent", "failed", "duplicate", "unavailable", "unsent", "suspended", "protected", "unconfigured", "dismissed", "cohort"].includes(status);
  const options = roster.map(({ id, name, cohort, email }) => ({ id, name, cohort, email }));
  const emailConfigured = isMemberEmailConfigured();
  const unassignedCohort = t("unassignedCohort");
  const membersByCohort = new Map<string, typeof approvedMembers>();

  for (const approved of approvedMembers) {
    const cohort = approved.cohort || approved.registeredCohort || unassignedCohort;
    const members = membersByCohort.get(cohort) ?? [];
    members.push(approved);
    membersByCohort.set(cohort, members);
  }

  // 기수 안에서는 이름 가나다순. 이름이 아직 없는 회원은 맨 아래에 이메일순으로 둔다.
  for (const members of membersByCohort.values()) {
    members.sort((left, right) =>
      Number(!left.registeredName) - Number(!right.registeredName) ||
      (left.registeredName ?? "").localeCompare(right.registeredName ?? "", "ko") ||
      left.email.localeCompare(right.email));
  }

  const cohortGroups = [...membersByCohort.entries()].sort(([left], [right]) => {
    if (left === unassignedCohort) return 1;
    if (right === unassignedCohort) return -1;

    const leftOrder = cohortOrder(left);
    const rightOrder = cohortOrder(right);
    if (leftOrder !== null && rightOrder !== null && leftOrder !== rightOrder) {
      return rightOrder - leftOrder;
    }

    return left.localeCompare(right, locale);
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10 sm:py-14">
      <MemberPortalHeader
        kicker={t("adminKicker")}
        title={t("adminTitle")}
        description={t("adminDescription")}
        index="A"
        actions={<Link href="/member" className="text-[.68rem] font-semibold uppercase tracking-[.16em] text-white/70 hover:text-accent">{t("backMemberHome")}</Link>}
      />

      <div className="flex flex-col gap-8 border-x border-b border-border bg-white p-6 sm:p-9">

      {showStatus && <p className="border-l-2 border-primary bg-surface p-4" role="status">{t(`status_${status}`)}</p>}
      {/* 발송 시스템 상태 카드 */}
      <div className={`border-l-2 p-4 text-sm ${emailConfigured ? "border-emerald-500 bg-emerald-50/50 text-emerald-900" : "border-accent bg-accent-soft text-primary-deep"}`}>
        <div className="flex items-center gap-2 font-semibold">
          <span>{emailConfigured ? `✅ ${t("emailConnected")}` : `ⓘ ${t("emailPending")}`}</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {emailConfigured
            ? t("emailConnectedDescription")
            : t("emailPendingDescription")}
        </p>
      </div>

      {/* 신규 회원 승인 및 초대 폼 */}
      <form action={approveMemberEmail.bind(null, locale)} className="flex flex-col gap-5 border border-border bg-white p-6">
        <CsrfField />
        <h2 className="font-serif text-xl font-normal text-primary-deep">{t("inviteTitle")}</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RosterSelect options={options} label={t("rosterLabel")} noneLabel={t("rosterNone")} className="min-h-11 border border-border px-3" />
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("nameLabel")}
            <input
              name="name"
              type="text"
              required
              maxLength={80}
              placeholder={t("namePlaceholder")}
              className="min-h-11 border border-border px-3 font-normal focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("cohort")}
            <input
              name="cohort"
              type="text"
              maxLength={40}
              pattern={COHORT_PATTERN}
              title={t("status_cohort")}
              placeholder={t("cohortPlaceholder")}
              defaultValue={String(Math.max(...currentCohorts.map((c) => c.id)))}
              className="min-h-11 border border-border px-3 font-normal focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2 lg:col-span-2">
            {t("emailLabel")}
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              placeholder="member@snu.ac.kr"
              className="min-h-11 border border-border px-3 font-normal focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              {t("role")}
              <select
                name="role"
                defaultValue="member"
                className="rounded-lg border border-border px-3 py-1.5 font-normal focus:border-primary focus:outline-none"
              >
                <option value="member">{t("memberRole")}</option>
                <option value="admin">{t("adminRole")}</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                name="sendInvite"
                type="checkbox"
                defaultChecked={true}
                className="h-4 w-4 rounded border-border text-primary"
              />
              {t("sendInvitation")}
            </label>
          </div>

          <button
            type="submit"
            className="form-button-primary w-fit"
          >
            {t("approveInvitation")}
          </button>
        </div>
      </form>

      {/* 전체 공개 수정 요청. 공개 페이지는 cohorts 파일만 보므로 편집자가 파일을 고쳐야 반영된다. */}
      {linkRequests.length > 0 && (
        <section className="border border-border bg-white">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-semibold text-foreground">{t("linkRequestsTitle", { count: linkRequests.length })}</h2>
            <p className="mt-1 text-xs leading-5 text-muted">{t("linkRequestsHint")}</p>
          </div>
          <div className="divide-y divide-border">
            {linkRequests.map((request) => (
              <div key={request.userId} className="flex flex-col gap-3 p-5 text-sm">
                <p className="font-semibold">
                  {request.person ? `${request.person.cohort} · ${request.person.name}` : request.name}
                  <span className="ml-2 font-normal text-muted">({request.email})</span>
                </p>
                {request.person ? <>
                  <ul className="flex flex-col gap-1 wrap-anywhere">
                    {request.changes.map(({ type, from, to }) => (
                      <li key={type}>
                        <span className="font-medium">{linkLabel(type)}</span>:{" "}
                        <span className="text-muted">{from ?? t("linkNone")}</span> →{" "}
                        {to ? <a href={to} target="_blank" rel="noopener noreferrer" className="text-primary underline">{to}</a> : t("linkRemoved")}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted">{`src/content/members/cohorts/${String(request.person.cohort).padStart(2, "0")}.ts`}</p>
                  <pre className="overflow-x-auto bg-surface p-3 text-xs select-all">{linksSnippet(request.links) || t("linkRemoveLine")}</pre>
                </> : <p className="text-red-700">{t("linkRequestUnlinked")}</p>}
                <form action={dismissLinkRequest.bind(null, locale, request.userId)}>
                  <CsrfField />
                  <ConfirmSubmitButton className="text-muted underline" confirmMessage={t("linkDismissConfirm")}>{t("linkDismiss")}</ConfirmSubmitButton>
                </form>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 승인 목록 테이블 */}
      <section className="border border-border bg-white">
        <div className="border-b border-border px-6 py-4">
          <h2 className="font-semibold text-foreground">{t("approvedList", { count: approvedMembers.length })}</h2>
        </div>
        <div className="space-y-6 p-4 sm:p-6">
          {approvedMembers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{t("emptyApproved")}</p>
          ) : (
            cohortGroups.map(([cohort, members]) => (
              <section key={cohort} className="overflow-hidden border border-border">
                <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
                  <h3 className="font-semibold text-foreground">{cohort}</h3>
                  <span className="text-xs text-muted">{t("cohortMemberCount", { count: members.length })}</span>
                </div>
                <div className="divide-y divide-border">
                  {members.map((approved) => (
                    <div key={approved.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {approved.registeredName || t("notRegistered")}
                          </span>
                          <span className="text-sm text-muted">({approved.email})</span>
                          <span className={`rounded px-2 py-0.5 text-xs font-medium ${approved.role === "admin" ? "bg-accent-soft text-primary" : "bg-surface text-muted"}`}>
                            {approved.role === "admin" ? t("adminRole") : t("memberRole")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted">
                          <span>{t(`status_${invitationStatus(approved)}`)}</span>
                        </div>
                        {!approved.suspendedAt && (
                          <details className="mt-2 text-sm">
                            <summary className="cursor-pointer text-primary">{t("editAccess")}</summary>
                            <form className="mt-3 grid gap-3" action={editMemberAccess.bind(null, locale, approved.id)}>
                              <CsrfField />
                              <RosterSelect options={options} label={t("rosterLabel")} noneLabel={t("rosterNone")} defaultValue={approved.rosterId ?? ""} keepExisting className="block w-full border p-2" />
                              <label>{t("nameLabel")}<input className="block w-full border p-2" name="name" required maxLength={80} defaultValue={approved.registeredName ?? ""} /></label>
                              <label>{t("cohort")}<input className="block w-full border p-2" name="cohort" maxLength={40} pattern={COHORT_PATTERN} title={t("status_cohort")} defaultValue={approved.cohort ?? approved.registeredCohort ?? ""} /></label>
                              <label>{t("role")}
                                <select className="block w-full border p-2" name="role" defaultValue={approved.role}>
                                  <option value="member">{t("memberRole")}</option>
                                  <option value="admin">{t("adminRole")}</option>
                                </select>
                              </label>
                              <ConfirmSubmitButton className="form-button-primary" confirmMessage={t("confirmEdit")}>{t("saveAccess")}</ConfirmSubmitButton>
                            </form>
                          </details>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {approved.suspendedAt ? (
                          <form action={restoreMemberAccess.bind(null, locale, approved.id)}>
                            <CsrfField />
                            <ConfirmSubmitButton className="text-primary" confirmMessage={t("restoreConfirm")}>{t("restore")}</ConfirmSubmitButton>
                          </form>
                        ) : <>
                          {!approved.verifiedAt && <form action={resendMemberInvitation.bind(null, locale, approved.email)}>
                            <CsrfField />
                            <button type="submit" disabled={!emailConfigured} className="rounded border p-2 disabled:opacity-40">{t("resend")}</button>
                          </form>}
                          {approved.email !== "snucnsgleap@gmail.com" && approved.email !== member.user.email.toLowerCase() && (
                            <form action={removeMemberAccess.bind(null, locale, approved.email)}>
                              <CsrfField />
                              <ConfirmSubmitButton confirmMessage={t("removeConfirm", { email: approved.email })} className="text-red-700">
                                {t("remove")}
                              </ConfirmSubmitButton>
                            </form>
                          )}
                        </>}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </section>
      </div>
    </main>
  );
}
