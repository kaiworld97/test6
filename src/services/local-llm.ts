import config from "../../fixtures/scenarios.json";
import { detectRisk, maskPii, validateAiOutput, type AiAnalysisOutcome } from "../domain/ai-guard";
import { markAnalysis } from "./analysis-recovery";

export type LlmProgress = {
  stage: "loading" | "initializing" | "generating";
  percent?: number;
};

type WorkerOut = { id: number } & (
  | ({ type: "stage" } & LlmProgress)
  | { type: "result"; raw: string }
  | { type: "error"; storage?: boolean }
);

const cacheName = "easy-life-qwen-v1";
let cancelActive: (() => void) | undefined;
let nextId = 0;

// A ~600 MB download needs additional memory for decoding, weights and inference.
// Mobile WebKit can discard the entire tab before a worker error is delivered.
export function supportsLocalLlm(): boolean {
  if (typeof window === "undefined" || typeof Worker === "undefined" || typeof WebAssembly === "undefined") return false;
  const { userAgent, platform, maxTouchPoints, deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  if (/iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1)) return false;
  if (deviceMemory !== undefined && deviceMemory < 8) return false;
  return !/Android|Mobile/i.test(userAgent) || (deviceMemory ?? 0) >= 8;
}

export type ModelCache = "empty" | "partial" | "ready";

export async function modelCacheState(): Promise<ModelCache> {
  try {
    if (await caches.has(cacheName)) {
      const keys = await (await caches.open(cacheName)).keys();
      if (keys.some(request => request.url.endsWith(".onnx"))) return "ready";
      if (keys.length) return "partial";
    }
    return await caches.has("transformers-cache") ? "partial" : "empty";
  } catch {
    return "empty";
  }
}

export async function clearLocalLlmCache() {
  try {
    const deleted = await Promise.all([caches.delete(cacheName), caches.delete("transformers-cache")]);
    return deleted.some(Boolean);
  } catch {
    return false;
  }
}

export const localLlmInterpreter = {
  cancel() { cancelActive?.(); },

  async analyze(text: string, method: "photo" | "text", onProgress: (p: LlmProgress) => void): Promise<AiAnalysisOutcome> {
    const trimmed = text.trim();
    const { masked, count } = maskPii(trimmed);
    const risks = detectRisk(masked);
    if (risks.length) return {
      kind: "risk", reason: "의심스러운 요청이 있어 정리를 멈췄어요. 기관에 직접 확인해 주세요.", matchedSignals: risks,
    };
    if (!masked || Array.from(trimmed).length > 4000 || !supportsLocalLlm()) {
      return { kind: "hold", reason: "지금은 원문에서 찾은 문장을 확인해 주세요.", maskedCount: count };
    }

    cancelActive?.();
    const id = ++nextId;
    const worker = new Worker("/llm/worker.js", { type: "module" });
    const unmark = markAnalysis(method);
    const raw = await new Promise<string>((resolve, reject) => {
      // Download is user-initiated setup. Start the machine deadline only after setup.
      let deadline = Date.now() + 5 * 60_000;
      let timer = window.setTimeout(() => finish("timeout"), deadline - Date.now());
      let generating = false;
      function cancel() { finish("cancelled"); }
      function finish(error?: string, result?: string) {
        if (cancelActive !== cancel) return;
        cancelActive = undefined;
        window.clearTimeout(timer);
        worker.terminate();
        unmark();
        if (error) reject(new Error(error));
        else resolve(result ?? "");
      }
      cancelActive = cancel;
      worker.onerror = worker.onmessageerror = () => finish("worker");
      worker.onmessage = ({ data }: MessageEvent<WorkerOut>) => {
        if (data.id !== id || cancelActive !== cancel) return;
        if (Date.now() >= deadline) return finish("timeout");
        if (data.type === "error") return finish(data.storage ? "storage" : "worker");
        if (data.type === "result") return finish(undefined, data.raw);
        if (data.stage === "generating" && !generating) {
          generating = true;
          window.clearTimeout(timer);
          deadline = Date.now() + config.machineTimeoutMs;
          timer = window.setTimeout(() => finish("timeout"), config.machineTimeoutMs);
        }
        onProgress(data);
      };
      try { worker.postMessage({ type: "analyze", id, text: masked }); }
      catch { finish("worker"); }
    });
    return validateAiOutput(trimmed, raw);
  },
};
