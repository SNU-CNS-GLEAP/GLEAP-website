import {registerHooks} from "node:module";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {COHORT_PATTERN, memberOrigin, approvedIdentity, cohortNumber, invitationStatus, invitationUrl} from "../src/lib/member-policy.ts";
import {migrations, snapshot, verifyHistory, assess} from "../scripts/member-db-state.mjs";

// Next.js의 "@/" 경로를 Node가 읽을 수 있게 바꾼다.
registerHooks({resolve:(name,context,next)=>next(name.startsWith("@/")?new URL(`../src/${name.slice(2)}.ts`,import.meta.url).href:name,context)});
const {normalizeLink, linkChanges, effectiveLinks, linksSnippet} = await import("../src/lib/member-links.ts");

// 테스트가 새 마이그레이션마다 깨지지 않도록 최신 번호와 대기 목록은 journal에서 계산한다.
const LATEST = migrations.at(-1).idx;
const after = level => migrations.slice(level + 1).map(m => m.tag);
const pendingStatus = level => "PENDING_" + after(level).map(tag => tag.slice(0, 4)).join("_");

const user = {id:"local-test",emailVerified:true};
const active = {role:"member",verifiedUserId:user.id,verifiedAt:new Date(),suspendedAt:null};
for(const [name,record,who,expected] of [
  ["approved member",active,user,true],
  ["approved administrator",{...active,role:"admin"},user,true],
  ["legacy email flag alone",{...active,verifiedAt:null},user,false],
  ["unknown account",undefined,user,false],
  ["pending confirmation",active,{...user,emailVerified:false},false],
  ["suspended",{...active,suspendedAt:new Date()},user,false],
  ["different account",{...active,verifiedUserId:"another"},user,false],
  ["invalid role",{...active,role:"other"},user,false],
]) test(name,()=>assert.equal(approvedIdentity(who,record),expected));

test("only a canonical origin is accepted",()=>{
  assert.equal(memberOrigin("https://club.example.org/",false),"https://club.example.org");
  assert.equal(memberOrigin("http://localhost:3000",true),"http://localhost:3000");
  for (const s of ["not a URL","https://*.example.org","http://club.example.org","https://localhost","https://club.example.org/foo","https://club.example.org/?q=test"])
    assert.throws(()=>memberOrigin(s,false));
});
test("invitation uses a fragment, no personal fields or query",()=>{
  for(const locale of ["ko","en"]){
    const url=new URL(invitationUrl("https://club.example.org",locale,"fixture"));
    assert.equal(url.pathname,`/${locale}/member/signup`);
    assert.equal(url.search,"");assert.equal(url.hash,"#invite=fixture");
  }
});
test("pending, failed, expired, active, and suspended are distinct",()=>{
  const t=Date.now();
  const base={inviteStatus:null,inviteExpiresAt:null,inviteRequestedAt:null,verifiedAt:null,suspendedAt:null};
  assert.equal(invitationStatus(base),"unsent");
  assert.equal(invitationStatus({...base,inviteStatus:"failed"}),"failed");
  assert.equal(invitationStatus({...base,inviteStatus:"sent",inviteExpiresAt:new Date(t)},t),"expired");
  assert.equal(invitationStatus({...base,inviteStatus:"sent",inviteExpiresAt:new Date(t+50)},t),"sent");
  assert.equal(invitationStatus({...base,...active}),"active");
  assert.equal(invitationStatus({...base,...active,suspendedAt:new Date()}),"suspended");
});
test("Korean and English cohorts normalize without a hardcoded year",()=>{
  for(const s of ["17기","17 기","17","17th cohort"])assert.equal(cohortNumber(s),17);
  assert.equal(cohortNumber("2026 봄"),null);
  // 브라우저는 pattern을 v 플래그로 해석한다. 통과한 값은 서버도 읽을 수 있어야 한다.
  const pattern=new RegExp(`^(?:${COHORT_PATTERN})$`,"v");
  for(const s of ["15","15기","15 기"," 7 ","1st","17th cohort","17 Cohort"]){assert.match(s,pattern);assert.ok(cohortNumber(s),s);}
  for(const s of ["2026 봄","2026","봄","15-1","17 th"])assert.doesNotMatch(s,pattern);
});
test("roster links (cohort + name) are unique and not written by hand",async()=>{
  const directory=new URL("../src/content/members/cohorts/",import.meta.url);
  const keys=[];
  for(const file of readdirSync(directory)){
    assert.doesNotMatch(readFileSync(new URL(file,directory),"utf8"),/rosterId/);
    const {cohort}=await import(new URL(file,directory));
    for(const m of cohort.members)keys.push(`${cohort.id}-${m.surname.ko}${m.givenName.ko}`);
  }
  assert.ok(keys.length>0);assert.equal(new Set(keys).size,keys.length);
});
test("profile links are normalized, restricted to web addresses and compared loosely",()=>{
  assert.equal(normalizeLink("instagram","@gleap_snu"),"https://instagram.com/gleap_snu");
  assert.equal(normalizeLink("instagram","instagram.com/gleap_snu"),"https://instagram.com/gleap_snu");
  assert.equal(normalizeLink("github","github.com/gleap"),"https://github.com/gleap");
  assert.equal(normalizeLink("homepage","  "),null);
  for(const [type,value] of [["homepage","javascript:alert(1)"],["homepage","data:text/html,x"],["homepage","hello"],["github","https://github.com.evil.example/a"],
    ["github","https://github.com/"],["linkedin","https://example.com/in/a"],["naverblog","https://naver.com/a"],["homepage","https://a:b@example.com"]])assert.equal(normalizeLink(type,value),undefined,value);
  assert.deepEqual(linkChanges({github:"https://github.com/a/"},{github:"http://www.github.com/a"}),[]);
  assert.deepEqual(linkChanges({github:"https://github.com/a"},{homepage:"https://b.example"}).map(c=>[c.type,c.from,c.to]),
    [["github","https://github.com/a",null],["homepage",null,"https://b.example"]]);
});
test("saved links win over the roster, which only fills in first-time defaults",()=>{
  const roster={linkedin:"https://www.linkedin.com/in/a"};
  assert.deepEqual(effectiveLinks(null,roster,{instagram:"abc",github:null}),{...roster,instagram:"https://instagram.com/abc"});
  assert.deepEqual(effectiveLinks({},roster,{instagram:"abc"}),{});
  assert.equal(linksSnippet({github:"https://github.com/a",linkedin:"https://www.linkedin.com/in/b"}),'links: { linkedin: "https://www.linkedin.com/in/b", github: "https://github.com/a" },');
});
test("both message catalogs include all statuses",()=>{
  for(const lang of ["ko","en"]){
    const area=JSON.parse(readFileSync(new URL(`../messages/${lang}.json`,import.meta.url),"utf8")).MemberArea;
    for(const key of ["sending","sent","failed","unsent","expired","unknown","active","unavailable","unconfigured","protected","saved","suspended","duplicate","dismissed","cohort"])assert.ok(area["status_"+key]);
    for(const key of ["requestProof","activated","invalid","challenge","requested"])assert.ok(area[key]);
  }
});

