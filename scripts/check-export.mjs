import { readFileSync, readdirSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";

const { documents } = JSON.parse(readFileSync("fixtures/documents.json", "utf8"));
const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
assert.equal(hash("assets/synthetic-notice.png"), documents[0].image.sha256);
assert.equal(hash("out/examples/synthetic-notice.png"), documents[0].image.sha256);
assert.ok(statSync("out/index.html").size > 0);
assert.ok(statSync("out/_next/static").isDirectory());
const files = readdirSync("out", { recursive: true, withFileTypes: true }).filter(f => !f.isDirectory());
const noticeFiles = ["notice/index.html", "notice/class.webp", "notice/consent.js", "notice/policy.html", "notice/contact.html"];
for (const file of noticeFiles) {
  assert.equal(hash(join("out", file)), hash(join("public", file)), "Landing asset mismatch: " + file);
}
const allowed = [
  /^out\/notice\/(?:index\.html|class\.webp|consent\.js|policy\.html|contact\.html)$/,
  /^out\/_next\/static\/.+\.(?:js|css|woff2?|svg|png)$/,
  /^out\/(?:examples\/synthetic-notice\.png|icon\.svg|noto-sans-kr-OFL\.txt)$/,
  /^out\/(?:index|404|_not-found)\.html$/,
  /^out\/(?:index|_not-found|__next\.__PAGE__|(?:_not-found\/)?__next\._tree|_not-found\/__next\._not-found[\/.]__PAGE__)\.txt$/,
];
for (const f of files) {
  assert.ok(f.isFile());
  const path = join(f.parentPath, f.name).replaceAll("\\", "/");
  assert.ok(allowed.some(pattern => pattern.test(path)), "Unexpected file: " + path);
  assert.doesNotMatch(path, /\/\.|\/(?:assets|contracts|docs|fixtures|tests|figma|openspec)\//);
  if (/\.(?:html|txt|js|css|svg)$/.test(path)) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /-----BEGIN [A-Z ]*PRIVATE KEY-----|VERCEL_(?:TOKEN|OIDC_TOKEN|ORG_ID|PROJECT_ID)|CLOUDFLARE_API_TOKEN|NOTION_TOKEN|github_pat_|sk-proj-|app\.notion\.com\/p\//);
  }
}
console.log("Static export verified:", files.length, "files. Example SHA-256", documents[0].image.sha256);
