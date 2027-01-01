"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertCsrfToken } from "@/lib/csrf";
import { requireMember } from "@/lib/member-auth";
import { issueInvitation } from "@/lib/member-invitations";
import { assignedProfile } from "@/lib/member-roster";
import { SNSLinksOrder, type SNSLinks } from "@/content/members/types";
import { getMemberProfile } from "@/lib/member-community";
import { linkChanges, normalizeLink } from "@/lib/member-links";
import { cohortNumber } from "@/lib/member-policy";
import {
  authUsers,
  memberActivityLogs,
  memberAccess,
  memberComments,
  memberPostDislikes,
  memberPostLikes,
  memberPosts,
  memberProfiles,
} from "@/lib/schema";

// 이 파일의 함수는 폼 제출 시 서버에서만 실행된다.
// 브라우저가 권한을 주장하더라도, 실제 회원·작성자 검사는 여기서 다시 한다.

// 브라우저의 입력 검증을 우회한 요청도 막기 위해 서버에서 필수값과 길이를 다시 확인한다.
function requiredText(formData: FormData, key: string, maxLength: number) {
  const value = String(formData.get(key) ?? "").trim();
  if (!value || value.length > maxLength) throw new Error("입력 내용을 다시 확인해 주세요.");
  return value;
}

function approvedEmail(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email) || email.length > 254) {
    throw new Error("올바른 이메일 주소를 입력해 주세요.");
  }
  return email;
}

// 잘못된 주소는 브라우저에서 먼저 안내한다. 여기서는 그 검사를 우회한 요청을 막는다.
function profileLinks(formData: FormData): SNSLinks {
  const links: SNSLinks = {};
  for (const type of SNSLinksOrder) {
    const value = normalizeLink(type, String(formData.get(`link_${type}`) ?? ""));
    if (value === undefined) throw new Error("링크 주소를 다시 확인해 주세요.");
    if (value) links[type] = value;
  }
  return links;
}

// 활동 로그는 운영·문제 확인용 기록이다. 일반 회원 목록이나 게시글 화면에는 노출하지 않는다.
async function writeActivity(actorId: string, action: string, targetType: string, targetId?: string) {
  await db.insert(memberActivityLogs).values({
    actorId,
    action,
    targetType,
    targetId: targetId ?? null,
  });
}

export async function createPost(locale: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const category = formData.get("category") === "notice" ? "notice" : "free";

  // 자유글은 모든 승인 회원이 쓸 수 있지만, 공지는 운영진만 작성할 수 있다.
  if (category === "notice" && member.role !== "admin") {
    throw new Error("공지 작성 권한이 없습니다.");
  }

  const [post] = await db
    .insert(memberPosts)
    .values({
      authorId: member.user.id,
      category,
      title: requiredText(formData, "title", 200),
      content: requiredText(formData, "content", 20000),
    })
    .returning({ id: memberPosts.id });

  await writeActivity(member.user.id, "create", "member_post", post.id);
  revalidatePath(`/${locale}/member/community`);
  redirect(`/${locale}/member/community/${post.id}`);
}

export async function updatePost(locale: string, postId: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [post] = await db
    .select({ authorId: memberPosts.authorId, category: memberPosts.category })
    .from(memberPosts)
    .where(eq(memberPosts.id, postId))
    .limit(1);

  // URL이나 폼 값을 바꿔 보내도 남의 글을 수정하지 못하게 서버에서 작성자를 다시 비교한다.
  if (!post || post.authorId !== member.user.id) throw new Error("수정 권한이 없습니다.");

  const requestedCategory = formData.get("category") === "notice" ? "notice" : "free";
  if (requestedCategory === "notice" && member.role !== "admin") {
    throw new Error("공지 작성 권한이 없습니다.");
  }

  await db
    .update(memberPosts)
    .set({
      category: requestedCategory,
      title: requiredText(formData, "title", 200),
      content: requiredText(formData, "content", 20000),
      updatedAt: new Date(),
    })
    .where(eq(memberPosts.id, postId));

  await writeActivity(member.user.id, "update", "member_post", postId);
  revalidatePath(`/${locale}/member/community`);
  revalidatePath(`/${locale}/member/community/${postId}`);
  redirect(`/${locale}/member/community/${postId}`);
}

export async function deletePost(locale: string, postId: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [post] = await db
    .select({ authorId: memberPosts.authorId })
    .from(memberPosts)
    .where(eq(memberPosts.id, postId))
    .limit(1);

  // 작성자 본인 또는 운영진(admin) 권한으로 삭제 가능
  const isAuthor = post && post.authorId === member.user.id;
  const isAdmin = member.role === "admin";
  if (!post || (!isAuthor && !isAdmin)) throw new Error("삭제 권한이 없습니다.");

  await db.delete(memberPosts).where(eq(memberPosts.id, postId));
  await writeActivity(member.user.id, "delete", "member_post", postId);
  revalidatePath(`/${locale}/member/community`);
  redirect(`/${locale}/member/community`);
}

