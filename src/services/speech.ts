/**
 * In-browser local Korean TTS service.
 * Primary engine: PulipTTS (Apache-2.0, INT8 ONNX via same-origin Web Worker + ONNX Runtime Web).
 * Fallback engine: Web Speech API strictly filtered to `localService === true`.
 * Privacy invariant: Notice text is never sent to any external server or saved to storage/caches.
 */

const SAMPLE_RATE = 24000;
const PAUSE_SECONDS = 0.25;

export type VoiceLike = {
  lang: string;
  localService: boolean;
  default?: boolean;
};

export type SpeechStatus = "idle" | "loading" | "playing" | "error";

export type SpeechListener = (update: { status: SpeechStatus; progress?: number }) => void;

export function pickLocalKoreanVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  const localKo = voices.filter(v => v.localService === true && v.lang.toLowerCase().startsWith("ko"));
  return localKo.find(v => v.default) ?? localKo[0] ?? null;
}

export function getLocalKoreanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  try {
    return pickLocalKoreanVoice(window.speechSynthesis.getVoices());
  } catch {
    return null;
  }
}

export function splitForSpeech(text: string): string[] {
  const spans: string[] = [];
  for (const match of text.matchAll(/[^\n]+?(?:[.?!]+(?=\s)|$|(?=\n))/g)) {
    const cleaned = match[0].trim();
    if (cleaned) spans.push(cleaned);
  }
  return spans;
}

export function supportsPulipTts(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof Worker !== "undefined" &&
    typeof WebAssembly !== "undefined" &&
    typeof DecompressionStream !== "undefined" &&
    (typeof AudioContext !== "undefined" || typeof (window as Window & { webkitAudioContext?: unknown }).webkitAudioContext !== "undefined")
  );
}

export function speakLocally(text: string, onEnd: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return false;
  }
  const voice = getLocalKoreanVoice();
  if (!voice) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.92;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

type WorkerOut =
  | { type: "progress"; value: number }
  | { type: "ready" }
  | { type: "chunk"; id: number; last: boolean; pcm: Float32Array }
  | { type: "error"; id?: number; message: string };

class PulipPlayer {
  private worker: Worker | null = null;
  private ready = false;
  private failed = false;
  private ctx: AudioContext | null = null;
  private nodes: AudioBufferSourceNode[] = [];
  private jobId = 0;
  private nextTime = 0;
  private pending: { id: number; sentences: string[]; text: string } | null = null;
  private activeText = "";
  private listener: SpeechListener | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error("AudioContext unavailable");
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private boot() {
    if (this.worker || this.failed) return;
    try {
      const worker = new Worker("/tts/worker.js", { type: "module" });
      worker.onerror = () => this.handleWorkerFailure();
      worker.onmessage = (event: MessageEvent<WorkerOut>) => this.handleMessage(event.data);
      this.worker = worker;
      worker.postMessage({ type: "init" });
    } catch {
      this.handleWorkerFailure();
    }
  }

  private handleWorkerFailure() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.failed = true;
    const text = this.pending?.text || this.activeText;
    const notify = this.listener;
    this.pending = null;
    if (text && notify && speakLocally(text, () => notify({ status: "idle" }))) {
      notify({ status: "playing" });
      return;
    }
    notify?.({ status: "error" });
  }

  private handleMessage(msg: WorkerOut) {
    if (msg.type === "progress") {
      this.listener?.({ status: "loading", progress: Math.round(msg.value * 100) });
      return;
    }
    if (msg.type === "ready") {
      this.ready = true;
      if (this.pending && this.worker) {
        this.worker.postMessage({ type: "speak", id: this.pending.id, sentences: this.pending.sentences });
        this.pending = null;
      }
      return;
    }
    if (msg.type === "error") {
      if (msg.id === undefined) {
        this.handleWorkerFailure();
      } else if (msg.id === this.jobId) {
        const notify = this.listener;
        this.stop(false);
        notify?.({ status: "error" });
      }
      return;
    }
    if (msg.type === "chunk" && msg.id === this.jobId) {
      this.playChunk(msg.pcm, msg.last, msg.id);
    }
  }

  private playChunk(pcm: Float32Array, last: boolean, id: number) {
    const ctx = this.ensureContext();
    if (pcm.length > 0) {
      const buffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
      buffer.copyToChannel(new Float32Array(pcm), 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      const startAt = Math.max(ctx.currentTime + 0.03, this.nextTime);
      source.start(startAt);
      this.nextTime = startAt + buffer.duration + PAUSE_SECONDS;
      this.nodes.push(source);
      if (this.nodes.length === 1) {
        this.listener?.({ status: "playing" });
      }
      if (last) {
        source.onended = () => {
          if (id === this.jobId) {
            const notify = this.listener;
            this.nodes = [];
            this.listener = null;
            notify?.({ status: "idle" });
          }
        };
      }
    } else if (last && this.nodes.length === 0) {
      const notify = this.listener;
      this.listener = null;
      notify?.({ status: "idle" });
    }
  }

  speak(text: string, listener: SpeechListener) {
    this.stop();
    const sentences = splitForSpeech(text);
    if (sentences.length === 0) {
      listener({ status: "idle" });
      return;
    }
    this.listener = listener;
    this.activeText = text;
    if (!supportsPulipTts() || this.failed) {
      if (speakLocally(text, () => listener({ status: "idle" }))) {
        listener({ status: "playing" });
      } else {
        listener({ status: "error" });
      }
      return;
    }
    this.ensureContext();
    this.jobId += 1;
    this.nextTime = 0;
    const id = this.jobId;
    if (this.ready && this.worker) {
      listener({ status: "loading", progress: 95 });
      this.worker.postMessage({ type: "speak", id, sentences });
    } else {
      listener({ status: "loading", progress: 0 });
      this.pending = { id, sentences, text };
      this.boot();
    }
  }

  stop(notifyIdle = true) {
    this.jobId += 1;
    this.pending = null;
    this.activeText = "";
    this.nextTime = 0;
    for (const node of this.nodes) {
      node.onended = null;
      try { node.stop(); } catch {}
    }
    this.nodes = [];
    if (this.worker && this.ready) {
      this.worker.postMessage({ type: "cancel", id: this.jobId });
    }
    const prev = this.listener;
    this.listener = null;
    if (notifyIdle) prev?.({ status: "idle" });
  }
}

let player: PulipPlayer | null = null;

export function speakText(text: string, listener: SpeechListener): void {
  if (!player) player = new PulipPlayer();
  player.speak(text, listener);
}

export function stopSpeaking(): void {
  player?.stop();
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech synthesis teardown errors.
    }
  }
}
