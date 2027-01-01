"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { memberAuthClient } from "@/lib/member-auth-client";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/TurnstileWidget";
import { CSRF_HEADER_NAME } from "@/lib/csrf-shared";
import { CsrfInputs } from "@/components/CsrfInputs";

type Props = {
  locale: string;
  turnstileSiteKey: string;
  /** 페이지(서버 컴포넌트)에서 미리 발급해 넘긴 CSRF 토큰. 비어 있으면 아래 useEffect가
   * /api/session-status로 받아온다. */
  initialCsrfToken?: string;
};

export function MemberAuthForm({
  locale,
  turnstileSiteKey,
  initialCsrfToken = "",
}: Props) {
  const t = useTranslations("MemberArea");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{
    text: string;
    tone: "error" | "success";
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState(initialCsrfToken);
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);

  useEffect(() => {
    // 토큰은 페이지(서버 컴포넌트)에서 initialCsrfToken으로 미리 받아온다 — 그래야
    // JS를 실행하지 않는 크롤러/스캐너가 보는 HTML에도 값이 실제로 들어있다.
    // 여기서는 혹시 이 페이지가 캐시된 HTML로 서빙돼 토큰이 낡았을 경우를 대비해
    // 한 번 더 최신 값으로 덮어쓴다 (src/app/api/session-status/route.ts 참고).
    fetch("/api/session-status")
      .then((response) => response.json())
      .then((data) => {
        if (typeof data.csrfToken === "string" && data.csrfToken) {
          setCsrfToken(data.csrfToken);
        }
      })
      .catch(() => {});
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!turnstileToken) {
      setMessage({
        tone: "error",
        text: locale === "ko"
          ? "보안 확인을 완료해 주세요."
          : "Please complete the security check.",
      });
      return;
    }

    setIsSubmitting(true);
    const callbackURL = `/${locale}/member`;
    const authHeaders = {
      "x-captcha-response": turnstileToken,
      [CSRF_HEADER_NAME]: csrfToken,
    };

    try {
      const result = await memberAuthClient.signIn.email({
        email: email.trim().toLowerCase(), password, callbackURL,
        fetchOptions: { headers: authHeaders },
      });
      if (result.error) {
        setMessage({ tone: "error", text: t("loginFailed") });
        return;
      }
      router.replace(callbackURL);
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: t("retryInvite") });
    } finally {
      setIsSubmitting(false);
      turnstileRef.current?.reset();
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="form-panel form-panel-accent flex w-full max-w-md flex-col gap-5 p-6 sm:p-8">
      <CsrfInputs token={csrfToken} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("emailLabel")}
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="member@snu.ac.kr"
          required
          className="min-h-12 border border-border px-4 font-normal focus:border-primary focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("passwordLabel")}
        <input
          type="password"
          autoComplete="current-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          required
          className="min-h-12 border border-border px-4 font-normal focus:border-primary focus:outline-none"
        />
      </label>

      {message && (
        <p
          aria-live="polite"
          className={`border p-3 text-sm ${
            message.tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <TurnstileWidget
        ref={turnstileRef}
        siteKey={turnstileSiteKey}
        language={locale}
        onTokenChange={setTurnstileToken}
        onError={() => {
          setMessage({
            tone: "error",
            text: locale === "ko"
              ? "보안 확인을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
              : "The security check could not be loaded. Please try again shortly.",
          });
        }}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="form-button-primary mt-1 w-full"
      >
        {isSubmitting ? t("processing") : t("loginSubmit")}
      </button>
    </form>
  );
}
