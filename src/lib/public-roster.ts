import "server-only";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { connection } from "next/server";
import type { Cohort } from "@/content/members";
import { db } from "@/lib/db";
import { rosterKey } from "@/lib/member-roster";
import { memberAccess, memberProfiles } from "@/lib/schema";

// 공개 명단에는 별도로 동의한 SNS 링크만 덧붙인다. 비공개 정보와 로그인 이메일은 조회하지 않는다.
export async function withPublicLinks(input: Cohort[]): Promise<Cohort[]> {
  await connection();
  try {
    const rows = await db.select({
      key: memberAccess.rosterId, instagram: memberProfiles.instagramUrl, github: memberProfiles.githubUrl,
    }).from(memberAccess)
      .innerJoin(memberProfiles, eq(memberProfiles.userId, memberAccess.verifiedUserId))
      .where(and(isNull(memberAccess.suspendedAt), isNotNull(memberAccess.verifiedAt),
        isNotNull(memberAccess.rosterId), eq(memberProfiles.publishLinks, true)));
    const byKey = new Map(rows.map((r) => [r.key, r]));
    return input.map((c) => ({ ...c, members: c.members.map((m) => {
      const row = byKey.get(rosterKey(c.id, m));
      if (!row) return m;
      const links = { ...m.links };
      if (row.instagram && /^[a-z0-9._]{1,30}$/i.test(row.instagram)) {
        links.instagram = `https://www.instagram.com/${row.instagram}/`;
      }
      if (row.github && /^https:\/\/(www\.)?github\.com\//i.test(row.github)) links.github = row.github;
      return { ...m, links };
    }) }));
  } catch {
    // DB 일시 장애 시 공개 동의가 확인되지 않은 추가 링크는 표시하지 않는다.
    console.error("Public member links unavailable");
    return [...input];
  }
}
