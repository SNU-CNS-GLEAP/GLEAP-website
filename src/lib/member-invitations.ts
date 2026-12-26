import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authUsers, memberAccess } from "@/lib/schema";
import { getMemberInvitationBaseUrl, memberAuth, provisionPendingAccount } from "@/lib/member-auth";
import { isMemberEmailConfigured, sendMemberInvitationEmail } from "@/lib/member-email";
import { invitationUrl } from "@/lib/member-policy";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const validToken = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);

export async function issueInvitation(email: string, locale: string, recovery = false) {
  if (!isMemberEmailConfigured()) return "unconfigured";
  const origin = getMemberInvitationBaseUrl();
  const host = new URL(origin).host;
  // 개별 배포 주소로 발송하거나 미리보기 DB의 토큰을 운영 사이트로 보내지 않는다.
  if (host === process.env.VERCEL_URL ||
      (process.env.VERCEL_ENV === "preview" && host === process.env.VERCEL_PROJECT_PRODUCTION_URL)) {
    return "unconfigured";
  }
  const token = randomBytes(32).toString("base64url");
  const hash = digest(token);
  // 동시 발송을 제한하고, 재발송과 동시에 이전 링크를 무효화한다.
  const [access] = await db.update(memberAccess).set({
    inviteHash: hash, inviteStatus: "sending", inviteRequestedAt: sql`now()`,
    inviteExpiresAt: sql`now() + interval '1 hour'`, updatedAt: sql`now()`,
  }).where(and(
    eq(memberAccess.email, email), isNull(memberAccess.verifiedAt), isNull(memberAccess.suspendedAt),
    sql`(${memberAccess.inviteRequestedAt} is null or ${memberAccess.inviteRequestedAt} < now() - interval '60 seconds')`,
    // 기존 계정 재확인 또는 사전 등록된 첫 운영진의 초기화에 한정한다.
    recovery ? sql`(${memberAccess.role} = 'admin' or exists (select 1 from "user" u where u.email = ${email})) and
      (${memberAccess.inviteExpiresAt} is null or ${memberAccess.inviteExpiresAt} <= now())` : undefined,
  )).returning();
  if (!access) return "unavailable";
  const where = and(eq(memberAccess.id, access.id), eq(memberAccess.inviteHash, hash));
  try {
    const [user] = access.invitedName ? [] : await db.select({name: authUsers.name})
      .from(authUsers).where(eq(authUsers.email, email)).limit(1);
    await sendMemberInvitationEmail({
      email, locale, role: access.role, name: access.invitedName ?? user?.name,
      cohort: access.cohort ?? undefined,
      inviteUrl: invitationUrl(origin, locale, token),
    });
  } catch {
    // 원본 SMTP 응답이나 수신자 주소, 링크를 로그에 남기지 않는다.
    await db.update(memberAccess).set({ inviteStatus: "failed", inviteHash: null, inviteExpiresAt: null }).where(where);
    return "failed";
  }
  await db.update(memberAccess).set({ inviteStatus: "sent" }).where(where);
  return "sent";
}

export async function acceptInvitation(token: string, password: string) {
  if (!validToken(token) || password.length < 12 || password.length > 128) return false;
  const hash = digest(token);
  const [row] = await db.select({
    id: memberAccess.id, email: memberAccess.email, name: memberAccess.invitedName, userId: authUsers.id,
  }).from(memberAccess).leftJoin(authUsers, eq(memberAccess.email, authUsers.email))
    .where(and(eq(memberAccess.inviteHash, hash), isNull(memberAccess.verifiedAt),
      isNull(memberAccess.suspendedAt), sql`${memberAccess.inviteExpiresAt} > now()`)).limit(1);
  if (!row) return false;
  if (!row.userId) await provisionPendingAccount(row.email, row.name || "GLEAP 회원");
  const ctx = await memberAuth.$context;
  const encoded = await ctx.password.hash(password);
  // Neon HTTP에서는 대화형 transaction 대신 하나의 문장으로 검증·소비·권한 부여를 원자적으로 처리한다.
  // 기존 계정도 비밀번호를 교체하고 종전 세션을 폐기한다. 사용한 초대 또는 중지된 계정은 갱신하지 않는다.
  const result = await db.execute(sql`
    WITH locked AS (
      SELECT a.id, u.id AS uid, c.id AS cid, coalesce(p.name, a.invited_name, u.name) AS display_name,
             a.cohort, a.role
      FROM member_access a JOIN "user" u ON u.email = a.email
      JOIN account c ON c.user_id = u.id AND c.provider_id = 'credential'
      LEFT JOIN member_profiles p ON p.user_id = u.id
      WHERE a.id = ${row.id} AND a.email = ${row.email} AND a.invite_hash = ${hash}
        AND a.invite_expires_at > clock_timestamp() AND a.verified_at IS NULL
        AND a.suspended_at IS NULL AND a.role IN ('admin','member')
        AND (SELECT count(*) FROM account x WHERE x.user_id = u.id AND x.provider_id='credential') = 1
      FOR UPDATE OF a, u, c
    ), activated AS (
      UPDATE member_access a SET verified_user_id = l.uid, verified_at = now(), invite_hash = NULL,
        invite_expires_at = NULL, invite_status = 'active', updated_at = now()
      FROM locked l WHERE a.id = l.id AND a.invite_hash = ${hash}
      RETURNING l.uid, l.cid, l.display_name, l.cohort, l.role
    ), credentials AS (
      UPDATE account c SET password = ${encoded}, updated_at = now() FROM activated a WHERE c.id = a.cid
    ), verified AS (
      UPDATE "user" u SET email_verified = true, name = a.display_name, updated_at = now()
      FROM activated a WHERE u.id = a.uid
    ), sessions AS (
      DELETE FROM "session" s USING activated a WHERE s.user_id = a.uid
    ), profile AS (
      INSERT INTO member_profiles (user_id,name,cohort,role)
        SELECT uid,display_name,cohort,role FROM activated
      ON CONFLICT (user_id) DO UPDATE SET role = excluded.role,
        cohort = coalesce(excluded.cohort,member_profiles.cohort), updated_at = now()
    )
    INSERT INTO member_activity_logs (actor_id,action,target_type)
      SELECT uid,'confirm_email','member_access' FROM activated RETURNING id
  `);
  return result.rows.length === 1;
}
