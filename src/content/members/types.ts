import type { LocalizedText } from "@/lib/localized-text";


// 타입 확인하고 입력하세요! 에러가 뜬다면 여기서 났을 것.

export type Member = {
  // 발급 후에는 이름 변경·기수 이동 시에도 유지하고 다른 사람에게 재사용하지 않는다.
  rosterId?: string;
  surname: LocalizedText;
  givenName: LocalizedText;
  role?: LocalizedText;
  department: LocalizedText;
  // public/members/ 안의 경로. 파일명은 "{기수id}{실명}.jpg" (예: /members/15문현호.jpg).
  photo?: string;
  // 평소처럼 "@"로 적으면 된다. 사이트에는 index.ts가 " at " 표기로 바꿔서 내보낸다.
  email?: string;
  links?: SNSLinks
};


// SNS 링크의 종류와 공개 순서는 여기서 지정합니다.
// 단, 아이콘은 반드시 이 이름.svg 형식으로 public/icons/ 안에 있어야 함.

export type SNSLinks = {
  tistory?: string;
  naverblog?: string;
  instagram?: string;
  github?: string;
  linkedin?: string;
};

// 공개 순서 기준: 가장 formal한 것부터. (LinkedIn, GitHub, Tistory, Naver Blog, Instagram)
export const SNSLinksOrder = [
  "linkedin", "github", "tistory", "naverblog", "instagram"
] as const;


// cohorts/*.ts 파일이 쓰는 원본 타입. 이름이 전부 들어 있으므로 서버 밖으로 내보내지 말 것.
export type CohortRecord = {
  id: number;
  label: LocalizedText;
  description: LocalizedText;
  members: Member[];
  // 이름 공개에 동의하지 않은(또는 아직 확인하지 못한) 멤버들. members와 배타적으로 둘 것.
  // 화면에는 이름 대신 "GLEAP"과 학과만 나온다. 동의를 받으면 해당 줄을 members로 옮기면 공개된다.
  hiddenMembers: Member[];
};

// 페이지와 컴포넌트가 쓰는 공개용 타입. 비공개 멤버는 이름이 가려진 채 members에 합쳐져 있다.
export type Cohort = Omit<CohortRecord, "hiddenMembers">;
