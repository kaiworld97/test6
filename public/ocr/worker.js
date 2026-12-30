// Same-origin in-browser Korean OCR worker (PaddleOCR Apache-2.0 + MIT ONNX Runtime Web).
// Reuses the WASM runtime from /tts/ so no duplicate WASM binary is shipped.
// Never sends images or extracted text over the network and never writes to caches/storage.
import * as ort from "../tts/ort.wasm.min.mjs";

const DET_URL = new URL("./det.onnx", import.meta.url).href;
const REC_URL = new URL("./rec.onnx", import.meta.url).href;
const DICT_URL = new URL("./dict.txt", import.meta.url).href;

const MAX_DET_SIDE = 960;
const DET_BIN_THRESH = 0.3;
const DET_BOX_THRESH = 0.5;
const DET_UNCLIP_RATIO = 1.65;
const REC_HEIGHT = 48;
const REC_MAX_WIDTH = 1280;
const REC_MIN_CONF = 0.45;

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("../tts/", import.meta.url).href;

let detSession = null;
let recSession = null;
let vocab = null;
let latestId = 0;

async function fetchWithProgress(url, startPct, endPct, fallbackTotal) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get("content-length")) || fallbackTotal;
  if (!res.body) {
    postMessage({ type: "progress", value: endPct });
    return new Uint8Array(await res.arrayBuffer());
  }
  const chunks = [];
  let loaded = 0;
  for (const reader = res.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    const ratio = Math.min(1, loaded / total);
    postMessage({ type: "progress", value: startPct + (endPct - startPct) * ratio });
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

async function ensureReady() {
  if (detSession && recSession && vocab) return;
  postMessage({ type: "stage", stage: "loading", value: 0.02 });
  const [detBytes, recBytes, dictText] = await Promise.all([
    fetchWithProgress(DET_URL, 0.02, 0.2, 2429873),
    fetchWithProgress(REC_URL, 0.2, 0.88, 13401252),
    fetch(DICT_URL).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    }),
  ]);

  const lines = dictText.split(/\r?\n/).filter((line) => line.length > 0);
  // PaddleOCR CTC layout: index 0 = blank, 1..N = dict lines, N+1 = space char.
  vocab = ["", ...lines, " "];

  postMessage({ type: "stage", stage: "init", value: 0.92 });
  const opts = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
  detSession = await ort.InferenceSession.create(detBytes, opts);
  recSession = await ort.InferenceSession.create(recBytes, opts);
  postMessage({ type: "stage", stage: "ready", value: 1 });
}

function sampleBilinear(rgba, srcW, srcH, sx, sy, c) {
  const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
  const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
  const x1 = Math.min(srcW - 1, x0 + 1);
  const y1 = Math.min(srcH - 1, y0 + 1);
  const fx = sx - x0;
  const fy = sy - y0;
  const i00 = (y0 * srcW + x0) * 4 + c;
  const i10 = (y0 * srcW + x1) * 4 + c;
  const i01 = (y1 * srcW + x0) * 4 + c;
  const i11 = (y1 * srcW + x1) * 4 + c;
  const top = rgba[i00] + (rgba[i10] - rgba[i00]) * fx;
  const bot = rgba[i01] + (rgba[i11] - rgba[i01]) * fx;
  return top + (bot - top) * fy;
}

function makeDetTensor(rgba, srcW, srcH) {
  let scale = 1;
  const longest = Math.max(srcW, srcH);
  if (longest > MAX_DET_SIDE) scale = MAX_DET_SIDE / longest;
  const detW = Math.max(32, Math.round((srcW * scale) / 32) * 32);
  const detH = Math.max(32, Math.round((srcH * scale) / 32) * 32);

  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const plane = detW * detH;
  const data = new Float32Array(3 * plane);
  const stepX = srcW / detW;
  const stepY = srcH / detH;

  for (let y = 0; y < detH; y++) {
    const sy = Math.min(srcH - 1, (y + 0.5) * stepY - 0.5);
    const row = y * detW;
    for (let x = 0; x < detW; x++) {
      const sx = Math.min(srcW - 1, (x + 0.5) * stepX - 0.5);
      const idx = row + x;
      // BGR order expected by PaddleOCR det models
      const r = sampleBilinear(rgba, srcW, srcH, sx, sy, 0) / 255;
      const g = sampleBilinear(rgba, srcW, srcH, sx, sy, 1) / 255;
      const b = sampleBilinear(rgba, srcW, srcH, sx, sy, 2) / 255;
      data[idx] = (b - mean[0]) / std[0];
      data[plane + idx] = (g - mean[1]) / std[1];
      data[2 * plane + idx] = (r - mean[2]) / std[2];
    }
  }
  return { tensor: new ort.Tensor("float32", data, [1, 3, detH, detW]), detW, detH };
}

