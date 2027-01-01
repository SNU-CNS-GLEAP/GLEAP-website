import { SNSLinksOrder, type SNSLinks } from "@/content/members/types";

// 프로필 폼(브라우저)과 저장 로직(서버)이 같은 규칙을 쓴다. 비밀값이나 명단을 여기로 import하지 말 것.
export type LinkType = (typeof SNSLinksOrder)[number];

// 정해진 사이트가 있는 링크만 도메인을 확인한다. 티스토리는 개인 도메인을 쓸 수 있어 제한하지 않는다.
const hosts: Partial<Record<LinkType, RegExp>> = {
  linkedin: /(^|\.)linkedin\.com$/,
  github: /^(www\.)?github\.com$/,
  naverblog: /(^|\.)blog\.naver\.com$/,
  instagram: /^(www\.)?instagram\.com$/,
};

/** 빈 값은 null, 잘못된 주소는 undefined를 돌려준다. */
export function normalizeLink(type: LinkType, input: string): string | null | undefined {
  let value = input.trim();
  if (!value) return null;
  // 인스타그램은 아이디만 적어도 된다.
  if (type === "instagram" && /^@?[a-z0-9._]{1,30}$/i.test(value) && !/^(www\.)?instagram\.com$/i.test(value)) {
    return `https://instagram.com/${value.replace(/^@/, "")}`;
  }
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = `https://${value}`;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password ||
        !url.hostname.includes(".") || url.href.length > 500) return undefined;
    const host = hosts[type];
    if (host && (!host.test(url.hostname) || url.pathname === "/")) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

// 표기만 다른 같은 주소(www, 끝의 /, http와 https)는 같은 것으로 본다.
function comparable(value?: string) {
  return (value ?? "").trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "").toLowerCase();
}

/** 공개 파일의 링크와 회원이 요청한 링크가 다른 항목만 돌려준다. */
export function linkChanges(from: SNSLinks, to: SNSLinks) {
  return SNSLinksOrder.filter((type) => comparable(from[type]) !== comparable(to[type]))
    .map((type) => ({ type, from: from[type] ?? null, to: to[type] ?? null }));
}

/** 회원이 저장한 링크. 한 번도 저장하지 않았으면 명단 파일과 예전 열의 값을 기본값으로 쓴다. */
export function effectiveLinks(
  saved: SNSLinks | null, roster?: SNSLinks, legacy: { instagram?: string | null; github?: string | null } = {},
): SNSLinks {
  if (saved) return saved;
  const links: SNSLinks = { ...roster };
  for (const type of ["instagram", "github"] as const) {
    const value = normalizeLink(type, legacy[type] ?? "");
    if (value) links[type] = value;
  }
  return links;
}

/** cohorts 파일에 그대로 붙여넣을 수 있는 한 줄. */
export function linksSnippet(links: SNSLinks) {
  const entries = SNSLinksOrder.flatMap((type) => links[type] ? [`${type}: ${JSON.stringify(links[type])}`] : []);
  return entries.length ? `links: { ${entries.join(", ")} },` : "";
}
