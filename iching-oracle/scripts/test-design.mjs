// Compare both production builds to the archived 2026-09-20 client stylesheet.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const baseline = "907aec339a8baed8dbc61be5cf012958212dd88466e12917f9f422ce432a0e38";
const assets = new URL("../dist/client/assets/", import.meta.url);
const web = readdirSync(assets).filter((path) => /^styles-.*\.css$/.test(path));
assert.equal(web.length, 1, "Build the web client before comparing the styles.");
const portable = readFileSync(
  new URL("../dist-standalone/易测_原版交互.html", import.meta.url),
  "utf8",
);
const sheets = {
  web: readFileSync(new URL(web[0], assets), "utf8"),
  portable: portable.match(/<style>([\s\S]+?)<\/style>/)?.[1],
};
for (const [name, css] of Object.entries(sheets)) {
  assert(css, name + " stylesheet is missing");
  assert.equal(
    createHash("sha256").update(css).digest("hex"),
    baseline,
    name + " differs from archived CSS",
  );
  console.log(name, Buffer.byteLength(css), "bytes match the archived stylesheet");
}
