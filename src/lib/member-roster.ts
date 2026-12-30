import "server-only";
import { cohorts } from "@/content/members";
import { cohortNumber } from "@/lib/member-policy";

// 이름 공개에 동의하지 않은 회원은 rosterId가 없어 이 목록에 나오지 않는다. 운영진이 이름과 기수를 직접 입력한다.
export const roster = cohorts.flatMap((cohort) => cohort.members.map((member) => ({
  id: member.rosterId ?? "",
  name: member.surname.ko + member.givenName.ko,
  cohort: cohort.id,
  photo: member.photo ?? null,
  // 화면용 명단은 "@"를 " at "으로 바꿔 두기도 하므로 원래 주소로 되돌린다.
  email: member.email?.replace(" at ", "@") ?? null,
}))).filter((entry) => entry.id);
export const rosterById = new Map(roster.map((r) => [r.id, r]));
if (rosterById.size !== roster.length) throw new Error("Duplicate roster ID");

export function assignedProfile(rosterId: string, name: string, value: string) {
  const entry = rosterById.get(rosterId);
  if (rosterId && !entry) throw new Error("구성원 명단을 다시 확인해 주세요.");
  const n = cohortNumber(value);
  if (!entry && value && !n) throw new Error("기수는 숫자로 입력해 주세요.");
  // 화면에 적힌 값을 그대로 저장하고, 비어 있을 때만 명단의 값을 쓴다.
  const cohort = n ?? entry?.cohort;
  return { rosterId: entry?.id ?? null, invitedName: name || entry?.name || "", cohort: cohort ? `${cohort}기` : null };
}
