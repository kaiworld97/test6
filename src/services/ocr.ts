/**
 * Client-side on-device Korean OCR service (PP-OCRv3 Mobile Det + PP-OCRv5 Korean Mobile Rec).
 * Runs 100% inside a same-origin Web Worker via ONNX Runtime Web.
 * Privacy invariant: Photos never leave the browser and nothing is saved to storage or caches.
 */

export type OcrProgress = {
  stage: "loading" | "init" | "detect" | "recognize";
  percent: number;
};

type WorkerMessage =
  | { type: "progress"; value: number }
  | { type: "stage"; stage: "loading" | "init" | "ready" | "detect" | "recognize"; value: number }
  | { type: "result"; id: number; text: string; lineCount: number }
  | { type: "error"; id?: number; message: string };

let cancelActive: (() => void) | undefined;
let jobId = 0;

export function supportsOnDeviceOcr(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof Worker !== "undefined" &&
    typeof WebAssembly !== "undefined"
  );
}

async function decodeToRgba(file: File): Promise<{ width: number; height: number; rgba: Uint8ClampedArray }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);
    return { width, height, rgba: data };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function cancelOcr(): void {
  jobId += 1;
  cancelActive?.();
}

export async function runOnDeviceOcr(
  file: File,
  onProgress: (progress: OcrProgress) => void,
): Promise<{ text: string; lineCount: number }> {
  if (!supportsOnDeviceOcr()) throw new Error("unsupported");
  cancelOcr();
  const id = jobId;
  onProgress({ stage: "loading", percent: 0 });

  const { width, height, rgba } = await decodeToRgba(file);
  if (id !== jobId) throw new Error("cancelled");

  const worker = new Worker("/ocr/worker.js", { type: "module" });
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => fail("timeout"), 30_000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      worker.terminate();
      cancelActive = undefined;
    };
    function fail(reason: string) {
      cleanup();
      reject(new Error(reason));
    }
    cancelActive = () => fail("cancelled");
    worker.onerror = worker.onmessageerror = () => fail("worker");
    worker.onmessage = ({ data: msg }: MessageEvent<WorkerMessage>) => {
      if (id !== jobId) return;
      if (msg.type === "progress") {
        onProgress({ stage: "loading", percent: Math.round(msg.value * 100) });
      } else if (msg.type === "stage" && msg.stage !== "ready") {
        onProgress({ stage: msg.stage, percent: Math.round(msg.value * 100) });
      } else if (msg.type === "result" && msg.id === id) {
        cleanup();
        resolve({ text: msg.text, lineCount: msg.lineCount });
      } else if (msg.type === "error") {
        fail("worker");
      }
    };
    try { worker.postMessage({ type: "recognize", id, width, height, rgba }, [rgba.buffer]); }
    catch { fail("worker"); }
  });
}
