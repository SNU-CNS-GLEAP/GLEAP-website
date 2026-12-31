"use client";

import { FormEvent, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CsrfInputs } from "@/components/CsrfInputs";
import { SNSLinksOrder, type SNSLinks } from "@/content/members/types";
import { normalizeLink } from "@/lib/member-links";
import { COHORT_PATTERN } from "@/lib/member-policy";

type Props = {
  defaultValues?: {
    /** 전체 공개 수정 요청이 아직 반영되지 않은 상태 */
    requestPending?: boolean;
    linked?: boolean;
    assignedCohort?: string | null;
    name?: string;
    cohort?: string | null;
    bio?: string | null;
    interests?: string[];
    links?: SNSLinks;
  };
  action: (formData: FormData) => Promise<void>;
  requestAction: (formData: FormData) => Promise<void>;
  csrfToken: string;
};

// bio 문자열에서 [직책]과 한 줄 소개를 파싱 (정규식 플래그 오류 없이 안전하게 파싱)
function parseBioAndPosition(rawBio?: string | null): { position: string; bio: string } {
  if (!rawBio) return { position: "", bio: "" };
  if (rawBio.startsWith("[") && rawBio.includes("]")) {
    const closeIdx = rawBio.indexOf("]");
    return {
      position: rawBio.slice(1, closeIdx).trim(),
      bio: rawBio.slice(closeIdx + 1).trim(),
    };
  }
  return { position: "", bio: rawBio.trim() };
}

// interests 배열에서 전공/학술 분야와 취미를 분리
function parseInterestsAndHobbies(rawInterests?: string[] | null): {
  academic: string[];
  hobbies: string[];
} {
  if (!rawInterests) return { academic: [], hobbies: [] };
  const academic: string[] = [];
  const hobbies: string[] = [];

  for (const item of rawInterests) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (
      trimmed.startsWith("취미:") ||
      trimmed.startsWith("취미 :") ||
      trimmed.startsWith("hobby:")
    ) {
      const cleanHobby = trimmed
        .replace(/^(취미\s*:\s*|hobby\s*:\s*)/i, "")
        .trim();
      if (cleanHobby) hobbies.push(cleanHobby);
    } else {
      academic.push(trimmed);
    }
  }

  return { academic, hobbies };
}

const linkPlaceholders: Record<(typeof SNSLinksOrder)[number], string> = {
  linkedin: "https://www.linkedin.com/in/...",
  github: "https://github.com/...",
  homepage: "https://...",
  tistory: "https://....tistory.com",
  naverblog: "https://blog.naver.com/...",
  instagram: "gleap_snu",
};

function SaveButton({ disabled }: { disabled: boolean }) {
  const t = useTranslations("MemberArea");
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className="form-button-primary">
      {pending ? t("saving") : t("saveProfile")}
    </button>
  );
}

