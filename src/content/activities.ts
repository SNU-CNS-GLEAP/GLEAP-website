import type { LocalizedText } from "@/lib/localized-text";

export type ActivityCategoryId = "academic" | "social" | "exchange";

export type ActivityPhoto = {
  src: string;
  alt: LocalizedText;
  cropPosition?: string;
  coverSheet?: {
    width: number;
    height: number;
    covers: { left: number; top: number; width: number; height: number }[];
  };
};

export type ActivityCategory = {
  id: ActivityCategoryId;
  title: LocalizedText;
  description: LocalizedText;
  programs: { name: LocalizedText; description?: LocalizedText; photo?: ActivityPhoto }[];
};

// Photo entries reference the original assets. Cropping is applied only in the layout.
export const activityCategories: ActivityCategory[] = [
  {
    id: "social",
    title: { ko: "사회공헌", en: "Social Impact" },
    description: {
      ko: "배운 과학을 고등학생들과 나눕니다.",
      en: "We share what we've learned about science with high school students.",
    },
    programs: [
      {
        name: { ko: "자연과학콘서트", en: "Natural Science Concert" },
        description: {
          ko: "해마다 고등학생을 위한 강연을 엽니다. 수학부터 지구과학까지 자연과학의 여러 분야에서 회원들이 직접 주제를 고르고 강연합니다. 2026년에는 서울과 부산에서 열었습니다.",
          en: "Each year, we hold talks for high school students. Members choose their own topics across the natural sciences, from mathematics to earth science, and give the talks themselves. In 2026, the concert took place in Seoul and Busan.",
        },
        photo: {
          src: "/activities/natural-science-concert.jpeg",
          alt: { ko: "2026년 부산 자연과학콘서트 단체 사진", en: "Group photo at the 2026 Natural Science Concert in Busan" },
          cropPosition: "center 53%",
        },
      },
      {
        name: { ko: "톡톡멘토링", en: "Ttok-Ttok Mentoring" },
        description: {
          ko: "관악구청과 함께 관악구 고등학생을 1년 동안 멘토링합니다. 2024년에는 전자기유도와 아이오딘 시계반응을 실험하고, 주제 선정부터 발표와 피드백까지 함께했습니다.",
          en: "In partnership with the Gwanak-gu Office, we mentor high school students in Gwanak for a year. In 2024, we explored electromagnetic induction and the iodine clock reaction through experiments, and worked with students from choosing a topic through presenting and receiving feedback.",
        },
        photo: {
          src: "/activities/ttok-ttok-mentoring.png",
          alt: { ko: "톡톡멘토링에서 진행한 교실 수업", en: "A classroom session during Ttok-Ttok Mentoring" },
          cropPosition: "center 43%",
        },
      },
    ],
  },
  {
    id: "academic",
    title: { ko: "학술", en: "Academic" },
    description: {
      ko: "전공이 다른 학생들이 함께 공부하고, 과학 이야기를 쉽게 전합니다.",
      en: "Students from different majors learn together and make science stories easy to understand.",
    },
    programs: [
      {
        name: { ko: "학술 세미나", en: "Academic Seminar" },
        description: {
          ko: "매월 마지막 정기 회의가 끝나면 학술 세미나를 엽니다. 누구나 전공과 상관없이 관심 있는 주제를 30분 동안 발표하고, 5분 정도 질문을 주고받습니다.",
          en: "We hold an academic seminar after the last regular meeting of each month. Any member can give a 30-minute talk on a topic that interests them, regardless of major, followed by about five minutes of questions and discussion.",
        },
        photo: {
          src: "/activities/academic-seminar.png",
          alt: { ko: "학술 세미나에서 발표하는 GLEAP 구성원", en: "A GLEAP member presenting at an academic seminar" },
          cropPosition: "center 77%",
        },
      },
      {
        name: { ko: "월간 GLEAP", en: "Monthly GLEAP" },
        description: {
          ko: "매월 1일, 과학 이야기를 담은 카드뉴스를 홈페이지와 인스타그램에 올립니다. 주제는 글쓴이가 직접 고르고, 다른 회원들의 의견을 받아 누구나 이해하기 쉽게 다듬습니다.",
          en: "On the first day of each month, we share illustrated science stories on our website and Instagram. Writers choose their own topics and use feedback from other members to make the stories easy for anyone to understand.",
        },
        photo: {
          src: "/activities/monthly-gleap.png",
          alt: { ko: "월간 GLEAP 카드뉴스 표지 모음", en: "A collection of Monthly GLEAP covers" },
          coverSheet: {
            width: 1040,
            height: 340,
            covers: [
              { left: 172, top: 0, width: 174, height: 172 },
              { left: 346, top: 0, width: 173, height: 172 },
              { left: 693, top: 0, width: 174, height: 172 },
              { left: 867, top: 0, width: 173, height: 172 },
              { left: 0, top: 172, width: 172, height: 168 },
              { left: 172, top: 172, width: 175, height: 168 },
              { left: 347, top: 172, width: 174, height: 168 },
              { left: 867, top: 172, width: 173, height: 168 },
            ],
          },
        },
      },
      {
        name: { ko: "유학설명회", en: "Graduate Study Abroad Information Session" },
        description: {
          ko: "해외 대학원에 진학한 선배들을 초청해 온라인 설명회를 엽니다. 2026년 6월에는 화학, 수학, 통계학 분야의 선배 세 명을 연사로 초청했습니다.",
          en: "We invite alumni who have gone on to graduate school abroad to speak at an online information session. In June 2026, we invited three alumni from chemistry, mathematics, and statistics.",
        },
      },
    ],
  },
  {
    id: "exchange",
    title: { ko: "교류", en: "Exchange" },
    description: {
      ko: "다른 학교와 다른 나라, 앞선 기수의 과학도들을 만납니다.",
      en: "We meet fellow science students from other schools and countries, as well as alumni from earlier cohorts.",
    },
    programs: [
      {
        name: { ko: "해외학술문화탐방", en: "Overseas Academic & Cultural Exploration" },
        description: {
          ko: "해외 대학과 연구기관을 방문합니다. 2025년에는 싱가포르에서 A*STAR를 둘러보고 싱가포르국립대학교 학생들과 교류했습니다. 2026년에는 독일과 스위스를 다녀왔습니다.",
          en: "We visit universities and research institutions abroad. In 2025, we toured A*STAR in Singapore and met with students at the National University of Singapore. In 2026, we visited Germany and Switzerland.",
        },
        photo: {
          src: "/activities/overseas-study.png",
          alt: { ko: "2026년 독일·스위스 해외학술문화탐방 단체 사진", en: "Group photo from the 2026 academic and cultural trip to Germany and Switzerland" },
        },
      },
      {
        name: { ko: "국내 학생단체 교류", en: "Domestic Student Organization Exchange" },
        description: {
          ko: "서울대학교 공과대학의 공우(STEM)와 함께 학술 세미나를 열고, KAIST의 KPF와는 해마다 '사이사이 캠프'에서 과학과 사회 문제를 토론합니다.",
          en: "We hold joint academic seminars with STEM at Seoul National University's College of Engineering. Each year, we discuss science and social issues with KAIST's KPF at Saisai Camp.",
        },
        photo: {
          src: "/home/exchange.webp",
          alt: { ko: "국내 학생단체 교류 현장", en: "Students at a domestic exchange event" },
          cropPosition: "center top",
        },
      },
      {
        name: { ko: "GLEAP의 밤", en: "Night of GLEAP" },
        description: {
          ko: "졸업한 선배와 현재 구성원이 만나는 홈커밍 행사입니다. 진로와 학술 강연을 듣고, 연구와 진로에 대해 궁금한 점을 묻고 답합니다.",
          en: "Night of GLEAP is a homecoming event for alumni and current members. Attendees hear career and academic talks and ask questions about research and career paths.",
        },
        photo: {
          src: "/activities/gleap-night.png",
          alt: { ko: "GLEAP의 밤 단체 사진", en: "Group photo from Night of GLEAP" },
        },
      },
    ],
  },
];

const activityNavOrder: Record<ActivityCategoryId, number> = { academic: 0, exchange: 1, social: 2 };
export const activityNavigationItems = [...activityCategories].sort((first, second) => activityNavOrder[first.id] - activityNavOrder[second.id]);
