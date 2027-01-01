import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
const read = file => readFileSync(new URL("../drizzle/" + file, import.meta.url), "utf8");
const digest = sql => createHash("sha256").update(sql).digest("hex");
export const migrations = JSON.parse(read("meta/_journal.json")).entries.map(({idx, tag, when}) => ({
  idx, tag, when, hash: digest(read(tag + ".sql")),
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
  let columnsMatch = true;
  const equivalentConstraints = [];
  const expectedNames = new Set(expected.map(t=>t.name));
  for (const t of expected) {
    const actual = columns.filter(c => c.tbl === t.name);
    if (!actual.length) { columnsMatch = false; issues.push("missing table " + t.name); continue; }
    const beforeColumns = issues.length;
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
    if (issues.length !== beforeColumns) columnsMatch = false;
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
    let usedConstraints = 0;
    for(const [name,ix] of Object.entries(t.indexes)){
      const cols = ix.columns.map(c => c.expression).join(",");
      const index = indices.find(i => i.tbl === t.name && i.name === name);
      if (index?.valid && index.cols === cols && index.uniq === ix.isUnique) continue;
      // PostgreSQL omits constraint-owned indexes from our standalone index query.
      // Only allow the known ordered pair, with a working, immediate unique constraint.
      const alternative = !index && t.name === "member_post_dislikes" &&
        name === "member_post_dislikes_post_user_unique" && ix.isUnique && cols === "post_id,user_id" &&
        tableKeys.find(k => k.kind === "u" && k.valid && k.cols === cols);
      if (alternative) {
        equivalentConstraints.push({ index: name, constraint: alternative.name });
        usedConstraints++;
      } else {
        issues.push("index " + name);
      }
    }
    if(tableKeys.length!==keyCount + usedConstraints)issues.push("constraint count "+t.name);
    for (const i of indices.filter(i=>i.tbl===t.name)) if (!Object.hasOwn(t.indexes,i.name)) issues.push("extra index "+i.name);
  }
  const extraTables = [...new Set(columns.map(c=>c.tbl).filter(n=>!expectedNames.has(n)))];
  return {issues,extraTables,columnsMatch,equivalentConstraints};
}

// SHA-256 of the exact SQL in the indicated repository revisions.
// Recognition alone never grants compatibility. Keep the original journal intact.
const historicalSQL = [
  [1787113379419, "0000_natural_blizzard", "dc5332a15649947763ada92053908eada03c49866710016094c0f06dcdf7b2ed", "11b356ab"],
  [1787118010740, "0001_complete_the_fury", "69020704959fb8bfed7c17f79e18fe86a749bed6b84d0bb45adaec16b36c1339", "11b356ab"],
  [1787121256172, "0002_harsh_vulcan", "fc1cc0ebde1c0f1001638beaac1ed68728796b12aa2777190dbe06faa7187465", "11b356ab"],
  [1787122003372, "0003_sweet_micromax", "9ece4399146a4d5230c25093204953060feb8c1943850a1608f9c81a553412ca", "11b356ab"],
  [1787131926109, "0004_tough_sage", "59f6799b1931d382baada3ea29c99f91bfbc9b98cd8d7434da0afb1323f1f5e7", "11b356ab"],
  [1787119765250, "0002_illegal_sheva_callister", "f25f713ecb080db1df6f9e0160a779548e2f3226e39dba26908d589e570d1c56", "c5dc1a1f"],
];

// Only these reviewed files may differ from the current journal. Pin the
// timestamp and the current SQL as well, so later edits cannot inherit a rule.
const reviewed = new Map([
  ["0000_natural_blizzard", [1787113379419, "485f28747ffda987b7c579b8ad6b6ffcd79f6785d7c44b34ae1857c9914b2ba1"]],
  ["0001_complete_the_fury", [1787118010740, "a5fadb70520b660620ceb27fc5bcacd2e1565a521ee521de6435ea0a6beabe1e"]],
  ["0005_merge_main_posts_published_at", [1787143200000, "1d6b93718618bda74551341ca28c07586debf01c9a091c2b30c8456ab16fe1cf"]],
  ["0007_add_member_post_dislikes", [1787844259414, "274792e69755e114230536f0e8df0956787713828a22540307389767a94e89b4"]],
]);
const compatibleSQL = new Map();
for (const m of migrations) {
  const rule = reviewed.get(m.tag);
  if (!rule || rule[0] !== m.when) continue;
  const text = read(m.tag + ".sql");
  const lf = text.replaceAll("\r\n", "\n");
  const crlf = lf.replaceAll("\n", "\r\n");
  if (digest(lf) !== rule[1] || (text !== lf && text !== crlf)) continue;
  if (m.idx === 0 || m.idx === 1) {
    // The original posts table/photo definitions predate IF NOT EXISTS.
    const old = historicalSQL.find(([time, tag]) => time === m.when && tag === m.tag);
    if (old) compatibleSQL.set(m.tag, { hash: old[2], reason: "historical_sql", revision: old[3] });
  } else if (m.idx === 5 || m.idx === 7) {
    compatibleSQL.set(m.tag, { hash: digest(text === lf ? crlf : lf), reason: "line_endings" });
  }
}

function timestampOf(row) {
  const n = Number(row.created_at);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function identifyRow(row, expected) {
  const when = timestampOf(row);
  const hash = row.hash;
  const prior = historicalSQL.find(([time,,digest]) => time === when && digest === hash);
  if (prior) return { when, reason: "historical_sql", tag: prior[1], revision: prior[3] };
  const local = migrations.find(m => m.hash === hash);
  if (local) return {
    when, reason: local.when === when ? "recorded_ahead_of_schema" : "different_timestamp",
    tag: local.tag,
  };
  return {
    when, reason: expected ? "different_sql" : "unknown_timestamp",
    hashPrefix: typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash) ? hash.slice(0, 12) : null,
  };
}

function historyReport(rows, columnSchema, schema) {
  const differences = [];
  const discrepancies = [];
  const compatibleHistory = [];
  const pending = [];
  const allowReviewed = schema >= 8;
  let unknownHistory = 0;
  for (const m of migrations) {
    const sameTime = rows.filter(h => timestampOf(h) === m.when);
    const ahead = columnSchema !== null && m.idx > columnSchema;
    if (!sameTime.length) {
      if (ahead) {
        // A known migration at the wrong time is already reported elsewhere.
        if (!rows.some(row => row.hash === m.hash)) pending.push(m.tag);
      }
      else if (columnSchema === null && m.idx >= 8) {
        differences.push({ tag: m.tag, reason: "unrecorded_schema_uncertain" });
      } else {
        discrepancies.push(m.tag);
        differences.push({ tag: m.tag, reason: "missing_record" });
      }
      continue;
    }
    if (sameTime.length > 1) {
      differences.push({ tag: m.tag, reason: "duplicate_timestamp", count: sameTime.length });
    }
    const alternative = compatibleSQL.get(m.tag);
    if (allowReviewed && !ahead && sameTime.length === 1 && alternative && sameTime[0].hash === alternative.hash) {
      compatibleHistory.push({ tag: m.tag, when: m.when, reason: alternative.reason, revision: alternative.revision });
      continue;
    }
    if (ahead || sameTime.length !== 1 || sameTime[0].hash !== m.hash) discrepancies.push(m.tag);
    for (const row of sameTime) {
      if (ahead || row.hash !== m.hash) differences.push({ expected: m.tag, ...identifyRow(row, m) });
    }
  }
  const extra = rows.filter(row => !migrations.some(m => m.when === timestampOf(row)));
  for (const row of extra) {
    const info = identifyRow(row);
    // The pre-merge published_at operation also has a canonical 0005 record.
    // Its one extra row must never substitute for a missing 0005.
    const published = "0005_merge_main_posts_published_at";
    if (allowReviewed && extra.length === 1 && info.reason === "historical_sql" &&
        info.tag === "0002_illegal_sheva_callister" && compatibleSQL.has(published) &&
        !discrepancies.includes(published)) {
      compatibleHistory.push({ ...info, coveredBy: published });
      continue;
    }
    differences.push(info);
    if (info.reason === "unknown_timestamp") unknownHistory++;
  }
  return { historyRows: rows.length, discrepancies, unknownHistory, differences, compatibleHistory, pending };
}

function describeDislikes(keys, indices) {
  const table = "member_post_dislikes";
  return {
    constraints: keys.filter(k => k.tbl === table).map(({name,kind,cols,valid}) => ({name,kind,cols,valid})),
    indexes: indices.filter(i => i.tbl === table).map(({name,cols,uniq,valid}) => ({name,cols,uniq,valid})),
  };
}

export function assess(columns, keys, indices, history) {
  // 새 마이그레이션이 생겨도 이 파일을 고칠 필요가 없도록 최신 번호는 journal에서 읽는다.
  const latest = migrations.at(-1).idx;
  const versions = Array.from({ length: latest - 6 }, (_, i) => latest - i).map(level => ({
    level, ...diffSchema(snapshot(level), columns, keys, indices),
  }));
  const columnSchema = versions.find(v => v.columnsMatch)?.level ?? null;
  const closest = versions.find(v => v.columnsMatch) ??
    [...versions].sort((a, b) => a.issues.length - b.issues.length)[0];
  const schema = closest.issues.length === 0 ? closest.level : null;
  const journal = historyReport(history, columnSchema, schema);
  const extraRows = journal.compatibleHistory.filter(record => record.coveredBy).length;
  const matches = schema !== null && journal.differences.length === 0 &&
    journal.discrepancies.length === 0 && history.length === schema + 1 + extraRows &&
    journal.pending.length === migrations.length - schema - 1;
  const status = !matches ? "REVIEW" : schema === latest ? "READY"
    : "PENDING_" + migrations.slice(schema + 1).map(m => m.tag.slice(0, 4)).join("_");
  const actual = new Set(columns.map(c => c.tbl + "." + c.col));
  const previous = new Set(snapshot(8).flatMap(t => Object.keys(t.columns).map(col => t.name + "." + col)));
  const additions = snapshot(9).flatMap(t => Object.keys(t.columns).map(col => t.name + "." + col))
    .filter(key => !previous.has(key));
  const proofFields = additions.filter(key => actual.has(key)).length;
  const showKeys = closest.issues.some(issue => issue.includes("member_post_dislikes")) ||
    closest.equivalentConstraints.length > 0;
  return {
    schema, columnSchema, status,
    proofColumns: { present: proofFields, expected: additions.length },
    ...journal, issues: closest.issues, equivalentConstraints: closest.equivalentConstraints,
    ...(showKeys ? { dislikes: describeDislikes(keys, indices) } : {}),
    extraTables: closest.extraTables,
  };
}