export function MemberProfileForm({ defaultValues, action, requestAction, csrfToken }: Props) {
  const t = useTranslations("MemberArea");
  const linkLabel = useTranslations("MemberCard");
  const parsed = parseBioAndPosition(defaultValues?.bio);
  const parsedInterests = parseInterestsAndHobbies(defaultValues?.interests);

  const [name, setName] = useState(defaultValues?.name || "");
  const [cohort, setCohort] = useState(defaultValues?.assignedCohort || defaultValues?.cohort || "");
  const [position, setPosition] = useState(parsed.position);
  const [bio, setBio] = useState(parsed.bio);
  const [academicInterests, setAcademicInterests] = useState(
    parsedInterests.academic.join(", ")
  );
  const [hobbies, setHobbies] = useState(parsedInterests.hobbies.join(", "));

  const linksRef = useRef<HTMLDetailsElement>(null);
  const links = defaultValues?.links ?? {};
  const linkCount = SNSLinksOrder.filter((type) => links[type]).length;

  const [requesting, startRequest] = useTransition();
  const [requestResult, setRequestResult] = useState<"linkRequestSaved" | "linkRequestFailed" | null>(null);

  // 접힌 영역 안의 입력칸에는 브라우저가 안내를 띄우지 못하므로 먼저 펼친다.
  function linksAreValid(form: HTMLFormElement) {
    for (const type of SNSLinksOrder) {
      const input = form.elements.namedItem(`link_${type}`);
      if (input instanceof HTMLInputElement && normalizeLink(type, input.value) === undefined) {
        if (linksRef.current) linksRef.current.open = true;
        input.setCustomValidity(t(`linkInvalid_${type}`));
        input.reportValidity();
        return false;
      }
    }
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!linksAreValid(event.currentTarget) || !window.confirm(t("profileSaveConfirm"))) event.preventDefault();
  }

  // 링크만 저장하고 공개를 요청한다. submit 버튼으로 만들면 다른 칸에서 Enter를 눌렀을 때
  // 공개 요청이 될 수 있어서, 직접 눌렀을 때만 실행되는 일반 버튼으로 둔다.
  function requestPublic(form: HTMLFormElement | null) {
    if (!form || !linksAreValid(form) || !window.confirm(t("linkRequestConfirm"))) return;
    const data = new FormData(form);
    setRequestResult(null);
    startRequest(async () => {
      try {
        await requestAction(data);
        setRequestResult("linkRequestSaved");
      } catch (error) {
        unstable_rethrow(error);
        setRequestResult("linkRequestFailed");
      }
    });
  }

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      className="flex flex-col gap-7 border-x border-b border-border bg-white p-6 sm:p-10"
    >
      <CsrfInputs token={csrfToken} />
      {/* 1. 기본 정보 (이름, 기수) */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-foreground">
            {t("profileName")} <span className="text-red-500">*</span>
          </label>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            placeholder={t("namePlaceholder")}
            className="min-h-12 border border-border bg-white px-4 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-foreground">{t("profileCohort")}</label>
          <input
            name="cohort"
            readOnly={Boolean(defaultValues?.assignedCohort)}
            value={cohort}
            onChange={(e) => setCohort(e.target.value)}
            maxLength={40}
            pattern={COHORT_PATTERN}
            title={t("status_cohort")}
            placeholder={t("profileCohortPlaceholder")}
            className="min-h-12 border border-border bg-white px-4 text-sm focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* 2. 직책 / 소속 팀 */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground">
          {t("position")}
        </label>
        <input
          name="position"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          maxLength={80}
          placeholder={t("positionPlaceholder")}
          className="min-h-12 border border-border bg-white px-4 text-sm focus:border-primary focus:outline-none"
        />
      </div>

      {/* 3. 학술 / 전공 관심 분야 */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground">
          {t("academic")}
        </label>
        <input
          name="interests"
          value={academicInterests}
          onChange={(e) => setAcademicInterests(e.target.value)}
          placeholder={t("academicPlaceholder")}
          className="min-h-12 border border-border bg-white px-4 text-sm focus:border-primary focus:outline-none"
        />
        <span className="text-xs text-muted">
          {t("commaHint")}
        </span>
      </div>

      {/* 4. 취미 및 개인 관심사 */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground">
          {t("hobbies")}
        </label>
        <input
          name="hobbies"
          value={hobbies}
          onChange={(e) => setHobbies(e.target.value)}
          placeholder={t("hobbiesPlaceholder")}
          className="min-h-12 border border-border bg-white px-4 text-sm focus:border-primary focus:outline-none"
        />
        <span className="text-xs text-muted">
          {t("commaHint")}
        </span>
      </div>

      {/* 5. 한 줄 소개 */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-foreground">
          {t("bio")}
        </label>
        <textarea
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder={t("bioPlaceholder")}
          className="border border-border bg-white p-4 text-sm leading-relaxed focus:border-primary focus:outline-none"
        />
      </div>

      {/* 6. 링크. 종류와 순서는 src/content/members/types.ts의 SNSLinksOrder가 정한다. */}
      <details ref={linksRef} className="border border-primary/30 bg-accent-soft">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">
          {t("linksTitle")} <span className="font-normal text-muted">({linkCount})</span>
        </summary>
        <div className="flex flex-col gap-4 border-t border-primary/30 p-4">
          <p className="text-xs leading-5 text-muted">{t("linksHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {SNSLinksOrder.map((type) => (
              <label key={type} className="flex flex-col gap-1.5 text-sm font-semibold text-foreground">
                {linkLabel(type)}
                <input
                  name={`link_${type}`}
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  maxLength={500}
                  defaultValue={links[type] ?? ""}
                  placeholder={linkPlaceholders[type]}
                  onChange={(event) => event.currentTarget.setCustomValidity("")}
                  className="min-h-12 border border-border bg-white px-4 text-sm font-normal focus:border-primary focus:outline-none"
                />
              </label>
            ))}
          </div>
          {defaultValues?.linked && (
            <div className="flex flex-col gap-3 border-t border-primary/30 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p role="status" className={`text-xs leading-5 ${requestResult ? "font-semibold text-primary" : "text-muted"}`}>
                {t(requestResult ?? (defaultValues.requestPending ? "linkRequestPending" : "linkRequestHint"))}
              </p>
              <button
                type="button"
                disabled={requesting}
                onClick={(event) => requestPublic(event.currentTarget.form)}
                className="min-h-11 shrink-0 border border-primary bg-white px-5 text-sm font-semibold text-primary hover:bg-surface disabled:opacity-50"
              >
                {requesting ? t("saving") : t("linkRequest")}
              </button>
            </div>
          )}
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <Link
          href="/member"
          className="text-sm font-medium text-muted hover:underline"
        >
          {t("cancel")}
        </Link>
        <SaveButton disabled={requesting} />
      </div>
    </form>
  );
}
