import Image from "next/image";
import { MemberContactLinks } from "@/components/MemberContactLinks";
import { PlaceholderPortrait } from "@/components/PlaceholderPortrait";
import type { Member } from "@/content/members";
import { portraitCrops } from "@/content/members/portrait-crops";
import { localize } from "@/lib/localized-text";
import styles from "./MemberRoster.module.css";

const photoWidth = 88;
const photoHeight = 104;

function MemberCard({ member, locale, cohortId, index }: { member: Member; locale: string; cohortId: number; index: number }) {
  const surname = localize(member.surname, locale);
  const givenName = localize(member.givenName, locale);
  const name = locale === "ko"
    ? `${surname.text}${givenName.text}`
    : `${givenName.text} ${surname.text}`;
  const department = localize(member.department, locale);
  const role = member.role ? localize(member.role, locale) : null;
  const crop = member.photo ? portraitCrops[member.photo] : undefined;
  const photoSize = Math.ceil(Math.max(photoWidth, photoHeight * (crop?.sourceAspect ?? 1)) * (crop?.zoom ?? 1));

  return (
    <li className="@container flex min-w-0 items-center gap-3 py-5 lg:gap-4">
      <div
        className="relative shrink-0 overflow-hidden rounded-md bg-[#EEF1F6] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-primary-deep/8"
        style={{ width: photoWidth, height: photoHeight }}
        aria-hidden={member.photo ? undefined : true}
      >
        {member.photo ? (
          <Image
            src={member.photo}
            alt={name}
            fill
            sizes={`${photoSize}px`}
            loading="lazy"
            className="object-cover"
            style={crop && {
              objectPosition: crop.position,
              transformOrigin: crop.position,
              transform: `scale(${crop.zoom})`,
            }}
          />
        ) : (
          <PlaceholderPortrait cohortId={cohortId} index={index} />
        )}
      </div>
      <MemberContactLinks name={name} email={member.email} links={member.links}>
        <div className="min-w-0 flex-1 wrap-break-word">
          <h3 className="text-xl leading-tight font-bold text-primary-deep" lang={surname.lang}>{name}</h3>
          <p className="mt-1 text-[15px] leading-6 text-muted">
            {role?.text && <><span lang={role.lang}>{role.text}</span>{" · "}</>}
            <span lang={department.lang}>{department.text}</span>
          </p>
        </div>
      </MemberContactLinks>
    </li>
  );
}

export function MemberRoster({ members, locale, cohortId }: { members: readonly Member[]; locale: string; cohortId: number }) {
  return (
    <ul className={`${styles.roster} grid grid-cols-1 gap-x-16 sm:grid-cols-2`} role="list">
      {members.map((member, index) => (
        <MemberCard
          key={`${member.surname.ko}${member.givenName.ko}-${index}`}
          member={member}
          locale={locale}
          cohortId={cohortId}
          index={index}
        />
      ))}
    </ul>
  );
}
