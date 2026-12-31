// 회원 인증과 초대는 동일한 주소를 사용한다. 요청 헤더에서 신뢰 도메인을 추가하지 않는다.
export function memberOrigin(value: string, local: boolean) {
  const u = new URL(value);
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname);
  if ((loopback && !local) || (u.protocol !== "https:" && !(loopback && u.protocol === "http:")) ||
      u.hostname.includes("*") || u.username || u.password || u.pathname !== "/" || u.search || u.hash) {
    throw new Error("BETTER_AUTH_URL must be a trusted site origin");
  }
  return u.origin;
}

export function approvedIdentity(
  user: { id: string; emailVerified: boolean },
  record?: { verifiedUserId: string | null; verifiedAt: Date | null; suspendedAt: Date | null; role: string },
) {
  return Boolean(record && user.emailVerified && record.verifiedAt && record.verifiedUserId === user.id &&
    !record.suspendedAt && (record.role === "member" || record.role === "admin"));
}

// 기수 입력칸의 pattern 속성. 아래 cohortNumber가 읽을 수 있는 형식만 허용한다.
export const COHORT_PATTERN = "\\s*[0-9]{1,3}(\\s*기|(st|nd|rd|th)?(\\s*[cC]ohort)?)\\s*";

export function cohortNumber(value?: string | null) {
  return Number(value?.trim().match(/^(\d{1,3})(?:\s*기|(?:st|nd|rd|th)?\s*(?:cohort)?)?$/i)?.[1]) || null;
}

export function invitationUrl(origin: string, locale: string, token: string) {
  const url = new URL(locale === "ko" ? "/ko/member/signup" : "/en/member/signup", origin);
  // 프래그먼트는 HTTP 요청이나 서버 접근 로그에 들어가지 않는다.
  url.hash = new URLSearchParams({ invite: token }).toString();
  return url.href;
}

export function invitationStatus(record: {
  verifiedAt: Date | null; suspendedAt: Date | null; inviteStatus: string | null;
  inviteExpiresAt: Date | null; inviteRequestedAt: Date | null;
}, now = Date.now()) {
  if (record.suspendedAt) return "suspended";
  if (record.verifiedAt) return "active";
  if (record.inviteStatus === "sending" && (record.inviteRequestedAt?.getTime() ?? 0) < now - 120_000) return "unknown";
  if (record.inviteExpiresAt && record.inviteExpiresAt.getTime() <= now) return "expired";
  return ["failed", "sent", "sending"].includes(record.inviteStatus ?? "") ? record.inviteStatus! : "unsent";
}
