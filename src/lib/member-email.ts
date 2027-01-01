import "server-only";
import { dispatchEmail, isEmailConfigured } from "@/lib/email";

export const isMemberEmailConfigured = isEmailConfigured;

export async function sendMemberInvitationEmail(input: {
  email: string; inviteUrl: string; name?: string; cohort?: string; role: string; locale: string;
  /** 이미 인증을 마친 회원이 비밀번호를 다시 정하는 경우 */
  reset?: boolean;
}) {
  const { email, inviteUrl, name, cohort, role, locale, reset } = input;
  const en = locale === "en";
  const lines = [
    en ? `Hello ${name || "GLEAP member"},` : `안녕하세요, ${name || "GLEAP 회원"}님.`,
    cohort ?? "",
    en ? `Access: ${role}` : `권한 • ${role === "admin" ? "운영진" : "회원"}`, "",
    en ? "Use this one-time link to confirm your email and set your password." :
      "아래 링크에서 이메일을 확인하고 비밀번호를 설정해 주세요.",
    inviteUrl, "",
    en ? "Valid for one hour. Only the latest link works. Do not forward it." :
      "1시간 동안 유효하며 가장 최근의 링크만 한 번 사용할 수 있습니다. 공유하지 마세요.",
    en ? "If unexpected, contact GLEAP without using the link." :
      "예상하지 못한 메일이면 링크를 열지 말고 운영진에게 문의해 주세요.",
  ];
  await dispatchEmail({ to: email, subject: reset
    ? (en ? "[GLEAP] Reset your password" : "[GLEAP] 비밀번호 재설정")
    : (en ? "[GLEAP] Confirm your email" : "[GLEAP] 회원 초대 및 본인 확인"), text: lines.join("\n") });
}
