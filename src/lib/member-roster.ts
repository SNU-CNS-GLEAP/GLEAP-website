import "server-only";
import { cohorts } from "@/content/members";
import { cohortNumber } from "@/lib/member-policy";

export const roster = cohorts.flatMap((cohort) => cohort.members.map((member) => ({
  id: member.rosterId ?? "",
  name: member.surname.ko + member.givenName.ko,
  cohort: cohort.id,
  photo: member.photo ?? null,
}))).filter((entry) => entry.id);
export const rosterById = new Map(roster.map((r) => [r.id, r]));
if (rosterById.size !== roster.length) throw new Error("Duplicate roster ID");

export function assignedProfile(rosterId: string, name: string, value: string) {
  const entry = rosterById.get(rosterId);
  if (rosterId && !entry) throw new Error("구성원 명단을 다시 확인해 주세요.");
  const n = cohortNumber(value);
  if (!entry && value && !n) throw new Error("기수는 숫자로 입력해 주세요.");
  return { rosterId: entry?.id ?? null, invitedName: entry?.name || name,
    cohort: entry ? `${entry.cohort}기` : n ? `${n}기` : null };
}
