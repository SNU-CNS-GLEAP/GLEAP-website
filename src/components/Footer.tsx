import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatContentTemplate, localize } from "@/lib/localized-text";
import type { SiteSettingsDocument } from "@/content/managed-site";
import { isPublicPageVisible } from "@/content/public-page-visibility";

const rowClass = "flex flex-col gap-6 py-6 lg:flex-row lg:items-center lg:py-0";
const groupClass = "flex flex-wrap items-center gap-x-6 lg:flex-nowrap lg:whitespace-nowrap";
const labelClass = "w-full text-sm font-bold text-primary-deep lg:w-auto";
const linkClass = "inline-flex min-h-11 items-center transition-colors hover:text-primary-deep focus-visible:text-primary-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-deep lg:min-h-0";

const legalLinks = ([
  { href: "/legal/privacy", label: { ko: "개인정보처리방침", en: "Privacy Policy" } },
  { href: "/legal/terms", label: { ko: "이용약관", en: "Terms of Use" } },
  { href: "/legal/email-rejection", label: { ko: "이메일무단수집거부", en: "No Email Collection" } },
  { href: "/legal/copyright", label: { ko: "저작권 안내", en: "Copyright Notice" } },
] as const).filter(({ href }) => isPublicPageVisible(href));

export function Footer({ settings }: { settings: SiteSettingsDocument }) {
  const locale = useLocale();
  const language = locale === "en" ? "en" : "ko";
  const copy = settings.footer[language];
  const developer = localize(settings.developerName, locale);
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-[94rem] px-6 md:px-10 lg:grid lg:gap-4 lg:py-7 xl:px-12">
        <div className={`${rowClass} text-[15px] leading-5 text-[#4B5568] lg:gap-12`}>
          <div className={groupClass}>
            <h2 className={labelClass}>{copy.contact}</h2>
            <a href={`mailto:${settings.contactEmail}`} className={linkClass}>{settings.contactEmail}</a>
            <a href="https://www.instagram.com/gleap_snucns/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              Instagram
            </a>
          </div>
          <div className={`${groupClass} lg:relative lg:before:absolute lg:before:top-1/2 lg:before:-left-6 lg:before:h-3.5 lg:before:w-px lg:before:-translate-1/2 lg:before:bg-[#CDD5E1]`}>
            <h2 className={labelClass}>{copy.relatedSites}</h2>
            <a href="https://www.snu.ac.kr/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              {copy.university}
            </a>
            <a href="https://science.snu.ac.kr/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              {copy.college}
            </a>
          </div>
        </div>

        <div className={`${rowClass} text-left text-[13px] leading-5 text-[#6B7488]`}>
          {legalLinks.length > 0 && (
            <nav className={groupClass} aria-label={copy.policies}>
              {legalLinks.map(({ href, label }) => (
                <Link key={href} href={href} className={`${linkClass} ${href === "/legal/privacy" ? "font-bold" : ""}`}>
                  {label[language]}
                </Link>
              ))}
            </nav>
          )}
          <div className={groupClass}>
            <span className="w-full lg:w-auto">{formatContentTemplate(copy.rights, { year })}</span>
            <span>
              {copy.developer}{" "}
              <a href={settings.developerLink} target="_blank" rel="noopener noreferrer" lang={developer.lang} className={linkClass}>
                {developer.text}
              </a>
            </span>
            <Link href="/write" className={linkClass}>{copy.admin}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

