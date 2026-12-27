/**
 * Export only the project's static reference data. No network or running DB.
 * Node 24, with the web client's existing esbuild dependency.
 */
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, rmSync, renameSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = resolve(root, "../database");
const hex = require("../../backend/src/data/guaci-db.json");
const source = require("./source-iching.json");
const xiang = require("./source-xiang.json");
const { BAGUA, GUA64 } = require("../../backend/src/engine/calculator.js");
const { hexFromYaoLines } = require("../../backend/src/lib/hexFromYao.js");
const { HEXAGRAM_ESSENCE } = require("../../backend/src/data/hexagramEssence.js");
const { HEXAGRAM_OPENERS } = require("../../backend/src/data/hexagramOpeners.js");
const { BIANUA_TRANSITIONS_V2 } = require("../../backend/src/data/bianguaTransitions.js");
const { COMMON_QUESTION_PROFILES: legacy } = require("../../backend/src/data/commonQuestions.js");
const { CURATED_READINGS: readings } = require("../../backend/src/data/curatedReadings.js");
const { INTENT_DEFINITIONS: intents } = require("../../backend/src/data/intentLibrary.js");
const weights = require("../../backend/src/data/yaoWeights.js");
const { resolveFollowUpConfig } = require("../../backend/src/data/follow-up-persona.js");