function extractBoxes(prob, detW, detH, origW, origH) {
  const visited = new Uint8Array(detW * detH);
  const queue = new Int32Array(detW * detH);
  const boxes = [];
  const scaleX = origW / detW;
  const scaleY = origH / detH;

  for (let y = 0; y < detH; y++) {
    for (let x = 0; x < detW; x++) {
      const start = y * detW + x;
      if (visited[start] || prob[start] <= DET_BIN_THRESH) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      visited[start] = 1;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let sum = 0;
      let count = 0;

      while (head < tail) {
        const cur = queue[head++];
        const cy = (cur / detW) | 0;
        const cx = cur - cy * detW;
        sum += prob[cur];
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        if (cx > 0 && !visited[cur - 1] && prob[cur - 1] > DET_BIN_THRESH) {
          visited[cur - 1] = 1;
          queue[tail++] = cur - 1;
        }
        if (cx + 1 < detW && !visited[cur + 1] && prob[cur + 1] > DET_BIN_THRESH) {
          visited[cur + 1] = 1;
          queue[tail++] = cur + 1;
        }
        if (cy > 0 && !visited[cur - detW] && prob[cur - detW] > DET_BIN_THRESH) {
          visited[cur - detW] = 1;
          queue[tail++] = cur - detW;
        }
        if (cy + 1 < detH && !visited[cur + detW] && prob[cur + detW] > DET_BIN_THRESH) {
          visited[cur + detW] = 1;
          queue[tail++] = cur + detW;
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      if (bw < 3 || bh < 3 || count < 9) continue;
      if (sum / count < DET_BOX_THRESH) continue;

      // DBNet unclip expansion: expand shrunk text core proportionally to box perimeter.
      const area = bw * bh;
      const perimeter = 2 * (bw + bh);
      const expand = (area * DET_UNCLIP_RATIO) / perimeter;
      const padX = Math.max(expand * 1.15, bh * 0.45);
      const padY = Math.max(expand * 0.95, bh * 0.35);

      const x1 = Math.max(0, Math.floor((minX - padX) * scaleX));
      const y1 = Math.max(0, Math.floor((minY - padY) * scaleY));
      const x2 = Math.min(origW, Math.ceil((maxX + 1 + padX) * scaleX));
      const y2 = Math.min(origH, Math.ceil((maxY + 1 + padY) * scaleY));
      if (x2 - x1 >= 6 && y2 - y1 >= 6) {
        boxes.push({ x1, y1, x2, y2, cy: (y1 + y2) / 2, h: y2 - y1 });
      }
    }
  }

  // Group boxes into reading lines (top-to-bottom, left-to-right within each line).
  boxes.sort((a, b) => a.cy - b.cy || a.x1 - b.x1);
  const lines = [];
  for (const box of boxes) {
    const line = lines.find((group) => Math.abs(group.cy - box.cy) <= Math.min(group.h, box.h) * 0.55);
    if (line) {
      line.items.push(box);
      line.cy = (line.cy * (line.items.length - 1) + box.cy) / line.items.length;
      line.h = Math.max(line.h, box.h);
    } else {
      lines.push({ cy: box.cy, h: box.h, items: [box] });
    }
  }
  for (const line of lines) line.items.sort((a, b) => a.x1 - b.x1);
  lines.sort((a, b) => a.cy - b.cy);
  return lines;
}

function makeRecTensor(rgba, srcW, srcH, box) {
  const bw = box.x2 - box.x1;
  const bh = box.y2 - box.y1;
  const targetH = REC_HEIGHT;
  const targetW = Math.max(16, Math.min(REC_MAX_WIDTH, Math.round((bw / bh) * targetH)));
  const plane = targetW * targetH;
  const data = new Float32Array(3 * plane);
  const stepX = bw / targetW;
  const stepY = bh / targetH;

  for (let y = 0; y < targetH; y++) {
    const sy = Math.min(srcH - 1, box.y1 + (y + 0.5) * stepY - 0.5);
    const row = y * targetW;
    for (let x = 0; x < targetW; x++) {
      const sx = Math.min(srcW - 1, box.x1 + (x + 0.5) * stepX - 0.5);
      const idx = row + x;
      // BGR order normalized to [-1, 1] for PaddleOCR rec models
      const r = sampleBilinear(rgba, srcW, srcH, sx, sy, 0) / 255;
      const g = sampleBilinear(rgba, srcW, srcH, sx, sy, 1) / 255;
      const b = sampleBilinear(rgba, srcW, srcH, sx, sy, 2) / 255;
      data[idx] = (b - 0.5) / 0.5;
      data[plane + idx] = (g - 0.5) / 0.5;
      data[2 * plane + idx] = (r - 0.5) / 0.5;
    }
  }
  return new ort.Tensor("float32", data, [1, 3, targetH, targetW]);
}

function decodeCtc(output) {
  const [, seqLen, numClasses] = output.dims;
  const logits = output.data;
  let prev = -1;
  let text = "";
  let confSum = 0;
  let charCount = 0;

  for (let t = 0; t < seqLen; t++) {
    const offset = t * numClasses;
    let bestIdx = 0;
    let bestVal = logits[offset];
    for (let c = 1; c < numClasses; c++) {
      const v = logits[offset + c];
      if (v > bestVal) {
        bestVal = v;
        bestIdx = c;
      }
    }
    if (bestIdx !== 0 && bestIdx !== prev) {
      const ch = vocab[bestIdx] ?? "";
      if (ch) {
        text += ch;
        confSum += bestVal;
        charCount++;
      }
    }
    prev = bestIdx;
  }
  const meanConf = charCount > 0 ? confSum / charCount : 0;
  return { text: text.trim(), confidence: meanConf };
}

async function recognize({ id, width, height, rgba }) {
  await ensureReady();
  if (id !== latestId) return;

  postMessage({ type: "stage", stage: "detect", value: 0.1 });
  const { tensor: detTensor, detW, detH } = makeDetTensor(rgba, width, height);
  const detOut = await detSession.run({ [detSession.inputNames[0]]: detTensor });
  if (id !== latestId) return;

  const prob = detOut[detSession.outputNames[0]].data;
  const lineGroups = extractBoxes(prob, detW, detH, width, height);
  const totalBoxes = lineGroups.reduce((acc, g) => acc + g.items.length, 0);

  if (totalBoxes === 0) {
    postMessage({ type: "result", id, text: "", lineCount: 0 });
    return;
  }

  postMessage({ type: "stage", stage: "recognize", value: 0.2 });
  const recInputName = recSession.inputNames[0];
  const recOutputName = recSession.outputNames[0];
  const recognizedLines = [];
  let doneBoxes = 0;

  for (const group of lineGroups) {
    const parts = [];
    for (const box of group.items) {
      if (id !== latestId) return;
      const recTensor = makeRecTensor(rgba, width, height, box);
      const recOut = await recSession.run({ [recInputName]: recTensor });
      const { text, confidence } = decodeCtc(recOut[recOutputName]);
      if (text && confidence >= REC_MIN_CONF) parts.push(text);
      doneBoxes++;
      postMessage({ type: "stage", stage: "recognize", value: 0.2 + (0.8 * doneBoxes) / totalBoxes });
    }
    if (parts.length > 0) recognizedLines.push(parts.join(" "));
  }

  if (id !== latestId) return;
  postMessage({
    type: "result",
    id,
    text: recognizedLines.join("\n"),
    lineCount: recognizedLines.length,
  });
}

onmessage = ({ data }) => {
  if (data.type === "cancel") {
    latestId = data.id;
    return;
  }
  if (data.type === "recognize") {
    latestId = data.id;
    recognize(data).catch((error) => {
      postMessage({ type: "error", id: data.id, message: String(error?.message || error) });
    });
  }
};