function fixture(level) {
  const columns=[],keys=[],indices=[];
  for(const t of snapshot(level)){
    const key=(kind,cols,extra={})=>keys.push({tbl:t.name,valid:true,kind,cols:cols.join(","),...extra});
    for(const c of Object.values(t.columns)){
      const serial=c.type==="serial";
      columns.push({tbl:t.name,col:c.name,typ:serial?"integer":c.type,required:c.notNull,rls:t.isRLSEnabled,dflt:serial?"nextval('fixture')":c.default});
      if(c.primaryKey)key("p",[c.name]);
    }
    for(const v of Object.values(t.uniqueConstraints))key("u",v.columns);
    for(const v of Object.values(t.foreignKeys))key("f",v.columnsFrom,{target:v.tableTo,other:v.columnsTo.join(","),del:v.onDelete==="cascade"?"c":"n",upd:"a"});
    for(const v of Object.keys(t.checkConstraints))key("c",[],{name:v,expr:t.checkConstraints[v].value});
    for(const [name,v] of Object.entries(t.indexes))indices.push({tbl:t.name,name,valid:true,cols:v.columns.map(c=>c.expression).join(","),uniq:v.isUnique});
  }
  return [columns,keys,indices,migrations.slice(0,level+1).map(m=>({hash:m.hash,created_at:m.when}))];
}
test("complete ordered migration journal",()=>verifyHistory());
test("baseline reports pending without executing DDL",()=>assert.equal(assess(...fixture(8)).status,pendingStatus(8)));
test("migrated snapshot reports ready",()=>assert.equal(assess(...fixture(LATEST)).status,"READY"));
for(const [name,modify] of [
  ["altered check using the original name",([,keys])=>{keys.find(k=>k.kind==="c").expr="true"}],
  ["additional uniqueness constraint",([,keys])=>keys.push({...keys[0]})],
  ["row security enabled",([cols])=>{cols[0].rls=true}],
  ["changed column",([cols])=>{cols[0].typ="uuid"}],
  ["changed constraint",([,keys])=>{keys.find(k=>k.kind==="f").del="n"}],
  ["missing index",([,,ix])=>ix.pop()],
  ["changed migration",([,,,log])=>{log[0].hash="different"}],
  ["missing migration",([,,,log])=>log.shift()],
  ["colleague added migration",([,,,log])=>log.push({hash:"new",created_at:Date.now()+5000})],
  ["partially applied migration",([cols])=>{cols.splice(cols.findIndex(c=>c.col==="invite_hash"),1)}],
]) test(name+" requires review",()=>{const input=fixture(LATEST);modify(input);assert.equal(assess(...input).status,"REVIEW")});
test("0007 requires both migration steps",()=>assert.equal(assess(...fixture(7)).status,pendingStatus(7)));
test("PostgreSQL rendered checks and defaults match",()=>{
  const input=fixture(LATEST);
  const [cols,keys]=input;
  keys.find(k=>k.name==="posts_section_check").expr="(section = ANY (ARRAY['notice'::text, 'academic'::text, 'activity'::text]))";
  keys.find(k=>k.name==="member_comments_content_length").expr="((char_length(TRIM(BOTH FROM content)) >= 1) AND (char_length(TRIM(BOTH FROM content)) <= 2000))";
  cols.find(c=>c.col==="interests").dflt="'{}'::text[]";
  assert.equal(assess(...input).status,"READY");
});

