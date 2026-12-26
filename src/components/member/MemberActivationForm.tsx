"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CsrfInputs } from "@/components/CsrfInputs";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/components/TurnstileWidget";
import { confirmMembership } from "@/app/[locale]/member/signup/actions";

export function MemberActivationForm({ locale, siteKey, csrfToken }: {
  locale: string; siteKey: string; csrfToken: string;
}) {
  const t = useTranslations("MemberArea");
  const [token, setToken] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const widget = useRef<TurnstileWidgetHandle>(null);
  useEffect(() => {
    // 링크 미리보기나 메일 검사기가 GET으로 링크를 열어도 토큰을 소비하지 않는다.
    const value = new URLSearchParams(window.location.hash.slice(1)).get("invite");
    const flag = setTimeout(() => {
      setToken(value ?? "");
      if (value || window.location.search) history.replaceState(history.state, "", window.location.pathname);
    }, 0);
    return () => clearTimeout(flag);
  }, []);
  if (token === null) return <p aria-live="polite">{t("loadingInvite")}</p>;
  if (done) return <p role="status" className="bg-emerald-50 p-5 text-emerald-900">{notice}</p>;
  const cls = "mt-1 block min-h-12 w-full border border-border px-3";
  return (
    <form method="post" className="form-panel flex flex-col gap-5 p-6" onSubmit={async (e) => {
      e.preventDefault();
      if (busy) return;
      const data = new FormData(e.currentTarget);
      if (token && data.get("password") !== data.get("confirm")) {
        setNotice(t("passwordMismatch")); return;
      }
      data.delete("confirm");
      data.set("mode", token ? "activate" : "recover");
      data.set("token", token);
      setBusy(true);
      try {
        const result = await confirmMembership(locale, data);
        setNotice(t(result));
        setDone(result === "activated" || result === "requested");
      } catch {
        setNotice(t("retryInvite"));
      } finally {
        setBusy(false);
        widget.current?.reset();
      }
    }}>
      <CsrfInputs token={csrfToken} />
      <p className="text-sm leading-7">{token ? t("proofHint") : t("recoveryHint")}</p>
      {token ? <>
        <label>{t("passwordNewLabel")}<input className={cls} name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
        <label>{t("confirmPasswordLabel")}<input className={cls} name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
      </> : <label>{t("emailLabel")}<input className={cls} type="email" autoComplete="email" name="email" maxLength={254} required /></label>}
      <TurnstileWidget ref={widget} siteKey={siteKey} language={locale} onError={() => setNotice(t("challenge"))} />
      {notice && <p role="alert" className="text-sm text-red-800">{notice}</p>}
      <button className="form-button-primary" disabled={busy} type="submit">
        {busy ? t("processing") : token ? t("signupSubmit") : t("requestProof")}
      </button>
    </form>
  );
}