export async function togglePostLike(locale: string, postId: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [existingLike] = await db
    .select({ id: memberPostLikes.id })
    .from(memberPostLikes)
    .where(and(eq(memberPostLikes.postId, postId), eq(memberPostLikes.userId, member.user.id)))
    .limit(1);

  // 이미 좋아요를 눌렀으면 삭제해 취소하고, 없으면 새로 만든다.
  if (existingLike) {
    await db.delete(memberPostLikes).where(eq(memberPostLikes.id, existingLike.id));
  } else {
    // 좋아요를 누를 때 기존 싫어요가 있다면 취소한다.
    await db
      .delete(memberPostDislikes)
      .where(and(eq(memberPostDislikes.postId, postId), eq(memberPostDislikes.userId, member.user.id)));
    await db.insert(memberPostLikes).values({ postId, userId: member.user.id });
  }

  revalidatePath(`/${locale}/member/community`);
  revalidatePath(`/${locale}/member/community/${postId}`);
}

export async function togglePostDislike(locale: string, postId: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [existingDislike] = await db
    .select({ id: memberPostDislikes.id })
    .from(memberPostDislikes)
    .where(and(eq(memberPostDislikes.postId, postId), eq(memberPostDislikes.userId, member.user.id)))
    .limit(1);

  // 이미 싫어요를 눌렀으면 삭제해 취소하고, 없으면 새로 만든다.
  if (existingDislike) {
    await db.delete(memberPostDislikes).where(eq(memberPostDislikes.id, existingDislike.id));
  } else {
    // 싫어요를 누를 때 기존 좋아요가 있다면 취소한다.
    await db
      .delete(memberPostLikes)
      .where(and(eq(memberPostLikes.postId, postId), eq(memberPostLikes.userId, member.user.id)));
    await db.insert(memberPostDislikes).values({ postId, userId: member.user.id });
  }

  revalidatePath(`/${locale}/member/community`);
  revalidatePath(`/${locale}/member/community/${postId}`);
}

export async function createComment(locale: string, postId: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  // 댓글 작성 전 게시글 존재 여부를 확인해, 삭제된 글에 댓글이 남지 않게 한다.
  const [post] = await db.select({ id: memberPosts.id }).from(memberPosts).where(eq(memberPosts.id, postId)).limit(1);
  if (!post) throw new Error("존재하지 않는 글입니다.");

  const [comment] = await db
    .insert(memberComments)
    .values({
      postId,
      authorId: member.user.id,
      content: requiredText(formData, "content", 2000),
    })
    .returning({ id: memberComments.id });

  await writeActivity(member.user.id, "create", "member_comment", comment.id);
  revalidatePath(`/${locale}/member/community/${postId}`);
}

export async function deleteComment(
  locale: string,
  postId: string,
  commentId: string,
  formData: FormData,
) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [comment] = await db
    .select({ authorId: memberComments.authorId, postId: memberComments.postId })
    .from(memberComments)
    .where(eq(memberComments.id, commentId))
    .limit(1);

  // 작성자 본인 또는 운영진(admin) 권한으로 댓글 삭제 가능
  const isAuthor = comment && comment.authorId === member.user.id;
  const isAdmin = member.role === "admin";
  if (!comment || (!isAuthor && !isAdmin) || comment.postId !== postId) {
    throw new Error("삭제 권한이 없습니다.");
  }

  await db.delete(memberComments).where(eq(memberComments.id, commentId));
  await writeActivity(member.user.id, "delete", "member_comment", commentId);
  revalidatePath(`/${locale}/member/community/${postId}`);
}