const bundle = await build({
  stdin: {
    contents: [
      'export {TRIGRAMS,CATEGORIES,QUESTIONS,yaoFromSum} from "./src/lib/iching"',
      'export {hexFromYaoPayload} from "./src/lib/history-display"',
      'export {COMMON_QUESTION_PROFILES as local} from "./src/lib/common-questions"',
      'export {COMMON_QUESTION_PROFILES as fullAI} from "./src/lib/full-ai-question-profiles"',
      'export {CURATED_READINGS as localExamples} from "./src/lib/curated-readings"',
      'export {GUACI_DB} from "./src/lib/guaci-db.generated"',
    ].join(";\n"),
    resolveDir: root,
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const web = await import(
  "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
assert.deepEqual(web.GUACI_DB, hex, "Regenerate the guaci data in both clients before export");
assert.equal(source.length, 64);
const ids = Object.fromEntries(Object.values(hex).map((h) => [h.char, h.id]));
const fromName = Object.fromEntries(Object.values(hex).map((h) => [h.name, h.id]));
fromName["坎"] = 29;

mkdirSync(dir, { recursive: true });
const tmp = resolve(dir, "yice." + process.pid + ".sqlite3.tmp");
const db = new DatabaseSync(tmp);
const sql = readFileSync(resolve(dir, "schema.sql"), "utf8");
const writers = new Map();
function insert(table, ...row) {
  if (!writers.has(table))
    writers.set(
      table,
      db.prepare("INSERT INTO " + table + " VALUES (" + row.map(() => "?").join(",") + ")"),
    );
  writers.get(table).run(...row);
}
const json = (v) => JSON.stringify(v);
const scalar = (sql) => Object.values(db.prepare(sql).get())[0];
try {
  db.exec("PRAGMA foreign_keys=ON; BEGIN;");
  db.exec(sql);
  for (const { id, label } of web.CATEGORIES) {
    insert("categories", id, label);
    web.QUESTIONS[id].forEach((question, i) => insert("questions", id, i + 1, question));
  }
  for (const { id, name, bits } of web.TRIGRAMS) {
    const [code, tri] = Object.entries(BAGUA).find(([, b]) => b.name === name);
    assert.deepEqual(bits, tri.yao);
    insert("trigrams", id, name, Number(code), tri.nature, tri.wuxing, bits.join(""));
  }
  for (const src of source) {
    const g = hex[src.id],
      e = HEXAGRAM_ESSENCE[g.id],
      o = HEXAGRAM_OPENERS[g.id];
    const [lo, up] = src.combination.map((name) => web.TRIGRAMS.find((t) => t.name === name));
    assert.deepEqual([...lo.bits, ...up.bits], src.array);
    assert.equal(fromName[e.name], g.id);
    assert.equal(fromName[o.name], g.id);
    assert.equal(g.yaoci.length, 6);
    insert(
      "hexagrams",
      g.id,
      g.name,
      g.char,
      lo.id,
      up.id,
      src.array.join(""),
      g.guaci,
      g.tuanci || null,
      g.xiangci,
      e.essence,
      e.energy,
      e.fortune,
    );
    g.yaoci.forEach((v, i) =>
      insert("lines", g.id, i + 1, src.array[i], v.position, v.text, v.xiang),
    );
    for (const extra of src.lines.filter((l) => l.id > 6))
      insert(
        "special_lines",
        g.id,
        extra.name,
        extra.scripture,
        xiang["iching__" + g.id + "_" + extra.id],
      );
    for (const [key, body] of Object.entries(e.signal)) insert("signals", g.id, key, body);
    o.openers.forEach(({ tone, text }, i) => insert("openers", g.id, i + 1, tone, text));
  }
  for (const v of Object.values(BIANUA_TRANSITIONS_V2)) {
    assert.equal(fromName[v.fromName], v.from);
    assert.equal(fromName[v.toName], v.to);
    insert(
      "transitions",
      v.from,
      v.to,
      v.nature,
      v.transition.A,
      v.transition.B,
      v.verdict,
      v.aiHint,
    );
    for (const [key, body] of Object.entries(v.signal))
      insert("transition_signals", v.from, v.to, key, body);
  }
  for (let mask = 0; mask < 4096; mask++) {
    const lines = Array.from({ length: 6 }, (_, i) => web.yaoFromSum(6 + ((mask >> (2 * i)) & 3)));
    const a = web.hexFromYaoPayload(lines),
      b = hexFromYaoLines(lines);
    for (const key of ["benName", "bianName", "benChar", "bianChar"]) assert.equal(a[key], b[key]);
    const moving = lines.flatMap((y, i) => (y.changing ? [i + 1] : []));
    insert(
      "casts",
      lines.map((y) => y.sum).join(""),
      ids[a.benChar],
      a.bianChar ? ids[a.bianChar] : null,
      json(moving),
      moving.length,
    );
  }
  for (const [source, profiles] of Object.entries({
    local: web.local,
    fullAI: web.fullAI,
    legacy,
  })) {
    for (const [category, items] of Object.entries(profiles)) {
      for (const [key, profile] of Object.entries(items))
        insert("question_profiles", source, category, key, json(profile));
    }
  }
  for (const [key, r] of Object.entries(web.localExamples)) {
    const [ben, bian, category] = key.split("|");
    insert(
      "readings",
      "local",
      key,
      fromName[ben],
      bian ? fromName[bian] : null,
      category,
      json(r),
    );
  }
  readings.forEach((r, i) =>
    insert("readings", "server", String(i + 1), r.guaId, r.bianGuaId || null, r.category, json(r)),
  );
  for (const [key, v] of Object.entries(intents)) insert("reference", "intent", key, json(v));
  for (const section of ["YAO_POSITION_WEIGHTS", "YAO_NATURE_MODIFIER", "SPECIAL_YAO_PATTERNS"]) {
    for (const [key, v] of Object.entries(weights[section]))
      insert("reference", section, key, json(v));
  }
  for (const role of ["analyst", "master"]) {
    const config = resolveFollowUpConfig(role);
    for (const section of [
      "FOLLOWUP_EXAMPLES",
      "FOLLOWUP_SKILLS",
      "FOLLOWUP_INTENTS",
      "MASTER_PHRASES",
    ]) {
      for (const [key, v] of Object.entries(config[section]))
        insert("reference", role + "." + section, key, json(v));
    }
  }
  for (const [table, count] of Object.entries({
    trigrams: 8,
    hexagrams: Object.keys(GUA64).length,
    lines: 384,
    special_lines: 2,
    categories: 5,
    questions: 25,
    casts: 4096,
    signals: 320,
    openers: 320,
    transitions: 148,
    transition_signals: 740,
  })) {
    assert.equal(scalar("SELECT count(*) FROM " + table), count, table);
  }
  assert.equal(scalar("SELECT count(*) FROM casts WHERE changed_id IS NULL"), 64);
  assert.equal(scalar("SELECT count(*) FROM casts WHERE changed_id IS NOT NULL"), 4032);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(scalar("PRAGMA integrity_check"), "ok");
  db.exec("COMMIT");
  console.table(
    db
      .prepare(
        "SELECT name, ncol FROM pragma_table_list WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all()
      .map(({ name, ncol }) => ({ name, ncol, rows: scalar("SELECT count(*) FROM " + name) })),
  );
  console.log(
    "Missing tuanci",
    db.prepare("SELECT id,name FROM hexagrams WHERE tuanci IS NULL").all(),
  );
  db.close();
  renameSync(tmp, resolve(dir, "yice.sqlite3"));
} catch (e) {
  if (db.isOpen) db.close();
  rmSync(tmp, { force: true });
  throw e;
}
