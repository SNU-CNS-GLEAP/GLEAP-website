import type { LocalizedText } from "@/lib/localized-text";
import { isPublicPageVisible } from "./public-page-visibility";

export type AboutPageKey = "overview" | "dean" | "history" | "schedule";

export type AboutNavigationItem = {
  id: AboutPageKey;
  href: "/about" | "/about/dean" | "/about/history" | "/about/schedule";
  label: LocalizedText;
  description: LocalizedText;
};

const allAboutNavigationItems: AboutNavigationItem[] = [
  {
    id: "overview",
    href: "/about",
    label: { ko: "GLEAP 소개", en: "About GLEAP" },
    description: {
      ko: "GLEAP의 정체성과 세 가지 활동 축",
      en: "Our identity and three program pillars",
    },
  },
  {
    id: "dean",
    href: "/about/dean",
    label: { ko: "학장님 인사말", en: "Message from the Dean" },
    description: {
      ko: "공식 인사말 준비 중",
      en: "Official message coming soon",
    },
  },
  {
    id: "history",
    href: "/about/history",
    label: { ko: "연혁", en: "History" },
    description: {
      ko: "2012년 창설부터 이어진 성장의 기록",
      en: "Milestones since GLEAP was founded in 2012",
    },
  },
  {
    id: "schedule",
    href: "/about/schedule",
    label: { ko: "연간 일정", en: "Annual Schedule" },
    description: {
      ko: "선발부터 학술·교류·사회공헌까지의 한 해",
      en: "A year of selection, academic work, exchange, and service",
    },
  },
];

export const aboutNavigationItems = allAboutNavigationItems.filter(({ href }) => isPublicPageVisible(href));

export const deanPageContent = {
  ko: {
    title: "학장님 인사말",
    lede: "공식 인사말을 준비하고 있습니다.",
    status: "준비 중",
    description: "내용이 확정되는 대로 이 페이지에서 안내드리겠습니다.",
  },
  en: {
    title: "Message from the Dean",
    lede: "The official message from the dean is being prepared.",
    status: "Coming soon",
    description: "It will be published here once the final text is confirmed.",
  },
} as const;

export const historyPageContent = {
  ko: {
    title: "연혁",
    lede: "2012년부터 지금까지 GLEAP이 걸어온 길입니다.",
    present: "현재",
    entries: [
      {
        year: "2012",
        title: "GLEAP 창설 · 1기 발족",
        description: "서울대학교 자연과학대학 공인 학부생 우수학생자치단체로 출발했습니다. 1기 14명과 2기 19명이 초창기를 함께했습니다.",
      },
      {
        year: "2014",
        title: "자연과학콘서트 시작",
        description: "직접 준비한 자연과학 강연을 고등학생에게 들려주기 시작했습니다.",
      },
      {
        year: "2020",
        title: "월간 GLEAP 창간",
        description: "흥미로운 과학 이야기를 쉬운 카드뉴스로 만들어 매달 발행하기 시작했습니다.",
      },
      {
        year: "2023",
        title: "학술·교류·사회공헌 체계 정비",
        description: "학술, 교류, 사회공헌 세 분야로 활동을 정리했습니다.",
      },
      {
        year: "2025",
        title: "싱가포르 해외학술문화탐방",
        description: "싱가포르국립대학교 학생들과 교류하고, CQT를 비롯한 연구기관을 방문했습니다.",
      },
      {
        year: "2026",
        title: "독일·스위스 해외학술문화탐방",
        description: "2026년 1월 12일부터 20일까지 독일과 스위스를 다녀왔습니다.",
      },
      {
        year: "NOW",
        title: "GLEAP의 오늘",
        description: "약 20명의 학생이 모든 활동을 직접 기획하고 운영합니다.",
      },
    ],
  },
  en: {
    title: "History",
    lede: "This is GLEAP’s journey from 2012 to the present.",
    present: "Present",
    entries: [
      {
        year: "2012",
        title: "GLEAP founded · First cohort begins",
        description: "GLEAP began as an officially recognized, student-led undergraduate honor society at Seoul National University’s College of Natural Sciences. Its early members included 14 from the first cohort and 19 from the second.",
      },
      {
        year: "2014",
        title: "Natural Science Concert launched",
        description: "Members began preparing and delivering their own natural science lectures for high school students.",
      },
      {
        year: "2020",
        title: "Monthly GLEAP launched",
        description: "GLEAP began publishing monthly illustrated posts that made interesting science stories easy to understand.",
      },
      {
        year: "2023",
        title: "Academic, exchange, and social outreach programs organized",
        description: "GLEAP organized its activities around academics, exchange, and social outreach.",
      },
      {
        year: "2025",
        title: "Singapore field study",
        description: "Members exchanged ideas with students at the National University of Singapore and visited research institutions including CQT.",
      },
      {
        year: "2026",
        title: "Germany and Switzerland field study",
        description: "From January 12 to 20, 2026, we visited Germany and Switzerland.",
      },
      {
        year: "NOW",
        title: "GLEAP Today",
        description: "About 20 students plan and run all activities themselves.",
      },
    ],
  },
} as const;

