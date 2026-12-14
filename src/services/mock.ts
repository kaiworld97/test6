import { results } from "../../fixtures/expected-results.json";
import config from "../../fixtures/scenarios.json";
import type { Attempt, Reply, Action } from "../domain/session";

function answer(attempt: Attempt): Reply {
  const { sessionId, requestId, attemptId, scenario, retriesUsed, fixture } = attempt;
  const ids = { sessionId, requestId, attemptId };
  if (scenario === "FAIL_TWICE" || (scenario === "TRANSIENT_FAILURE" && !retriesUsed)) {
    return { ...ids, outcome: "failure", code: "NETWORK" };
  }
  const result = structuredClone(scenario === "PENDING" ? results.PENDING : results[fixture]);
  if (scenario === "MISMATCH") result.fields.deadline.text = "2026년 12월 11일까지";
  return { ...ids, outcome: "result", result };
}

export function run(attempt: Attempt, signal: AbortSignal): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const delay = attempt.scenario === "TIMEOUT" ? config.machineTimeoutMs + 1000 : config.mockDelayMs;
    const timer = setTimeout(() => resolve(answer(attempt)), delay);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      // Emulate a completion already queued when cancellation arrived. No orphan timer.
      if (attempt.scenario === "LATE_AFTER_CANCEL" || attempt.scenario === "TIMEOUT") {
        resolve(answer(attempt));
      } else {
        reject(signal.reason);
      }
    }, { once: true });
  });
}

export function startAttempt(attempt: Attempt, send: (action: Action) => void) {
  const controller = new AbortController();
  const remaining = Math.max(0, attempt.startedAt + config.machineTimeoutMs - Date.now());
  const watchdog = setTimeout(() => send({ type: "TICK" }), remaining);
  run(attempt, controller.signal).then(
    reply => send({ type: "RESPONSE", reply }),
    () => {
      if (!controller.signal.aborted) send({ type: "RESPONSE", reply: {
        ...attempt, outcome: "failure", code: "PROCESS_FAILED",
      } });
    },
  );
  return () => {
    clearTimeout(watchdog);
    controller.abort();
  };
}
