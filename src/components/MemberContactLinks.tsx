import { useTranslations } from "next-intl";
import { SNSLinksOrder, type SNSLinks } from "@/content/members/types";
import styles from "./MemberRoster.module.css";

type ContactType = (typeof SNSLinksOrder)[number] | "email";

const contactClass = "inline-flex size-10 shrink-0 items-center justify-center rounded text-[#6B7488] transition-colors last:justify-end hover:text-primary-deep focus-visible:text-primary-deep focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-deep";

function MemberContactIcon({ type }: { type: ContactType }) {
  if (type === "email") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]">
        <rect x="2.75" y="4.75" width="18.5" height="14.5" rx="2" />
        <path d="m3.5 6 8.5 7 8.5-7" />
      </svg>
    );
  }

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

export function MemberContactLinks({ name, email, links }: { name: string; email?: string; links?: SNSLinks }) {
  const t = useTranslations("MemberCard");
  const contacts: { type: ContactType; href: string }[] = [];
  for (const type of SNSLinksOrder) {
    const href = links?.[type];
    if (href) contacts.push({ type, href });
  }
  if (email) contacts.push({ type: "email", href: `mailto:${email}` });
  if (!contacts.length) return null;
  const compactWidth = contacts.length > 2 ? "max-w-20" : "max-w-10 lg:max-w-20";

  return (
    <div className={`${styles.contacts} flex shrink-0 flex-wrap justify-end xl:max-w-none xl:flex-nowrap ${compactWidth}`}>
      {contacts.map(({ type, href }) => (
        <a
          key={type}
          href={href}
          target={type === "email" ? undefined : "_blank"}
          rel={type === "email" ? undefined : "noopener noreferrer"}
          aria-label={`${name} ${t(type)}`}
          title={t(type)}
          className={contactClass}
        >
          <MemberContactIcon type={type} />
        </a>
      ))}
    </div>
  );
}