export const schedulePageContent = {
  ko: {
    title: "연간 일정",
    recurringTitle: "한 해 내내 이어지는 활동",
    recurringPeriod: "1년 내내",
    recurring: ["정기 회의", "학술 세미나", "저널클럽", "월간 GLEAP"],
  },
  en: {
    title: "Annual Schedule",
    recurringTitle: "Programs running throughout the year",
    recurringPeriod: "Year-round",
    recurring: ["Regular meetings", "Academic seminars", "Journal club", "Monthly GLEAP"],
  },
} as const;

export const scheduleEntries = [
  {
    firstMonth: 1,
    lastMonth: 2,
    title: { ko: "해외학술문화탐방 · 연간 기획", en: "Overseas field study · Annual planning" },
    description: {
      ko: "해외 대학과 연구기관을 방문하고 한 해 계획을 세웁니다.",
      en: "Members visit universities and research institutions abroad and make plans for the year.",
    },
  },
  {
    firstMonth: 3,
    lastMonth: 3,
    title: { ko: "신입회원 선발 · 오리엔테이션", en: "New-member selection · Orientation" },
    description: {
      ko: "새 기수를 선발하고 선후배가 처음 만납니다.",
      en: "GLEAP selects a new cohort, and new and returning members meet for the first time.",
    },
  },
  {
    firstMonth: 4,
    lastMonth: 5,
    title: { ko: "학술 활동 · 지역 멘토링 시작", en: "Academic programs · Youth mentoring begins" },
    description: {
      ko: "학술 세미나와 저널클럽, GLEAMING을 시작합니다.",
      en: "Academic seminars, journal clubs, and GLEAMING begin.",
    },
  },
  {
    firstMonth: 5,
    lastMonth: 6,
    title: { ko: "국내 학생단체 교류", en: "Domestic student exchanges" },
    description: {
      ko: "공우(STEM), KPF, 티:움(TI:um) 등과 함께 세미나와 교류 행사를 엽니다.",
      en: "GLEAP holds seminars and exchange events with groups such as STEM, KPF, and TI:um.",
    },
  },
  {
    firstMonth: 7,
    lastMonth: 8,
    title: { ko: "자연과학콘서트", en: "Natural Science Concert" },
    description: {
      ko: "고등학생에게 자연과학의 여러 분야를 소개하는 강연을 엽니다.",
      en: "Members give talks introducing high school students to different fields of natural science.",
    },
  },
  {
    firstMonth: 9,
    lastMonth: 10,
    title: { ko: "2학기 학술·사회공헌 프로젝트", en: "Second-semester academic and outreach projects" },
    description: {
      ko: "팀별 프로젝트와 멘토링, 교류 활동을 이어갑니다.",
      en: "Team projects, mentoring, and exchange activities continue.",
    },
  },
  {
    firstMonth: 11,
    lastMonth: 11,
    title: { ko: "GLEAP의 밤", en: "Night of GLEAP" },
    description: {
      ko: "수료한 선배를 초청해 연구와 진로 이야기를 듣습니다.",
      en: "Members invite alumni to share their research and career experiences.",
    },
  },
  {
    firstMonth: 12,
    lastMonth: 12,
    title: { ko: "연간 결산 · 인수인계", en: "Annual review · Handover" },
    description: {
      ko: "한 해를 정리하고 다음 운영진에게 인수인계합니다.",
      en: "Members wrap up the year and hand over responsibilities to the incoming leadership.",
    },
  },
] as const;
