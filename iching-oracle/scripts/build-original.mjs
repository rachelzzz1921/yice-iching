import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build as bundle } from "esbuild";
import { build as buildCss } from "vite";
import tailwindcss from "@tailwindcss/vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const path = (...parts) => resolve(root, ...parts);
const out = path("dist-standalone", "易测_原版交互.html");
const [js, sheets] = await Promise.all([
  bundle({
    absWorkingDir: root,
    entryPoints: ["src/portable/main.tsx"],
    alias: { "@/lib/interpret.functions": path("src/portable/interpret.ts") },
    bundle: true,
    write: false,
    minify: true,
    platform: "browser",
    format: "iife",
    target: "es2020",
    jsx: "automatic",
    metafile: true,
    legalComments: "inline",
    define: {
      __YICE_PORTABLE__: "true",
      "process.env.NODE_ENV": '"production"',
      "import.meta.env": JSON.stringify({ DEV: false, PROD: true, VITE_API_URL: "" }),
    },
  }),
  buildCss({
    root,
    configFile: false,
    plugins: [tailwindcss()],
    publicDir: false,
    logLevel: "warn",
    build: { write: false, cssCodeSplit: true, rollupOptions: { input: path("src/styles.css") } },
  }),
]);
const css = [sheets]
  .flat()
  .flatMap((result) => result.output)
  .find((file) => file.fileName.endsWith(".css"))?.source;
if (typeof css !== "string" || !css.includes("home-hero-taiji-spin"))
  throw Error("Original CSS missing");
for (const file of Object.keys(js.metafile.inputs)) {
  if (/src\/(server|lib\/(interpret\.functions|zhipu-shared)|routes\/admin)/.test(file)) {
    throw Error("Server module in offline bundle: " + file);
  }
}
const script = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const icon = readFileSync(path("public/icons/app-icon.svg")).toString("base64");
const html = `<!doctype html>
<html lang="zh-CN" data-device="desktop"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F5F2EA">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:; base-uri 'none'; form-action 'none'">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}">
<title>易测 — 易经六爻 · 本机体验</title>
<style>${css}</style></head>
<body><div id="app"><p style="text-align:center;padding:4rem 1rem">易测 · 请用浏览器打开并启用 JavaScript</p></div>
<script>${script}</script></body></html>`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log("已生成", out, Buffer.byteLength(html), "bytes");