function withDislikeConstraint(level, overrides = {}) {
  const input = fixture(level);
  const [, keys, indices] = input;
  const index = indices.findIndex(i => i.name === "member_post_dislikes_post_user_unique");
  assert.notEqual(index, -1);
  const [removed] = indices.splice(index, 1);
  keys.push({
    tbl: removed.tbl, name: "member_post_dislikes_post_id_user_id_key",
    kind: "u", valid: true, cols: "post_id,user_id", ...overrides,
  });
  return input;
}
test("a validated UNIQUE on the expected pair is reported separately", () => {
  const report = assess(...withDislikeConstraint(8));
  assert.equal(report.status, pendingStatus(8));
  assert.equal(report.schema, 8);
  assert.equal(report.equivalentConstraints.length, 1);
  assert.deepEqual(report.issues, []);
  assert.deepEqual(report.proofColumns, {present:0,expected:10});
});
for (const [label, changes] of [
  ["wrong columns", {cols:"post_id"}],
  ["reversed columns", {cols:"user_id,post_id"}],
  ["invalid or deferred", {valid:false}],
  ["unrelated check", {kind:"c"}],
]) test("dislikes constraint with " + label + " stays blocked", () => {
  const report = assess(...withDislikeConstraint(8, changes));
  assert.equal(report.status, "REVIEW");
  assert.equal(report.schema, null);
  assert.equal(report.columnSchema, 8);
  assert.equal(report.equivalentConstraints.length, 0);
  assert.ok(report.issues.includes("index member_post_dislikes_post_user_unique"));
  assert.ok(report.issues.includes("constraint count member_post_dislikes"));
  assert.ok(report.dislikes.constraints.length);
  assert.deepEqual(report.pending, after(8));
  assert.deepEqual(report.discrepancies, []);
});
test("a redundant constraint is still reported even on the correct columns", () => {
  const data = withDislikeConstraint(9);
  data[1].push({...data[1].at(-1), name:"redundant"});
  const report = assess(...data);
  assert.equal(report.status, "REVIEW");
  assert.ok(report.issues.includes("constraint count member_post_dislikes"));
});
test("ten rows on schema 8 distinguish old SQL, unknown edits and pending 0009", () => {
  const data = withDislikeConstraint(8);
  const log = data[3];
  log[0].hash = "dc5332a15649947763ada92053908eada03c49866710016094c0f06dcdf7b2ed";
  log[1].hash = "69020704959fb8bfed7c17f79e18fe86a749bed6b84d0bb45adaec16b36c1339";
  log[5].hash = "unexpected database text";
  log[7].hash = "b".repeat(64);
  log.push({ created_at: "1787119765250", hash: "f25f713ecb080db1df6f9e0160a779548e2f3226e39dba26908d589e570d1c56" });
  const report = assess(...data);
  assert.equal(report.status, "REVIEW");
  assert.equal(report.historyRows, 10);
  assert.equal(report.unknownHistory, 0);
  assert.deepEqual(report.compatibleHistory.map(d => d.tag), [migrations[0].tag, migrations[1].tag]);
  assert.equal(report.differences.filter(d => d.reason === "historical_sql").length, 1);
  assert.equal(report.differences.filter(d => d.reason === "different_sql").length, 2);
  assert.equal(JSON.stringify(report).includes("unexpected database text"), false);
  assert.deepEqual(report.pending, after(8));
  assert.deepEqual(report.discrepancies, [5,7].map(i => migrations[i].tag));
  log.at(-1).hash = "a".repeat(64);
  const unknown = assess(...data);
  assert.equal(unknown.unknownHistory, 1);
  assert.equal(unknown.differences.at(-1).reason, "unknown_timestamp");
  assert.equal(unknown.status, "REVIEW");
});
test("duplicate and misplaced history entries never unlock migration", () => {
  const data = fixture(9);
  data[3][7].created_at = data[3][5].created_at;
  const report = assess(...data);
  assert.equal(report.status, "REVIEW");
  for (const reason of ["duplicate_timestamp", "different_timestamp", "missing_record"]) {
    assert.ok(report.differences.some(d => d.reason === reason));
  }
});
test("a matching hash for 0009 without its columns blocks writes", () => {
  const data = fixture(8);
  data[3].push(fixture(9)[3][9]);
  const report = assess(...data);
  assert.equal(report.status, "REVIEW");
  assert.equal(report.differences[0].reason, "recorded_ahead_of_schema");
  assert.deepEqual(report.pending, after(9));
});
test("a partial deployment is not classified as merely pending", () => {
  const data = fixture(9);
  data[3].pop();
  data[0].splice(data[0].findIndex(c => c.col === "verified_at"), 1);
  const report = assess(...data);
  assert.equal(report.status, "REVIEW");
  assert.equal(report.columnSchema, null);
  assert.deepEqual(report.proofColumns, {present:9,expected:10});
  assert.deepEqual(report.pending, []);
});

