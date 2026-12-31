"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SNSLinksOrder, type SNSLinks } from "@/content/members/types";

type SNSType = (typeof SNSLinksOrder)[number];

const contactClass = "inline-flex size-8 shrink-0 items-center justify-center rounded text-[#6B7488] transition-colors hover:text-primary-deep focus-visible:text-primary-deep focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-deep";

const emailTransition = "transition-all duration-300 ease-out motion-reduce:transition-none";
const envelopeClass = "col-start-1 row-start-1 size-[18px] transition-opacity duration-300 motion-reduce:transition-none";

// 닫힌 봉투와 열린 봉투를 같은 자리에 겹쳐 두고 투명도로 바꾼다.
function EmailIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="grid">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`${envelopeClass} ${open ? "opacity-0" : "opacity-100"}`}>
        <rect x="2.75" y="4.75" width="18.5" height="14.5" rx="2" />
        <path d="m3.5 6 8.5 7 8.5-7" />
      </svg>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`${envelopeClass} ${open ? "opacity-100" : "opacity-0"}`}>
        <path d="M2.75 9.5 12 2.75l9.25 6.75v9.75a2 2 0 0 1-2 2H4.75a2 2 0 0 1-2-2Z" />
        <path d="m3.25 10 8.75 6 8.75-6" />
      </svg>
    </span>
  );
}

function MemberContactIcon({ type }: { type: SNSType }) {
  if (type === "instagram") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-[18px]">
        <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.35" cy="6.65" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (type === "linkedin") {
    return (
      <svg aria-hidden="true" viewBox="64 2 19 19" fill="currentColor" className="size-[18px]">
        <path d="M71 8h2.827v1.441h.031c.431-.816 1.404-1.566 2.878-1.566C80.157 7.875 81 9.479 81 12.45V18h-3v-5.003c0-1.469-.513-2.497-1.841-2.497C74.719 10.5 74 11.521 74 13.197V18h-3V8Zm-5 0h3v10h-3V8Zm1.5-3.5a1.875 1.875 0 1 0 0 3.75 1.875 1.875 0 0 0 0-3.75Z" />
      </svg>
    );
  }

  return <span aria-hidden="true" className="size-[18px] bg-current" style={{ mask: `url(/icons/${type}.svg) center / contain no-repeat` }} />;
}

// children은 이름·직책·학과. 좁은 카드에서 이메일이 그 바로 아래에 열려야 해서 함께 감싼다.
export function MemberContactLinks({ name, email, links, children }: { name: string; email?: string; links?: SNSLinks; children: ReactNode }) {
  const t = useTranslations("MemberCard");
  const [emailOpen, setEmailOpen] = useState(false);
  const emailId = useId();
  const contacts: { type: SNSType; href: string }[] = [];
  for (const type of SNSLinksOrder) {
    const href = links?.[type];
    if (href) contacts.push({ type, href });
  }

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-3 lg:gap-4">
        {children}
        {/* 간격은 아이콘마다 같은 크기의 정사각형 칸(size-8)이 만들어 좌우와 상하가 같다. 한 줄에 휴대폰 폭에서는 두 개, 중간 폭에서는 네 개까지 놓인다.
            -mr은 마지막 칸의 오른쪽 여백만큼 당겨 카드 끝선에 맞춘다. */}
        {(contacts.length > 0 || email) && (
          <div className="-mr-[7px] flex max-w-16 shrink-0 flex-wrap justify-end @min-[22rem]:max-w-32 @min-[26rem]:max-w-none">
            {contacts.map(({ type, href }) => (
              <a
                key={type}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name} ${t(type)}`}
                title={t(type)}
                className={contactClass}
              >
                <MemberContactIcon type={type} />
              </a>
            ))}
            {email && (
              <button
                type="button"
                onClick={() => setEmailOpen((open) => !open)}
                aria-expanded={emailOpen}
                aria-controls={`${emailId}-side ${emailId}-below`}
                aria-label={`${name} ${t("email")}`}
                title={t("email")}
                className={`${contactClass} cursor-pointer text-[#6B7488]! hover:text-primary-deep! focus-visible:text-primary-deep!`}
              >
                <EmailIcon open={emailOpen} />
              </button>
            )}
          </div>
        )}
        {/* 넓은 카드: 아이콘 오른쪽으로 열린다. width: auto는 transition이 안 되므로 글자 수(ch)로
            잡은 max-width를 움직이고, 닫혔을 때는 음수 여백으로 gap을 상쇄한다. */}
        {email && (
          <p
            id={`${emailId}-side`}
            style={{ "--email-width": `${email.length}ch` } as CSSProperties}
            className={`hidden shrink-0 overflow-hidden text-sm whitespace-nowrap text-muted select-all @min-[34rem]:block ${emailTransition} ${
              emailOpen ? "visible max-w-(--email-width) opacity-100" : "invisible -ml-3 max-w-0 opacity-0 lg:-ml-4"
            }`}
          >
            {email}
          </p>
        )}
      </div>
      {/* 좁은 카드: 소개 바로 아래에 열린다. 소개가 짧으면 사진 높이 안에 들어가고, 영어처럼
          소개가 여러 줄이면 카드가 한 줄쯤 늘어난다. */}
      {email && (
        <div
          id={`${emailId}-below`}
          className={`grid @min-[34rem]:hidden ${emailTransition} ${
            emailOpen ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"
          }`}
        >
          <p className="min-h-0 overflow-hidden text-[15px] leading-6 wrap-anywhere text-muted select-all">{email}</p>
        </div>
      )}
    </div>
  );
}
