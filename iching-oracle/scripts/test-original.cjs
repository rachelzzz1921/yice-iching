// DOM integration tests. Run with jsdom 27 on Node.js 22+.
const { JSDOM, VirtualConsole } = require("jsdom");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const html = readFileSync(join(__dirname, "../dist-standalone/易测_原版交互.html"), "utf8");
const css = html.match(/<style>([\s\S]+?)<\/style>/)[1];
const animations = new Set(
  Array.from(css.matchAll(/@keyframes\s+([^\s{]+)/g), (match) => match[1]),
);
assert(animations.size >= 73, "original animation definitions were dropped");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const faults = [];
const mobile = process.argv.includes("--mobile");
const log = new VirtualConsole();
function onError(e) {
  faults.push(String(e.message || e).slice(0, 160));
  console.error((e.stack || String(e)).slice(0, 520));
}
log.on("jsdomError", onError);
log.on("error", onError);
log.on("warn", (x) => console.warn(String(x).slice(0, 160)));
const dom = new JSDOM(html.replace(/<style>[\s\S]+?<\/style>/, "<style></style>"), {
  url: mobile ? "about:blank" : "https://test.invalid/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: log,
  beforeParse(w) {
    w.fetch = () => {
      throw Error("Unexpected network access");
    };
    w.scrollTo =
      w.HTMLElement.prototype.scrollTo =
      w.HTMLElement.prototype.scrollIntoView =
        () => {};
    if (mobile) {
      w.innerWidth = 390;
      w.innerHeight = 844;
      Object.defineProperty(w.navigator, "maxTouchPoints", { value: 5 });
    }
    w.matchMedia = (q) => ({
      matches: mobile ? /coarse|none|max-width/.test(q) : /fine|: hover/.test(q),
      addEventListener() {},
      removeEventListener() {},
    });
    w.IntersectionObserver = w.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    w.TextDecoder = TextDecoder;
    w.TextEncoder = TextEncoder;
    w.structuredClone = structuredClone;
    w.Request = Request;
    w.Response = Response;
    w.Headers = Headers;
  },
});
const w = dom.window,
  d = w.document,
  q = (s) => d.querySelector(s),
  all = (s) => Array.from(d.querySelectorAll(s));
const body = () => q("#app").textContent.replace(/\s+/g, " ").slice(-260);
const controls = () =>
  all("button,a")
    .map((el) => el.textContent.trim().slice(0, 18))
    .slice(-30)
    .join(" | ");
const find = (txt, sel = "button,a") => all(sel).find((el) => el.textContent.trim().includes(txt));
async function until(fn, label, timeout = 2400) {
  const start = Date.now();
  for (;;) {
    const val = fn();
    if (val) return val;
    if (Date.now() - start > timeout || faults.length)
      throw Error("Missing " + label + " / " + body() + " / " + controls());
    await wait(18);
  }
}
async function click(txt, sel) {
  const el = typeof txt === "string" ? await until(() => find(txt, sel), txt) : txt;
  assert(el && !el.disabled, "control unavailable: " + txt);
  el.click();
  await wait(95);
}
function input(el, text) {
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(el, String(text));
  el.dispatchEvent(new w.Event("input", { bubbles: true }));
}
async function checkCast(label, selector, n, sealed = false) {
  const start = Date.now();
  await click(label, "button");
  await until(() => q(".anim-veil.absolute"), "preparation");
  await until(() => q(selector), selector, 2700);
  if (n) assert.equal(all(selector).length, n, selector);
  assert(Date.now() - start >= 1300, "ritual prematurely skipped");
  if (sealed) {
    await until(() => q(".anim-veil.absolute .animate-stamp"), "seal", 3100);
    await until(() => q(".animate-hex-reveal"), "reveal", 1800);
    assert.equal(all(".anim-veil.fixed .anim-ring-expand").length, 2);
    assert(q(".anim-veil.fixed .animate-stamp"));
  } else {
    await until(() => !q(".anim-veil.absolute"), "landing", 2800);
  }
  const ms = Date.now() - start;
  assert(ms >= (sealed ? 4070 : 3170), "cast truncated: " + ms);
  console.log(label, selector, ms + "ms", sealed ? "✓ seal + reveal" : "✓");
}
async function ready() {
  await until(() => q(".home-hero-taiji-spin"), "Taiji");
  assert.equal(all(".home-hero-name-char").length, 2);
  assert.equal(all(".home-hero-taiji-halo").length, 2);
  assert(
    /38s linear infinite home-hero-taiji-spin|home-hero-taiji-spin 38s/.test(css),
    "38s orbit",
  );
  for (const s of [
    "anim-coin-cast",
    "anim-stalk-left",
    "anim-stalk-right",
    "anim-petal",
    "anim-ink-sweep",
    "animate-hex-reveal",
    "animate-stamp",
  ])
    assert(css.includes("." + s), s);
}
async function run() {
  await ready();
  await click("沿路看看");
  await until(() => find("先认流程"), "Pitch");
  assert.equal(all(".home-guide-tab").length, 8);
  for (const tab of all(".home-guide-tab")) {
    await click(tab);
    assert.equal(tab.getAttribute("aria-current"), "page", tab.textContent);
  }
  await click("问事", ".home-guide-tab");
  await click("情感", "button");
  await click("测这个", "a");
  await until(() => find("敬投"), "Coin");
  assert(q("#app").textContent.includes("他/她对我有意吗"));
  await click("返回", ".divine-flow-back");
  await until(
    () => q('.home-guide-tab[aria-current="page"]')?.textContent.includes("问事"),
    "return to question",
  );
  assert(q(".home-question-list a").getAttribute("href").includes("category=relationship"));
  console.log("✓ Home, all eight Pitch stops, question handoff and return");
  await click(q('a[aria-label="易测 主页"]'));
  await ready();
  await click("开始问卜", ".home-hero-cta");
  assert(q(".ritual-entry-gate"));
  await click("净心入境");
  for (const n of [3, 2, 1])
    await until(
      () => q(".ritual-entry-gate .animate-breathe")?.textContent === String(n),
      "breath " + n,
      1600,
    );
  await until(() => q("#custom-question"), "question", 1500);
  await click("下一步：起卦观象");
  console.log("✓ Three breaths and question");
  for (const [label, selector, count] of [
    ["敬投", ".anim-coin-cast", 3],
    ["行三变", ".anim-stalk-left", 1],
  ]) {
    if (label === "行三变") await click("蓍草数", "button");
    for (let i = 0; i < 6; i++) {
      await checkCast(label, selector, count, i === 5);
      assert.equal(!!find("下一步：观解读"), i === 5);
    }
    await wait(2850);
    assert(!q(".animate-hex-reveal"));
  }
  await click("梅花易数", "button");
  await click("以当下时辰");
  const first = q("input[type=number]");
  input(first, "-1");
  await wait(60);
  assert(find("观象成卦", "button").disabled);
  input(first, "2.5");
  await wait(60);
  assert(find("观象成卦", "button").disabled);
  input(first, "3");
  await wait(60);
  await checkCast("观象成卦", ".anim-petal", 5, true);
  input(first, "4");
  await wait(90);
  assert(!find("下一步：观解读"), "stale preview");
  for (const values of ["777777", "698789"]) {
    await click("直接输入", "button");
    for (let i = 0; i < 6; i++) {
      const el = q('input[aria-label^="' + "初二三四五上"[i] + '爻"]');
      assert(el, "missing line " + i);
      input(el, values[i]);
      await wait(40);
    }
    await checkCast("落墨成卦", ".anim-ink-sweep", 1, true);
    await click("下一步：观解读", "button");
    await until(() => find("查看卦档", "button"), "local reading");
    const recent = JSON.parse(w.localStorage.getItem("iching:archive:portable"))[0];
    assert(recent.sections?.length > 1);
    assert(recent.facts?.benGua);
    assert.equal(recent.yao.length, 6);
    if (values === "777777") {
      assert.equal(recent.benName, "乾");
      assert(!recent.bianName);
    } else assert(recent.bianName);
    const delays = all('[aria-label="分维解读"] article').map((el) => el.style.animationDelay);
    assert.deepEqual(delays, ["80ms", "160ms", "240ms", "320ms"]);
    if (values === "777777") {
      await click("起卦", ".step-bar button");
      assert.equal(q('input[aria-label^="初爻"]').value, "7");
      await click("下一步：观解读", "button");
      await until(() => find("查看卦档", "button"), "repeat view");
      assert.equal(JSON.parse(w.localStorage.getItem("iching:archive:portable")).length, 1);
    }
    console.log(
      "✓ reading",
      recent.benName,
      recent.bianName || "静卦",
      recent.sections.length,
      "sections",
    );
    await click("查看卦档", "button");
    await until(() => find("再起一卦"), "archive detail");
    if (values === "777777") await click("再起一卦");
  }
  await click("历史", 'a[href="/history"]');
  await until(() => all('a[href^="/history/"]').length === 2, "two records");
  assert.equal(JSON.parse(w.localStorage.getItem("iching:archive:portable")).length, 2);
  await click("菜单", ".site-menu-trigger");
  await click("十问入门");
  await until(() => q("#app").textContent.includes("易经十问"), "ten questions");
  assert.deepEqual(faults, []);
  console.log("✓ Independent history entries, no captured errors");
}
async function runMobile() {
  await ready();
  assert.equal(d.documentElement.dataset.device, "mobile");
  await click("起卦", ".btn-gold-nav");
  await until(() => q("#custom-question"), "quick start");
  assert(!q(".ritual-entry-gate"));
  await click("下一步：起卦观象");
  await click("敬投", "button");
  await click("蓍草数", "button");
  await wait(3450);
  assert(find("行三变 · 得初爻", "button"), "leaving a ritual must cancel the pending line");
  await click("菜单", ".site-menu-trigger");
  await click("我的", "a");
  await click("默认起卦方式", "button");
  await click("梅花易数", "button");
  await click(q('[aria-label="仪式引导"]'));
  await click(q('[aria-label="古风音效"]'));
  await click("开始问卜", "a");
  await click("下一步：起卦观象");
  assert(q(".ritual-altar-meihua"), "retained method");
  await click("随机起念");
  await checkCast("观象成卦", ".anim-petal", 5, true);
  await click("下一步：观解读", "button");
  await until(() => find("查看卦档", "button"), "offline no-storage reading");
  assert(q("#app").textContent.includes("仅在本次打开期间可见"));
  await click("查看卦档", "button");
  await until(() => find("再起一卦"), "temporary archive");
  await click("分享卡片");
  await until(() => d.body.textContent.includes("卦象分享卡片"), "share preview");
  assert.deepEqual(faults, []);
  console.log(
    "✓ Mobile quick entry, cancel pending throw, settings, plum reading, volatile storage, share dialog",
  );
}
(mobile ? runMobile() : run())
  .catch((err) => {
    console.error(err, body(), controls());
    process.exitCode = 1;
  })
  .finally(() => dom.window.close());
