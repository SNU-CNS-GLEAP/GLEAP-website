import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
const read = file => readFileSync(new URL("../drizzle/" + file, import.meta.url), "utf8");
export const migrations = JSON.parse(read("meta/_journal.json")).entries.map(({idx, tag, when}) => ({
  idx, tag, when, hash: createHash("sha256").update(read(tag + ".sql")).digest("hex"),
}));
// 0007에는 별도 snapshot이 없다. 0008에서 유일한 추가 열을 뺀 상태를 비교한다.
export function snapshot(i) {
  const {tables}=JSON.parse(read(`meta/${String(i===7?8:i).padStart(4,"0")}_snapshot.json`));
  if(i===7) delete tables["public.member_access"].columns.cohort;
  return Object.values(tables);
}

export function verifyHistory() {
  const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter(f => f.endsWith(".sql")).sort();
  if (files.length !== migrations.length || migrations.some((m, i) =>
    m.idx !== i || m.tag + ".sql" !== files[i] || (i && m.when <= migrations[i-1].when))) {
    throw Error("Unexpected migration files or order");
  }
}
const def = x => String(x ?? "").replace(/::(text|character varying)(\[\])?/g, "").replaceAll(" ", "").toLowerCase();
// PostgreSQL은 IN을 ANY(ARRAY), BETWEEN을 두 비교식으로 저장한다.
// 현재 프로젝트의 검사식만 비교하고 낯선 표현식이면 검토를 요청한다.
function checkMatches(actual, expected) {
  if (!actual) return false;
  const normal = s => s.replace(/::text\b/g,"").replace(/"posts"\./g,"").replaceAll('"',"")
    .replace(/TRIM\(BOTH FROM /gi,"trim(").replace(/btrim\(/gi,"trim(")
    .replace(/\b(AND|ANY|ARRAY|TRIM)\b/g,m=>m.toLowerCase()).replace(/[\s()[\]]/g,"");
  if (normal(actual) === normal(expected)) return true;
  const range = expected.match(/^(.*) between (\d+) and (\d+)$/);
  const equivalent = range ? `${range[1]} >= ${range[2]} AND ${range[1]} <= ${range[3]}`
    : expected.replace(" in ("," = ANY (ARRAY[") + "]";
  return normal(actual) === normal(equivalent);
}
export function diffSchema(expected, columns, keys, indices) {
  const issues = [];
  const expectedNames = new Set(expected.map(t=>t.name));
  for (const t of expected) {
    const actual = columns.filter(c => c.tbl === t.name);
    if (!actual.length) { issues.push("missing table " + t.name); continue; }
    if (actual.some(c=>c.rls !== t.isRLSEnabled)) issues.push("RLS change " + t.name);
    for (const c of Object.values(t.columns)) {
      const a = actual.find(a=>a.col===c.name);
      const serial = c.type === "serial";
      if (!a || a.typ !== (serial ? "integer" : c.type) || a.required !== c.notNull ||
          (serial ? !String(a.dflt).startsWith("nextval(") : def(a.dflt) !== def(c.default))) {
        issues.push(`column ${t.name}.${c.name}`);
      }
    }
    for(const c of actual) if (!Object.hasOwn(t.columns,c.col)) issues.push("extra column "+t.name+"."+c.col);
    const tableKeys = keys.filter(k=>k.tbl===t.name);
    const matches = (kind,cols,target,other,del) => tableKeys.some(k=>k.kind===kind && k.valid &&
      k.cols===cols.join(",") && (!target || (k.target===target && k.other===other.join(",") && k.del===del && k.upd==="a")));
    const pk = Object.values(t.columns).filter(c=>c.primaryKey).map(c=>c.name);
    if(pk.length && !matches("p",pk)) issues.push("primary key "+t.name);
    for(const u of Object.values(t.uniqueConstraints)) if(!matches("u",u.columns)) issues.push("unique "+u.name);
    for(const f of Object.values(t.foreignKeys)) {
      if(!matches("f",f.columnsFrom,f.tableTo,f.columnsTo,({"cascade":"c","set null":"n"})[f.onDelete])) issues.push("foreign key "+f.name);
    }
    for(const key of Object.keys(t.checkConstraints)) {
      if(!tableKeys.some(k=>k.kind==="c" && k.name===key && k.valid && checkMatches(k.expr,t.checkConstraints[key].value))) issues.push("check "+key);
    }
    const keyCount=(pk.length?1:0)+Object.keys(t.uniqueConstraints).length+Object.keys(t.foreignKeys).length+Object.keys(t.checkConstraints).length;
    if(tableKeys.length!==keyCount)issues.push("constraint count "+t.name);
    for(const [name,ix] of Object.entries(t.indexes)){
      if(!indices.some(i=>i.tbl===t.name && i.name===name && i.cols===ix.columns.map(c=>c.expression).join(",") &&
        i.uniq===ix.isUnique && i.valid))issues.push("index "+name);
    }
    for (const i of indices.filter(i=>i.tbl===t.name)) if (!Object.hasOwn(t.indexes,i.name)) issues.push("extra index "+i.name);
  }
  const extraTables = [...new Set(columns.map(c=>c.tbl).filter(n=>!expectedNames.has(n)))];
  return {issues,extraTables};
}
export function assess(columns,keys,indices,history) {
  const earlier=diffSchema(snapshot(7),columns,keys,indices);
  const old=diffSchema(snapshot(8),columns,keys,indices);
  const current=diffSchema(snapshot(9),columns,keys,indices);
  const level=current.issues.length===0 ? 9 : old.issues.length===0 ? 8 : earlier.issues.length===0 ? 7 : null;
  const journal = migrations.filter(m => m.idx <= (level ?? 9));
  const discrepancies = journal.filter(m=>!history.some(h=>Number(h.created_at)===m.when && h.hash===m.hash)).map(m=>m.tag);
  const unknown=history.filter(h=>!journal.some(m=>m.when===Number(h.created_at))).length;
  const matches=!unknown && !discrepancies.length && history.length===journal.length;
  return {
    schema: level, status: level===null || !matches ? "REVIEW" : level===9 ? "READY" : level===8 ? "PENDING_0009" : "PENDING_0008_0009",
    historyRows:history.length, discrepancies, unknownHistory:unknown,
    issues: level===null ? [earlier.issues,old.issues,current.issues].sort((a,b)=>a.length-b.length)[0] : [],
    extraTables:current.extraTables,
  };
}
