// 사진이 없는 구성원 카드에 들어가는 얼굴 없는 사람 모양.
// 머리 스타일과 색은 기수 번호와 명단 순서로만 정한다. 실제 인물의 특징을 반영하지 말 것 —
// 이름을 가린 사람이 누구인지 짐작하게 하면 안 된다.

const palettes = [
  { background: "#E3EAF6", clothes: "#3B5B92", hair: "#26324A" },
  { background: "#F6E9DC", clothes: "#C27C4E", hair: "#5B3A29" },
  { background: "#E1F0EA", clothes: "#4B8B78", hair: "#2F3E3A" },
  { background: "#EFE6F5", clothes: "#8468A8", hair: "#46365C" },
  { background: "#F8E6E8", clothes: "#B8616F", hair: "#6B3F35" },
];

const skin = "#F7F3EE";

const crop = "M28 44C25 27 33 19 44 19s19 8 16 25c-2-7-5-11-9-12-8 1-15 0-19-1-2 3-3 7-4 13Z";
const centerPart = "M28 45C26 28 34 20 44 20s18 8 16 25c-6-3-12-9-16-17-4 8-10 14-16 17Z";
const pulledBack = "M28 42c-1-14 6-21 16-21s17 7 16 21c-3-8-9-11-16-11s-13 3-16 11Z";

// back은 얼굴 뒤, front는 얼굴 앞에 그려진다.
const hairstyles = [
  { back: null, front: <path d={crop} /> },
  {
    back: <path d="M25 46c-2-19 7-28 19-28s21 9 19 28l3 34H22Z" />,
    front: <path d={centerPart} />,
  },
  { back: <circle cx="44" cy="15" r="8" />, front: <path d={pulledBack} /> },
  {
    back: <path d="M25 44c-1-17 7-26 19-26s20 9 19 26v15c0 4-3 6-7 6H32c-4 0-7-2-7-6Z" />,
    front: <path d="M29 40c-1-13 6-19 15-19s16 6 15 19Z" />,
  },
  {
    back: null,
    front: (
      <>
        <circle cx="29" cy="36" r="6" />
        <circle cx="32" cy="27" r="7" />
        <circle cx="41" cy="22" r="8" />
        <circle cx="51" cy="23" r="7" />
        <circle cx="57" cy="30" r="6" />
        <circle cx="59" cy="38" r="5" />
      </>
    ),
  },
  {
    back: <path d="M54 24c14-2 20 9 17 23-1 7-1 12 2 17-10 0-15-7-13-18 1-8-1-15-6-22Z" />,
    front: <path d={pulledBack} />,
  },
  { back: null, front: <path d="M28 43c-3-13 0-20 5-22l2-6 6 4 6-5 3 5 7-1-1 6c5 4 6 10 4 19-2-6-4-9-7-11-9 2-16 1-21 0-2 3-3 6-4 11Z" /> },
];

// 35가지 조합(머리 7종 × 색 5종)을 기수마다 12칸, 카드마다 9칸씩 건너뛰며 고른다. 둘 다 35와
// 서로소라서 한 기수 안에서도(35명까지), 여러 기수의 같은 자리에서도(35개 기수까지) 겹치지
// 않는다. Math.random()은 서버와 브라우저의 결과가 달라져 쓸 수 없다.
export function PlaceholderPortrait({ cohortId, index }: { cohortId: number; index: number }) {
  const variant = cohortId * 12 + index * 9;
  const { background, clothes, hair } = palettes[variant % palettes.length];
  const { back, front } = hairstyles[variant % hairstyles.length];

  return (
    <svg aria-hidden="true" viewBox="0 0 88 104" className="size-full">
      <rect width="88" height="104" fill={background} />
      <g fill={hair}>{back}</g>
      <path d="M10 104c0-19 14-28 34-28s34 9 34 28Z" fill={clothes} />
      <path d="M37 56h14v19c0 9-14 9-14 0Z" fill={skin} />
      <path d="M37 60c4 5 10 5 14 0v5c-4 4-10 4-14 0Z" fill={hair} opacity="0.12" />
      <ellipse cx="44" cy="44" rx="15" ry="18" fill={skin} />
      <g fill={hair}>{front}</g>
    </svg>
  );
}
