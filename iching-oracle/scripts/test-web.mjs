// Use the built SSR handler directly. No running service, credentials or real orders.
import assert from "node:assert/strict";
import server from "../dist/server/server.js";
const paths = [
  "/",
  "/divine",
  "/history",
  "/history/2",
  "/learn",
  "/explore",
  "/profile",
  "/profile/membership",
  "/login?mode=account",
  "/admin/",
  "/install",
];
for (const path of paths) {
  const fetchPage = (href) => server.fetch(new Request(href, { headers: { accept: "text/html" } }));
  let response = await fetchPage("http://localhost" + path);
  if (response.status === 307) {
    const target = new URL(response.headers.get("location"), "http://localhost");
    assert.equal(target.origin, "http://localhost");
    assert.equal(target.pathname, path.split("?")[0].replace(/\/$/, ""));
    response = await fetchPage(target.href);
  }
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.match(html, /易测/, path);
  assert.doesNotMatch(html, /Something went wrong|Internal Server Error/);
  if (path === "/") {
    for (const marker of ["home-hero-taiji-spin", "home-hero-name-char", "沿路看看", "开始问卜"])
      assert(html.includes(marker), marker);
  }
  if (path === "/explore") assert(html.includes("四式起卦，各得其妙"));
  console.log(response.status, path);
}
