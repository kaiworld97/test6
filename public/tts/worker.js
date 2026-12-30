// Same-origin in-browser PulipTTS synthesis worker (Apache-2.0 PulipTTS + MIT ONNX Runtime Web).
// Never sends text over the network and never writes to Cache Storage or IndexedDB.
import * as ort from "./ort.wasm.min.mjs";
import "./korean-g2p.js";

const MODEL = new URL("./model.int8.onnx.gz", import.meta.url).href;
const DEFAULT_VOICE = 0; // 풀잎
const DEFAULT_SPEED = 0.92;

let session = null;
let latest = 0;

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./", import.meta.url).href;

async function fetchModelBytes() {
  const res = await fetch(MODEL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 6641374;
  if (!res.body) {
    postMessage({ type: "progress", value: 0.9 });
    return new Uint8Array(await res.arrayBuffer());
  }
  const parts = [];
  let got = 0;
  for (const reader = res.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    postMessage({ type: "progress", value: Math.min(0.9, (got / total) * 0.9) });
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

async function init() {
  if (session) {
    postMessage({ type: "ready" });
    return;
  }
  try {
    let bytes = await fetchModelBytes();
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    });
    postMessage({ type: "ready" });
  } catch (error) {
    postMessage({ type: "error", message: String(error?.message || error) });
  }
}

function trim(samples) {
  let start = 0;
  let end = samples.length - 1;
  while (start < samples.length && Math.abs(samples[start]) < 0.008) start++;
  if (start >= samples.length) return new Float32Array(0);
  while (end > start && Math.abs(samples[end]) < 0.008) end--;
  const out = samples.slice(Math.max(0, start - 600), Math.min(samples.length, end + 1320));
  const fade = Math.min(192, out.length);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

async function speak({ id, sentences, voice = DEFAULT_VOICE, speed = DEFAULT_SPEED }) {
  const g2p = globalThis.PulipG2P;
  if (!session || !g2p) throw new Error("PulipTTS not initialized");
  const i64 = (arr) => BigInt64Array.from(arr, BigInt);
  const f32 = (val) => new ort.Tensor("float32", Float32Array.of(val), [1]);

  for (let i = 0; i < sentences.length; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (id !== latest) return;
    const ph = g2p.phonemize(sentences[i]);
    let pcm = new Float32Array(0);
    if (ph.ids.length > 2) {
      const out = await session.run({
        tokens: new ort.Tensor("int64", i64(ph.ids), [1, ph.ids.length]),
        stress: new ort.Tensor("int64", i64(ph.stress), [1, ph.ids.length]),
        voice: new ort.Tensor("int64", i64([voice]), [1]),
        speed: f32(speed),
        pitch_shift: f32(0),
        pitch_range: f32(1),
      });
      pcm = trim(Float32Array.from(out.audio.data));
    }
    if (id !== latest) return;
    postMessage({ type: "chunk", id, last: i === sentences.length - 1, pcm }, [pcm.buffer]);
  }
}

onmessage = ({ data }) => {
  if (data.type === "cancel") {
    latest = data.id;
    return;
  }
  if (data.type === "init") {
    init();
    return;
  }
  if (data.type === "speak") {
    latest = data.id;
    speak(data).catch((error) => {
      postMessage({ type: "error", id: data.id, message: String(error?.message || error) });
    });
  }
};
