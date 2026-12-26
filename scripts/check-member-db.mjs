// 읽기 전용. 스키마와 이력, 운영상 필요한 집계만 반환한다. 회원별 값과 연결 문자열은 출력하지 않는다.
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { assess, verifyHistory } from "./member-db-state.mjs";

config({ path: ".env.local", quiet: true });
const options = { readOnly:true, isolationLevel:"RepeatableRead" };
function identity(value) {
  const u = new URL(value);
  return u.hostname.replace(/-pooler(?=\.)/, "") + ":" + u.port + u.pathname;
}
export async function checkDB() {
  verifyHistory();
  const app = process.env.DATABASE_URL, direct = process.env.DATABASE_URL_UNPOOLED;
  if (!app || !direct) return {status:"MISSING_CONNECTION"};
  if (identity(app)!==identity(direct)) return {status:"TARGET_MISMATCH"};
  const target = createHash("sha256").update(identity(direct)).digest("hex").slice(0,12);
  const sql=neon(direct);
  const [[{tracked}]]=await sql.transaction([sql`select to_regclass('drizzle.__drizzle_migrations') is not null as tracked`],options);
  const [columns,keys,indices,history,triggers] = await sql.transaction([
    sql`select c.relname as tbl,a.attname as col,format_type(a.atttypid,a.atttypmod) as typ,
        a.attnotnull as required,pg_get_expr(d.adbin,d.adrelid) as dflt,c.relrowsecurity as rls
      from pg_class c join pg_attribute a on a.attrelid=c.oid
      left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
      where c.relnamespace='public'::regnamespace and c.relkind in ('r','p') and a.attnum>0 and not a.attisdropped`,
    sql`select c.relname as tbl,k.conname as name,k.contype as kind,
        k.convalidated and not k.condeferrable and (k.contype not in ('p','u') or exists (
          select 1 from pg_index x join pg_class ix on ix.oid=x.indexrelid
          join pg_am am on am.oid=ix.relam
          where x.indexrelid=k.conindid and x.indrelid=c.oid and x.indisunique and x.indimmediate
            and x.indisvalid and x.indisready and x.indislive and x.indpred is null
            and x.indexprs is null and x.indnkeyatts=x.indnatts and am.amname='btree'
        )) as valid,
        pg_get_expr(k.conbin,k.conrelid) as expr,
        k.confdeltype as del,k.confupdtype as upd,foreign_table.relname as target,
        (select string_agg(a.attname,',' order by n) from unnest(k.conkey) with ordinality u(i,n)
          join pg_attribute a on a.attrelid=c.oid and a.attnum=u.i) as cols,
        (select string_agg(a.attname,',' order by n) from unnest(k.confkey) with ordinality u(i,n)
          join pg_attribute a on a.attrelid=k.confrelid and a.attnum=u.i) as other
      from pg_constraint k join pg_class c on c.oid=k.conrelid
      left join pg_class foreign_table on foreign_table.oid=k.confrelid and foreign_table.relnamespace='public'::regnamespace
      where c.relnamespace='public'::regnamespace and k.contype in ('p','u','f','c','x')`,
    sql`select c.relname as tbl,idx.relname as name,i.indisunique as uniq,
        i.indisvalid and i.indisready and i.indislive and (not i.indisunique or i.indimmediate) and i.indpred is null
        and i.indexprs is null and i.indnkeyatts=i.indnatts and am.amname='btree' as valid,
        (select string_agg(a.attname,',' order by n) from unnest(i.indkey) with ordinality u(j,n)
          join pg_attribute a on a.attrelid=c.oid and a.attnum=u.j) as cols
      from pg_index i join pg_class c on c.oid=i.indrelid join pg_class idx on idx.oid=i.indexrelid
      join pg_am am on am.oid=idx.relam
      where c.relnamespace='public'::regnamespace and not exists
        (select 1 from pg_constraint k where k.conindid=i.indexrelid and k.contype in ('p','u','x'))`,
    tracked ? sql`select hash,created_at from drizzle.__drizzle_migrations order by created_at` : sql`select 1 where false`,
    sql`select distinct c.relname as tbl from pg_trigger t join pg_class c on c.oid=t.tgrelid
        where not t.tgisinternal and c.relnamespace='public'::regnamespace`,
  ],options);
  const state=assess(columns,keys,indices,history);
  const unexpectedTriggers=triggers.filter(t=>!state.extraTables.includes(t.tbl)).map(t=>t.tbl);
  if (unexpectedTriggers.length) state.status="REVIEW";
  // 이력이나 키가 달라도 열과 RLS가 일치하면 읽기 전용 집계로 원인을 좁힐 수 있다.
  if (state.columnSchema !== null) {
    try {
      const [[stats]] = await sql.transaction([sql`select
        count(*)::int as approvals,
        count(*) filter (where a.role='admin' and to_jsonb(a)->>'suspended_at' is null)::int as admins,
        count(*) filter (where u.id is null)::int as without_account,
        (select count(*)::int from public."user" x where not exists
          (select 1 from public.member_access m where m.email=x.email)) as accounts_without_approval,
        (select count(*)::int from public."user" x where lower(trim(x.email))<>x.email) as non_normalized_users,
        (select count(*)::int from public."session" s where s.expires_at>now()) as unexpired_sessions,
        count(*) filter (where u.id is not null and p.user_id is null)::int as missing_profile,
        count(*) filter (where p.name <> u.name)::int as name_mismatch,
        count(*) filter (where a.role not in ('admin','member'))::int as bad_roles,
        count(*) filter (where lower(trim(a.email))<>a.email)::int as non_normalized,
        count(*) filter (where u.id is not null and
          (select count(*) from public.account c where c.user_id=u.id and c.provider_id='credential')<>1)::int as credential_mismatch,
        count(*) filter (where p.role<>a.role)::int as stale_profile_role,
        count(*) filter (where p.user_id is not null and (to_jsonb(a)->>'cohort') is not null
          and p.cohort is distinct from (to_jsonb(a)->>'cohort'))::int as cohort_mismatch,
        count(*) filter (where u.email_verified)::int as email_flag_count,
        (select count(*)::int from (select 1 from public.member_post_dislikes
          group by post_id,user_id having count(*)>1) duplicates) as duplicate_dislike_groups,
        (select count(*)::int from public.member_post_dislikes d
          where not exists (select 1 from public.member_posts m where m.id=d.post_id)
          or not exists (select 1 from public."user" v where v.id=d.user_id)) as orphan_dislikes,
        (select count(*)::int from public.member_post_likes l inner join public.member_post_dislikes d using(post_id,user_id)) as double_reactions
        from public.member_access a left join public."user" u on a.email=u.email
        left join public.member_profiles p on p.user_id=u.id`],options);
      state.summary=stats;
      if (stats.bad_roles || stats.non_normalized || stats.non_normalized_users || stats.credential_mismatch ||
          stats.duplicate_dislike_groups || stats.orphan_dislikes || !stats.admins) state.status="REVIEW";
      if(state.columnSchema===9){
        const [[counts]]=await sql.transaction([sql`select
          count(*) filter (where a.suspended_at is not null)::int as suspended,
          count(*) filter (where a.verified_at is null and a.suspended_at is null)::int as pending,
          count(*) filter (where a.invite_status='failed')::int as failed_mail,
          count(*) filter (where a.invite_hash is not null and a.invite_expires_at<=now())::int as expired,
          count(*) filter (where (a.invite_status not in ('sending','sent','failed','active','suspended','unsent'))
            or (a.invite_hash is null)<>(a.invite_expires_at is null)
            or (a.invite_hash is not null and (a.suspended_at is not null or a.verified_at is not null))
            or (a.verified_at is null)<>(a.verified_user_id is null))::int as inconsistent_invites,
          count(*) filter (where a.verified_at is not null and
            (a.suspended_at is not null or u.id is null or u.email<>a.email or not u.email_verified or p.user_id is null))::int as inconsistent_access
          from public.member_access a left join public."user" u on u.id=a.verified_user_id
          left join public.member_profiles p on p.user_id=a.verified_user_id`],options);
        Object.assign(state.summary,counts);
        if(counts.inconsistent_access || counts.inconsistent_invites)state.status="REVIEW";
      }
    } catch {
      // 집계 실패가 먼저 확인한 구조와 이력 차이를 가리지 않도록 한다.
      state.summaryError = "READ_CHECK_FAILED";
      state.status = "REVIEW";
    }
  }
  return {target,...state,unexpectedTriggers};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const report=await checkDB();
    if (process.argv.includes("--build")) {
      console.log("Member schema:", report.status);
      if (report.status !== "READY" && report.issues) {
        // 배포 로그에는 연결 정보, 개인 정보 및 실제 테이블·제약 이름을 남기지 않는다.
        console.log(JSON.stringify({
          columnSchema: report.columnSchema, proofColumns: report.proofColumns,
          schemaIssues: report.issues.length, historyIssues: report.differences.length,
          pending: report.pending, triggerIssues: report.unexpectedTriggers.length,
          summaryError: report.summaryError,
        }));
      }
    } else console.log(JSON.stringify(report,null,2));
    if(report.status!=="READY" && (process.argv.includes("--build") || !report.status.startsWith("PENDING_"))) process.exitCode=1;
  } catch {
    console.error("READ_CHECK_FAILED — DB 연결·조회 권한·마이그레이션 이력을 확인하세요. 접속 정보는 공유하지 마세요.");
    process.exitCode=1;
  }
}
