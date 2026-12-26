import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { captcha } from "better-auth/plugins";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { verifyCsrfHeaderToken } from "@/lib/csrf";
import { CSRF_HEADER_NAME } from "@/lib/csrf-shared";
import { approvedIdentity, memberOrigin } from "@/lib/member-policy";
import { authAccounts, authSessions, authUsers, authVerifications, memberAccess } from "@/lib/schema";

export function getMemberInvitationBaseUrl() {
  return memberOrigin(env.betterAuthUrl, !process.env.VERCEL && process.env.NODE_ENV !== "production");
}

const origin = getMemberInvitationBaseUrl();
const shared = {
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: authUsers, session: authSessions, account: authAccounts, verification: authVerifications },
  }),
  secret: env.betterAuthSecret,
  baseURL: origin,
  trustedOrigins: [origin],
};

async function findApproval(email: string) {
  const [row] = await db.select({
    role: memberAccess.role, verifiedUserId: memberAccess.verifiedUserId,
    verifiedAt: memberAccess.verifiedAt, suspendedAt: memberAccess.suspendedAt,
  }).from(memberAccess).where(eq(memberAccess.email, email.trim().toLowerCase())).limit(1);
  return row;
}

// 브라우저에는 로그인, 로그아웃, 세션 조회만 공개한다. 가입은 초대 전용 서버 함수에서 처리한다.
export const memberAuth = betterAuth({
  ...shared,
  emailAndPassword: { enabled: true, disableSignUp: true, requireEmailVerification: true },
  plugins: [captcha({
    provider: "cloudflare-turnstile", secretKey: env.turnstileSecretKey, endpoints: ["/sign-in/email"],
  })],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return;
      if (!verifyCsrfHeaderToken(ctx.headers?.get("cookie"), ctx.headers?.get(CSRF_HEADER_NAME))) {
        throw new APIError("BAD_REQUEST", { message: "보안 확인이 만료되었습니다. 새로고침해 주세요." });
      }
      const row = typeof ctx.body?.email === "string" ? await findApproval(ctx.body.email) : null;
      if (!row?.verifiedUserId || !row.verifiedAt || row.suspendedAt) {
        throw new APIError("UNAUTHORIZED", { message: "로그인 정보와 초대 인증 상태를 확인해 주세요." });
      }
    }),
  },
});

// Better Auth가 설치 버전에 맞는 계정과 issuer를 생성한다. 이 인스턴스에는 공개 라우트가 없다.
// 임시 비밀번호는 저장·전달하지 않으며 인증 완료 쿼리가 성공하기 전에는 로그인이 불가능하다.
export async function provisionPendingAccount(email: string, name: string) {
  const provisioner = betterAuth({
    ...shared,
    emailAndPassword: { enabled: true, autoSignIn: false, requireEmailVerification: true },
    emailVerification: { sendOnSignUp: false },
  });
  await provisioner.api.signUpEmail({ body: { email, name, password: randomBytes(32).toString("hex") } });
}

export async function getCurrentMember() {
  const session = await memberAuth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return null;
  const row = await findApproval(session.user.email);
  if (!row || !approvedIdentity(session.user, row)) return null;
  return { user: session.user, role: row.role };
}

export async function requireMember(locale: string) {
  const member = await getCurrentMember();
  if (!member) redirect(`/${locale === "ko" ? "ko" : "en"}/member/login`);
  return member;
}
