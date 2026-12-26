// 빌드에서는 실행하지 않는다. 승인된 별도 개발용 DB만 로컬에서 명시적으로 선택한다.
import { execFileSync } from "node:child_process";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { checkDB } from "./check-member-db.mjs";

try {
  const branch = execFileSync("git", ["branch","--show-current"], {encoding:"utf8"}).trim();
  if (branch!=="feature/member-neon-auth" || process.env.VERCEL) throw Error();
  const report = await checkDB();
  if (report.status==="READY") {
    console.log("Schema is current.");
  } else {
    if (!["PENDING_0008_0009","PENDING_0009"].includes(report.status) || process.argv[2]!==`--confirmed-dev=${report.target}`) throw Error();
    await migrate(drizzle(process.env.DATABASE_URL_UNPOOLED), { migrationsFolder:"./drizzle" });
    if ((await checkDB()).status!=="READY") throw Error();
    console.log("Member migration verified.");
  }
} catch {
  console.error("Migration not confirmed. Run npm run db:check and review the isolated development target and history. Do not retry blindly.");
  process.exitCode=1;
}
