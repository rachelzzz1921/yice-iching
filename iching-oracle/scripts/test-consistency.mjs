import { build } from "esbuild";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { meihuaCalculate } = require("../../backend/src/engine/calculator.js");
const { hexFromYaoLines } = require("../../backend/src/lib/hexFromYao.js");
const {
  saveRecord,
  importLocalRecords,
} = require("../../backend/src/services/divinationService.js");
const { getGuaciByName: serverGua } = require("../../backend/src/data/guaci.js");
const bundle = await build({
  stdin: {
    contents: ["iching", "guaci", "navigation", "history-display", "auth-entry", "divine-draft"]
      .map((name) => 'export * from "./src/lib/' + name + '";')
      .join("\n"),
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const lib = await import(
  "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const failures = new Set();
for (const n of [6, 7, 8, 9]) {
  const y = lib.yaoFromSum(n);
  assert.equal(
    y.coins.reduce((s, c) => s + (c === "正" ? 3 : 2), 0),
    n,
  );
  assert.equal(y.changing, n === 6 || n === 9);
}
for (let mask = 0; mask < 4096; mask++) {
  const lines = Array.from({ length: 6 }, (_, i) => lib.yaoFromSum(6 + ((mask >> (2 * i)) & 3)));
  const front = lib.hexFromYaoPayload(lines),
    back = hexFromYaoLines(lines);
  for (const key of ["benName", "bianName", "benChar", "bianChar"]) {
    if (front[key] !== back[key]) failures.add([key, front[key], back[key]].join(" "));
  }
  for (const kind of ["ben", "bian"]) {
    const name = front[kind + "Name"];
    if (!name) continue;
    const row = lib.getGuaciByName(name);
    if (!row || row.char !== front[kind + "Char"])
      failures.add(name + " character " + front[kind + "Char"] + " expected " + row?.char);
    if (!serverGua(name)) failures.add(name + " missing backend");
  }
}
console.log("4096 six-line combinations. Mismatches:", Array.from(failures).slice(0, 26));
assert.equal(failures.size, 0);
for (let lower = 1; lower <= 8; lower++)
  for (let upper = 1; upper <= 8; upper++)
    for (let line = 1; line <= 6; line++) {
      const result = lib.meihuaToYao(lower, upper, line);
      const front = lib.hexFromYaoPayload(result),
        server = meihuaCalculate(lower, upper, line);
      assert.equal(front.benName, server.benGua.name);
      assert.equal(front.bianName, server.bianGua.name);
      assert.deepEqual(
        result.map((y) => y.yang),
        [...lib.TRIGRAMS[lower - 1].bits, ...lib.TRIGRAMS[upper - 1].bits],
      );
      assert.deepEqual(
        result.flatMap((y, i) => (y.changing ? [i + 1] : [])),
        [line],
      );
    }
console.log("384 plum combinations");
for (let page = 0; page < 8; page++) {
  const ret = lib.exploreLocationPath(page, "relationship");
  const href = lib.buildDivineHref({
    category: "relationship",
    q: "能否保留 A & B、10%？",
    return: ret,
  });
  const login = lib.buildLoginChooseHref(href);
  assert.equal(lib.parseReturnPath(login.search.return), href);
  const next = new URL(href, "https://test.invalid");
  assert.equal(next.searchParams.get("q"), "能否保留 A & B、10%？");
  assert.equal(lib.parseReturnPath(next.searchParams.get("return")), ret);
}
for (const bad of [
  "//example.invalid",
  "%2F%2Fexample.invalid",
  "/%5Cexample.invalid",
  "bad%",
  "/\\example.invalid",
])
  assert.equal(lib.parseReturnPath(bad), undefined);
console.log("Pitch return paths and nested guest sign-in");
const rows = [];
const db = {
  async query(query, args) {
    if (query.startsWith("SELECT id FROM divinations")) {
      const found = rows.find((row) => row.user === args[0] && row.idempotency === args[1]);
      return { rows: found ? [found] : [] };
    }
    assert(query.startsWith("INSERT INTO divinations"), "no writes over existing readings");
    const row = {
      id: rows.length + 1,
      user: args[0],
      idempotency: JSON.parse(args[8]).meta.castId,
    };
    rows.push(row);
    return { rows: [row] };
  },
};
const a = {
  castId: randomUUID(),
  question: "这份工作该不该辞",
  category: "career",
  benName: "乾",
  benChar: "䷀",
  result: { text: "A", sections: [] },
  createdAt: Date.now(),
};
const b = { ...a, castId: randomUUID() };
assert.equal(await saveRecord(db, 1, a), 1);
assert.equal(await saveRecord(db, 1, b), 2);
assert.equal(await saveRecord(db, 1, a), 1);
assert.equal(await saveRecord(db, 2, a), 3);
const c = { ...a, id: randomUUID(), castId: undefined };
assert.equal((await importLocalRecords(db, 1, [c, c])).imported, 1);
const same = lib.mergeHistoryRecords(
  [{ ...a, id: "1" }],
  [
    { ...a, id: a.castId },
    { ...b, id: b.castId },
  ],
);
assert.equal(same.length, 2);
assert.deepEqual(same.map((s) => s.id).sort(), ["1", b.castId].sort());
console.log("Local and simulated server history: repeat cast, same cast retry and sync");
