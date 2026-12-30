import { readFileSync, readdirSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const { documents } = JSON.parse(readFileSync("fixtures/documents.json", "utf8"));
const PULIP_ONNX_SHA256 = "b3c7a7da0675a85e1a6c1ebdcfd43598cdd7cd336beacd3c941806b3db2389ad";
const OCR_DET_SHA256 = "ee40e80071ba3a320d4efda75f3e22047a7d049e9bf7bcaaf9daea23fc21b935";
const OCR_REC_SHA256 = "322f140154c820fcb83c3d24cfe42c9ec70dd1a1834163306a7338136e4f1eaa";
const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
assert.equal(hash("assets/synthetic-notice.png"), documents[0].image.sha256);
assert.equal(hash("out/examples/synthetic-notice.png"), documents[0].image.sha256);
assert.equal(hash("out/ocr/det.onnx"), OCR_DET_SHA256);
assert.equal(hash("out/ocr/rec.onnx"), OCR_REC_SHA256);
assert.equal(
  createHash("sha256").update(gunzipSync(readFileSync("out/tts/model.int8.onnx.gz"))).digest("hex"),
  PULIP_ONNX_SHA256,
);
assert.ok(statSync("out/index.html").size > 0);
assert.ok(statSync("out/notice/index.html").size > 0);
assert.ok(statSync("out/notice-campaign.jpg").size > 0);
assert.ok(statSync("out/_next/static").isDirectory());
const files = readdirSync("out", { recursive: true, withFileTypes: true }).filter(f => !f.isDirectory());
const allowed = [
  /^out\/_next\/static\/.+\.(?:js|css|woff2?|svg|png)$/,
  /^out\/(?:examples\/(?:synthetic-notice|sample-health|sample-tax|sample-hospital|sample-scam)\.png|icon\.svg|notice-campaign\.jpg|noto-sans-kr-OFL\.txt)$/,
  /^out\/tts\/(?:model\.int8\.onnx\.gz|korean-g2p\.js|worker\.js|ort\.wasm\.min\.mjs|ort-wasm-simd-threaded\.(?:mjs|wasm)|PulipTTS-LICENSE\.txt|PulipTTS-NOTICE\.txt|onnxruntime-web-LICENSE\.txt)$/,
  /^out\/ocr\/(?:det\.onnx|rec\.onnx|dict\.txt|worker\.js|PaddleOCR-LICENSE\.txt)$/,
  /^out\/llm\/worker\.js$/,
  /^out\/(?:index|404)\.html$/,
  /^out\/(?:index|__next\.__PAGE__|__next\._tree)\.txt$/,
  /^out\/(?:404|_not-found|notice)\/index\.html$/,
  /^out\/_not-found\/(?:index|__next\._tree|__next\._not-found[\/.]__PAGE__)\.txt$/,
  /^out\/notice\/(?:index|__next\._tree|__next\.notice[\/.]__PAGE__)\.txt$/,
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
