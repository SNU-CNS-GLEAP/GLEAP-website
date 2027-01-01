import "server-only";
import { cohortRecords, type Member } from "@/content/members";
import { cohortNumber } from "@/lib/member-policy";

// DB의 roster_id에 저장되는 값. 명단 파일에 따로 적지 않고 기수와 이름으로 만든다(예: "14-홍길동").
// 명단에서 이름이나 기수를 고치면 연결이 끊기므로 관리자 화면에서 다시 골라야 한다.
export function rosterKey(cohortId: number, member: Pick<Member, "surname" | "givenName">) {
  return `${cohortId}-${member.surname.ko}${member.givenName.ko}`;
}

// 이름 공개에 동의하지 않은 회원(hiddenMembers)은 넣지 않는다. 운영진이 이름과 기수를 직접 입력한다.
export const roster = cohortRecords.flatMap((cohort) => cohort.members.map((member) => ({
  id: rosterKey(cohort.id, member),
  name: member.surname.ko + member.givenName.ko,
  cohort: cohort.id,
  photo: member.photo ?? null,
  email: member.email ?? null,
  links: member.links ?? {},
})));
export const rosterById = new Map(roster.map((r) => [r.id, r]));
if (rosterById.size !== roster.length) {
  const duplicate = roster.find((r) => rosterById.get(r.id) !== r);
  throw new Error(`같은 기수에 이름이 같은 회원이 있습니다(${duplicate?.id}). 명단에서 이름을 구분해 주세요. 예: 홍길동A, 홍길동B`);
}

export function assignedProfile(rosterId: string, name: string, value: string) {
  const entry = rosterById.get(rosterId);
  if (rosterId && !entry) throw new Error("구성원 명단을 다시 확인해 주세요.");
  const n = cohortNumber(value);
  if (!entry && value && !n) throw new Error("기수는 숫자로 입력해 주세요.");
  // 화면에 적힌 값을 그대로 저장하고, 비어 있을 때만 명단의 값을 쓴다.
  const cohort = n ?? entry?.cohort;
  return { rosterId: entry?.id ?? null, invitedName: name || entry?.name || "", cohort: cohort ? `${cohort}기` : null };
}