// Exact digests of the archived SQL and the CRLF copies of 0005/0007.
function mergedHistory(level = 8) {
  const data = withDislikeConstraint(level);
  const rows = data[3];
  rows[0].hash = "dc5332a15649947763ada92053908eada03c49866710016094c0f06dcdf7b2ed";
  rows[1].hash = "69020704959fb8bfed7c17f79e18fe86a749bed6b84d0bb45adaec16b36c1339";
  rows[5].hash = "c1f50715ed12af06d233cfa76bf31a774da92086dbf1673ff6e0f0e6bcc29c27";
  rows[7].hash = "d90cda4cd77bf7d87d649a7ac7b68b95289ec2fa6de00ded19340b16309759e6";
  rows.push({created_at: "1787119765250", hash: "f25f713ecb080db1df6f9e0160a779548e2f3226e39dba26908d589e570d1c56"});
  return data;
}
for (const level of [8, 9, LATEST]) test("reviewed history is preserved at schema " + level, () => {
  const data = mergedHistory(level);
  const before = structuredClone(data[3]);
  const report = assess(...data);
  assert.deepEqual(data[3], before);
  assert.equal(report.schema, level);
  assert.equal(report.status, level === LATEST ? "READY" : pendingStatus(level));
  assert.equal(report.historyRows, level + 2);
  assert.equal(report.compatibleHistory.filter(d => d.reason === "historical_sql").length, 3);
  assert.equal(report.compatibleHistory.filter(d => d.reason === "line_endings").length, 2);
  assert.deepEqual(report.discrepancies, []);
  assert.deepEqual(report.differences, []);
  assert.deepEqual(report.pending, after(level));
});
for (const [label, change] of [
  ["matching prefix only", r => { r[5].hash = r[5].hash.slice(0, 12) + "0".repeat(52); }],
  ["truncated digest", r => { r[7].hash = r[7].hash.slice(0, 12); }],
  ["different timestamp", r => { r[7].created_at++; }],
  ["wrong operation", r => { r[7].hash = r[5].hash; }],
  ["duplicate historical operation", r => r.push({...r.at(-1)})],
  ["duplicate timestamp with a valid current row", r => r.push({created_at:migrations[0].when,hash:migrations[0].hash})],
  ["missing merged migration", r => r.splice(5,1)],
  ["extra unrelated entry", r => r.push({created_at:1787120000000, hash:"f".repeat(64)})],
  ["known but unreviewed prior migration", r => { r[2].hash = "fc1cc0ebde1c0f1001638beaac1ed68728796b12aa2777190dbe06faa7187465"; }],
]) test("reviewed history stays blocked with " + label, () => {
  const data = mergedHistory();
  change(data[3]);
  assert.equal(assess(...data).status, "REVIEW");
});
test("reviewed records cannot mask a missing FK or partial 0009", () => {
  const data = mergedHistory();
  data[1].splice(data[1].findIndex(k => k.kind === "f"), 1);
  assert.equal(assess(...data).status, "REVIEW");
  const partial = mergedHistory(9);
  partial[0].splice(partial[0].findIndex(c => c.col === "verified_user_id"), 1);
  assert.equal(assess(...partial).status, "REVIEW");
});
