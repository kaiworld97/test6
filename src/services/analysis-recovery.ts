import config from "../../fixtures/scenarios.json";

type Method = "photo" | "text";
const key = "easy-life-active-tool";
let preserveOnUnload = false;

// The pagehide handler resets React synchronously, including child effect cleanup.
// Set this before reset instead of depending on listener order on the same window.
export function leavingPage() {
  preserveOnUnload = true;
}

// Only the input screen and expiry are kept. Never store a document, file name, result or request ID.
export function markAnalysis(method: Method) {
  preserveOnUnload = false;
  try { sessionStorage.setItem(key, JSON.stringify([method, Date.now() + config.idleExpiryMs])); } catch {}
  return () => {
    if (!preserveOnUnload) {
      try { sessionStorage.removeItem(key); } catch {}
    }
  };
}

export function takeInterruptedAnalysis(): Method | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    sessionStorage.removeItem(key);
    const [method, until] = JSON.parse(raw);
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === "back_forward" || !Number.isFinite(until) || Date.now() >= until) return null;
    return method === "photo" || method === "text" ? method : null;
  } catch {
    return null;
  }
}