export async function updateMyProfile(locale: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);

  const [approval] = await db.select({ cohort: memberAccess.cohort, rosterId: memberAccess.rosterId })
    .from(memberAccess).where(eq(memberAccess.verifiedUserId, member.user.id)).limit(1);
  if (!approval) throw new Error("승인 정보가 없습니다.");
  const links = profileLinks(formData);
  const name = requiredText(formData, "name", 80);
  const cohortInput = cohortNumber(String(formData.get("cohort") ?? ""));
  const cohort = approval.cohort || (cohortInput ? `${cohortInput}기` : null);
  const position = String(formData.get("position") ?? "").trim().slice(0, 80);
  const bioText = String(formData.get("bio") ?? "").trim().slice(0, 500);

  // 직책과 한 줄 소개 결합: [직책] 소개글
  const bio = position
    ? bioText
      ? `[${position}] ${bioText}`
      : `[${position}]`
    : bioText || null;

  // 학술/전공 관심 분야
  const academicInterests = String(formData.get("interests") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 10);

  // 취미 및 개인 관심사
  const hobbies = String(formData.get("hobbies") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 10);

  const interests = [
    ...academicInterests,
    ...hobbies.map((h) => `취미: ${h}`),
  ].slice(0, 20);

  // 요청한 뒤 링크를 바꾸고 그냥 저장하면 요청은 취소된다. 공개할 생각이 없는 링크가 섞이지 않게 하려는 것.
  const previous = await getMemberProfile(member.user.id);
  const publishLinks = Boolean(previous?.publishLinks && linkChanges(previous.links, links).length === 0);

  const profile = { name, cohort, bio, interests, links, publishLinks, updatedAt: new Date() };
  // 프로필, 게시판 작성자와 로그인 후 인사말에 같은 이름이 표시되도록 함께 저장한다.
  await db.batch([
    db.insert(memberProfiles).values({ ...profile, userId: member.user.id, role: member.role })
      .onConflictDoUpdate({ target: memberProfiles.userId, set: profile }),
    db.update(authUsers).set({ name, updatedAt: new Date() }).where(eq(authUsers.id, member.user.id)),
  ]);
  await writeActivity(member.user.id, "update", "member_profile", member.user.id);
  revalidatePath("/[locale]/member", "layout");
  redirect(`/${locale}/member/profile?saved=profile`);
}

/**
 * 전체 공개 수정 요청. 링크만 저장하고 이름이나 소개 등 다른 칸은 건드리지 않는다.
 * 저장하지 않은 다른 칸의 입력이 사라지지 않도록 redirect하지 않는다.
 */
export async function requestPublicLinks(locale: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  const [approval] = await db.select({ cohort: memberAccess.cohort, rosterId: memberAccess.rosterId })
    .from(memberAccess).where(eq(memberAccess.verifiedUserId, member.user.id)).limit(1);
  if (!approval?.rosterId) throw new Error("공개 구성원과 연결된 회원만 요청할 수 있습니다.");
  const request = { links: profileLinks(formData), publishLinks: true, updatedAt: new Date() };
  await db.insert(memberProfiles)
    .values({ ...request, userId: member.user.id, name: member.user.name, cohort: approval.cohort, role: member.role })
    .onConflictDoUpdate({ target: memberProfiles.userId, set: request });
  await writeActivity(member.user.id, "request_public_links", "member_profile", member.user.id);
  revalidatePath("/[locale]/member", "layout");
}

/** 운영진이 반영하지 않기로 한 공개 수정 요청을 목록에서 뺀다. 회원이 저장한 링크는 그대로 둔다. */
export async function dismissLinkRequest(locale: string, userId: string, formData: FormData) {
  const admin = await operator(locale, formData);
  await db.update(memberProfiles).set({ publishLinks: false }).where(eq(memberProfiles.userId, userId));
  await writeActivity(admin.id, "dismiss_link_request", "member_profile", userId);
  finishAdmin(locale, "dismissed");
}

async function operator(locale: string, formData: FormData) {
  await assertCsrfToken(formData);
  const member = await requireMember(locale);
  if (member.role !== "admin") throw new Error("운영진 권한이 필요합니다.");
  return member.user;
}

function finishAdmin(locale: string, status: string): never {
  revalidatePath("/[locale]/member", "layout");
  redirect(`/${locale === "ko" ? "ko" : "en"}/member/admin?status=${status}`);
}

// 브라우저의 형식 검사를 지나친 값도 오류 화면 대신 안내로 돌려보낸다.
function checkCohort(locale: string, formData: FormData) {
  const cohort = String(formData.get("cohort") ?? "").trim();
  if (cohort && !cohortNumber(cohort)) finishAdmin(locale, "cohort");
}

// 이미 존재하는 주소의 역할이나 명단 연결을 실수로 덮어쓰지 않는다.
export async function approveMemberEmail(locale: string, formData: FormData) {
  const admin = await operator(locale, formData);
  const email = approvedEmail(formData);
  checkCohort(locale, formData);
  const details = assignedProfile(String(formData.get("rosterId") ?? ""), requiredText(formData, "name", 80),
    String(formData.get("cohort") ?? "").trim());
  const role = formData.get("role") === "admin" ? "admin" : "member";
  const [created] = await db.insert(memberAccess).values({ ...details, email, role })
    .onConflictDoNothing().returning({id:memberAccess.id});
  if (!created) finishAdmin(locale, "duplicate");
  await writeActivity(admin.id, "approve", "member_access", created.id);
  const status = formData.has("sendInvite") ? await issueInvitation(email, locale) : "unsent";
  finishAdmin(locale, status);
}

