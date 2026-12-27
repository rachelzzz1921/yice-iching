/**
 * 将本地解读引擎打进单文件 HTML（无账号、无后台、无 AI）
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "../src");
const entry = join(src, "lib/html-entry.ts");
const templatePath = join(root, "yice-static.html");
const appPath = join(root, "yice-app.js");
const outProject = join(root, "../../../易测.html");
const outPublic = join(root, "../public/yice.html");

const result = await build({
  entryPoints: [entry],
  bundle: true,
  platform: "browser",
  format: "iife",
  globalName: "Yice",
  write: false,
  minify: true,
  target: ["es2020"],
  logLevel: "info",
  plugins: [
    {
      name: "alias-at",
      setup(build) {
        const resolveFile = (p) => {
          const candidates = [p, `${p}.ts`, `${p}.tsx`, `${p}.js`, join(p, "index.ts")];
          for (const c of candidates) {
            if (existsSync(c) && statSync(c).isFile()) return c;
          }
          return p;
        };
        build.onResolve({ filter: /^@\// }, (args) => ({
          path: resolveFile(join(src, args.path.slice(2))),
        }));
      },
    },
  ],
});

const file = result.outputFiles?.[0];
if (!file) throw new Error("esbuild produced no output");
const bundle = Buffer.from(file.contents).toString("utf8").replace(/<\/script/gi, "<\\/script");
const app = readFileSync(appPath, "utf8").replace(/<\/script/gi, "<\\/script");
const template = readFileSync(templatePath, "utf8");

const html = template
  .replace("<!--BUNDLE-->", `<script>${bundle}</script>`)
  .replace("<!--APP-->", `<script>${app}</script>`);

for (const dest of [outProject, outPublic]) {
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html, "utf8");
}

console.log(`Wrote ${outProject} (${Math.round(html.length / 1024)} KB)`);
console.log(`Wrote ${outPublic}`);
