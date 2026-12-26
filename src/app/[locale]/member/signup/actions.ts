"use server";

import { assertCsrfToken } from "@/lib/csrf";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { acceptInvitation, issueInvitation } from "@/lib/member-invitations";

export async function confirmMembership(locale: string, data: FormData) {
  await assertCsrfToken(data);
  if (!await verifyTurnstileToken(data.get("cf-turnstile-response"))) return "challenge";
  const mode = data.get("mode");
  if (mode === "recover") {
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    // 결과는 승인 여부와 관계없이 동일하게 표시한다.
    if (email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      try { await issueInvitation(email, locale, true); } catch { console.error("Member recovery unavailable"); }
    }
    return "requested";
  }
  if (mode !== "activate") return "invalid";
  return await acceptInvitation(String(data.get("token") ?? ""), String(data.get("password") ?? ""))
    ? "activated" : "invalid";
}