export async function resendMemberInvitation(locale: string, email: string, formData: FormData) {
  const admin = await operator(locale, formData);
  const status = await issueInvitation(email, locale);
  const [access] = await db.select({id:memberAccess.id}).from(memberAccess).where(eq(memberAccess.email, email)).limit(1);
  if (access) await writeActivity(admin.id, `invite_${status}`, "member_access", access.id);
  finishAdmin(locale, status);
}

// 공개 구성원 ID는 운영진만 배정한다. 기존 동의는 연결 대상이 달라지면 취소한다.
export async function editMemberAccess(locale: string, id: string, formData: FormData) {
  const admin = await operator(locale, formData);
  const [record] = await db.select().from(memberAccess).where(eq(memberAccess.id, id)).limit(1);
  if (!record || record.suspendedAt) finishAdmin(locale, "unavailable");
  checkCohort(locale, formData);
  const details = assignedProfile(String(formData.get("rosterId") ?? ""), requiredText(formData, "name", 80),
    String(formData.get("cohort") ?? "").trim());
  const role = formData.get("role") === "admin" ? "admin" : "member";
  if (role !== record.role && (record.verifiedUserId === admin.id || record.email === "snucnsgleap@gmail.com")) {
    finishAdmin(locale, "protected");
  }
  if (details.rosterId && details.rosterId !== record.rosterId) {
    const [used] = await db.select({ id: memberAccess.id }).from(memberAccess).where(eq(memberAccess.rosterId, details.rosterId)).limit(1);
    if (used) finishAdmin(locale, "duplicate");
  }
  // 역할 변경 또는 명단 정정 시 보류 중인 링크는 폐기한다.
  await db.execute(sql`
    WITH changed AS (
      UPDATE member_access SET invited_name=${details.invitedName}, roster_id=${details.rosterId},
        cohort=${details.cohort}, role=${role}, invite_hash=NULL, invite_expires_at=NULL,
        invite_status=CASE WHEN verified_at IS NULL THEN 'unsent' ELSE 'active' END,
        invite_requested_at=NULL, updated_at=now()
      WHERE id=${id} AND suspended_at IS NULL RETURNING verified_user_id, cohort, role
    )
    UPDATE member_profiles p SET cohort=c.cohort, role=c.role, updated_at=now(),
      publish_links=CASE WHEN ${details.rosterId !== record.rosterId} THEN false ELSE p.publish_links END
    FROM changed c WHERE p.user_id=c.verified_user_id
  `);
  await writeActivity(admin.id, "edit_access", "member_access", id);
  finishAdmin(locale, "saved");
}

// 계정을 삭제하지 않는다. 게시글·댓글은 보존하고 접근 및 세션만 회수한다.
export async function removeMemberAccess(locale: string, email: string, formData: FormData) {
  const admin = await operator(locale, formData);
  if (email === admin.email.toLowerCase() || email === "snucnsgleap@gmail.com") finishAdmin(locale, "protected");
  await db.execute(sql`
    WITH stopped AS (
      UPDATE member_access SET suspended_at=now(), verified_at=NULL, verified_user_id=NULL,
        invite_hash=NULL, invite_expires_at=NULL, invite_status='suspended', updated_at=now()
      WHERE email=${email} RETURNING email
    ), private_links AS (
      UPDATE member_profiles p SET publish_links=false, updated_at=now()
      FROM "user" u, stopped a WHERE u.email=a.email AND p.user_id=u.id
    )
    DELETE FROM "session" s USING "user" u, stopped a WHERE u.email=a.email AND s.user_id=u.id
  `);
  const [row] = await db.select({id:memberAccess.id}).from(memberAccess).where(eq(memberAccess.email,email)).limit(1);
  if (row) await writeActivity(admin.id, "suspend", "member_access", row.id);
  finishAdmin(locale, "suspended");
}

export async function restoreMemberAccess(locale: string, id: string, formData: FormData) {
  const admin = await operator(locale, formData);
  const [record] = await db.update(memberAccess).set({
    suspendedAt: null, inviteStatus: "unsent", inviteRequestedAt: null, updatedAt: new Date(),
  }).where(and(eq(memberAccess.id, id), sql`${memberAccess.suspendedAt} is not null`))
    .returning({ email: memberAccess.email });
  if (!record) finishAdmin(locale, "unavailable");
  await writeActivity(admin.id, "restore", "member_access", id);
  finishAdmin(locale, await issueInvitation(record.email, locale));
}
