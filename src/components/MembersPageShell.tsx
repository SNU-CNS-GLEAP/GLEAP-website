import { ALUMNI_HREF } from "@/content/members";
import { defaultMembersContent } from "@/content/managed-site";
import { publicPageWidth, SectionHeader } from "@/components/SectionHeader";

export function MembersPageShell({ locale, title, current, children }: {
  locale: string;
  title: string;
  current: "members" | "alumni";
  children: React.ReactNode;
}) {
  const language = locale === "en" ? "en" : "ko";
  const members = defaultMembersContent.copy[language];
  const alumni = defaultMembersContent.alumniCopy[language];
  const tabs = [
    { href: "/members", label: members.activeMembers, current: current === "members" },
    { href: ALUMNI_HREF, label: alumni.title, current: current === "alumni" },
  ];
  const contentSpacing = current === "members" ? "pt-12 pb-[clamp(2rem,4vw,4rem)]" : "py-[clamp(2rem,4vw,4rem)]";

  return (
    <main className={`flex-1 bg-background ${language === "ko" ? "break-keep wrap-break-word" : ""}`}>
      <SectionHeader title={title} navLabel={members.title} tabs={tabs} />
      <div className={`${publicPageWidth} ${contentSpacing}`}>{children}</div>
    </main>
  );
}
