import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {memberOrigin, approvedIdentity, cohortNumber, invitationStatus, invitationUrl} from "../src/lib/member-policy.ts";
import {migrations, snapshot, verifyHistory, assess} from "../scripts/member-db-state.mjs";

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
});
test("roster links are stable and unique when provided",()=>{
  const directory=new URL("../src/content/members/cohorts/",import.meta.url);
  const ids=readdirSync(directory).flatMap(file=>[...readFileSync(new URL(file,directory),"utf8").matchAll(/rosterId: "([^"]+)"/g)].map(m=>m[1]));
  assert.ok(ids.length>0);assert.equal(new Set(ids).size,ids.length);
});
test("both message catalogs include all statuses",()=>{
  for(const lang of ["ko","en"]){
    const area=JSON.parse(readFileSync(new URL(`../messages/${lang}.json`,import.meta.url),"utf8")).MemberArea;
    for(const key of ["sending","sent","failed","unsent","expired","unknown","active","unavailable","unconfigured","protected","saved","suspended","duplicate"])assert.ok(area["status_"+key]);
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
test("baseline reports pending without executing DDL",()=>assert.equal(assess(...fixture(8)).status,"PENDING_0009"));
test("migrated snapshot reports ready",()=>assert.equal(assess(...fixture(9)).status,"READY"));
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
]) test(name+" requires review",()=>{const input=fixture(9);modify(input);assert.equal(assess(...input).status,"REVIEW")});
test("0007 requires both migration steps",()=>assert.equal(assess(...fixture(7)).status,"PENDING_0008_0009"));
test("PostgreSQL rendered checks and defaults match",()=>{
  const input=fixture(9);
  const [cols,keys]=input;
  keys.find(k=>k.name==="posts_section_check").expr="(section = ANY (ARRAY['notice'::text, 'academic'::text, 'activity'::text]))";
  keys.find(k=>k.name==="member_comments_content_length").expr="((char_length(TRIM(BOTH FROM content)) >= 1) AND (char_length(TRIM(BOTH FROM content)) <= 2000))";
  cols.find(c=>c.col==="interests").dflt="'{}'::text[]";
  assert.equal(assess(...input).status,"READY");
});
