import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { home, reducer, type Action, type State, type Attempt } from "../src/domain/session";
import type { Scenario } from "../src/domain/documents";
import { results } from "../fixtures/expected-results.json";
import { startAttempt } from "../src/services/mock";

let state: State;
let cleanup: (() => void) | undefined;
const submit = { type: "SUBMIT", requestId: "request", attemptId: "first" } as const;
const select = { type: "SELECT", sessionId: "session", revision: "a", method: "practice" } as const;

function send(action: Action) {
  state = reducer(state, { action, now: Date.now() });
}
function start(scenario: Scenario = "NORMAL") {
  send(select);
  send({ type: "EXAMPLE", scenario, revision: "b" });
  send({ type: "CONFIRM" });
  send(submit);
  return current();
}
function current() {
  if (state.view.screen !== "PROCESSING") throw Error("expected active attempt");
  return state.view.attempt;
}
function ready(attempt: Attempt) {
  send({ type: "RESPONSE", reply: { ...attempt, outcome: "result", result: results["SYN-01"] } });
}
beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
  state = home;
});
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  vi.useRealTimers();
});

test("TC-01 one submit, exact active IDs", () => {
  send(select);
  send(submit);
  expect(state.view.screen).toBe("INPUT");
  const first = start();
  send({ ...submit, requestId: "duplicate" });
  expect(current()).toBe(first);
  for (const id of ["sessionId", "requestId", "attemptId"]) {
    ready({ ...first, [id]: "stale" });
    expect(current()).toBe(first);
  }
  ready(first);
  expect(state.view.screen).toBe("READY");
});

test("TC-02 changed text or stale photo cannot inherit consent", () => {
  send({ ...select, method: "text" });
  send({ type: "EDIT", revision: "1", text: "프로그램 접수는 다음 주 금요일까지입니다. 문의는 안내받은 기관으로 해 주세요." });
  send({ type: "CONFIRM" });
  expect(state.view).toMatchObject({ input: { consent: true } });
  send({ type: "EDIT", revision: "2", text: "바뀜" });
  send(submit);
  expect(state.view).toMatchObject({ input: { consent: false } });
  send({ ...select, method: "photo" });
  const file = new File(["test"], "test.png");
  send({ type: "PHOTO", file, revision: "old" });
  send({ type: "PHOTO", file, revision: "new" });
  send({ type: "PHOTO_CHECK", revision: "old", error: null });
  send({ type: "CONFIRM" });
  expect(state.view).toMatchObject({ input: { checking: true, consent: false } });
});

test("TC-02/06 unknown and risk never run", () => {
  for (const scenario of ["UNKNOWN", "RISK"] as const) {
    send(select);
    send({ type: "EXAMPLE", scenario, revision: scenario });
    send({ type: "CONFIRM" });
    send(submit);
    expect(state.view.screen).toBe("HOLD");
    send({ type: "RETRY", attemptId: "x" });
    expect(state.view.screen).toBe("HOLD");
  }
});

test("TC-04 pending is separate from the processing timeout", async () => {
  cleanup = startAttempt(start("PENDING"), send);
  await vi.advanceTimersByTimeAsync(60000);
  expect(state.view.screen).toBe("REVIEW_PENDING");
  send({ type: "CANCEL" });
  expect(state).toEqual({ view: { screen: "CANCELLED" } });
});

test("TC-05 30s deadline, stale retry, no third attempt", async () => {
  const old = start("TIMEOUT");
  cleanup = startAttempt(old, send);
  await vi.advanceTimersByTimeAsync(29999);
  expect(current()).toEqual(old);
  await vi.advanceTimersByTimeAsync(1);
  expect(state.view).toMatchObject({ screen: "ERROR_RETRYABLE", code: "TIMEOUT" });
  ready(old);
  send({ type: "RETRY", attemptId: "second" });
  send({ type: "RETRY", attemptId: "third" });
  expect(current()).toMatchObject({ requestId: old.requestId, attemptId: "second", retriesUsed: 1 });
  cleanup();
  await vi.advanceTimersByTimeAsync(0);
  const second = current();
  cleanup = startAttempt(second, send);
  await vi.advanceTimersByTimeAsync(30000);
  ready(second);
  send({ type: "HELP" });
  send({ type: "BACK" });
  send({ type: "FINISH" });
  send({ type: "BACK" });
  send({ type: "RETRY", attemptId: "third" });
  send(submit);
  expect(state.view).toMatchObject({ screen: "ERROR_RETRYABLE", attempt: second });
});

test("TC-05 watchdog delayed by background tab still rejects late READY", () => {
  const old = start();
  vi.setSystemTime(30000);
  ready(old);
  expect(state.view.screen).toBe("ERROR_RETRYABLE");
});

test("TC-07 cancel, clear timers and deliver late reply during a new submission", async () => {
  const first = start("LATE_AFTER_CANCEL");
  const deliver = vi.fn(send);
  cleanup = startAttempt(first, deliver);
  await vi.advanceTimersByTimeAsync(2499);
  send({ type: "CANCEL" });
  cleanup();
  expect(vi.getTimerCount()).toBe(0);
  send({ ...select, sessionId: "new" });
  send({ type: "CONFIRM" });
  send({ ...submit, requestId: "new-request", attemptId: "another" });
  await vi.advanceTimersByTimeAsync(1);
  expect(deliver).toHaveBeenCalledWith(expect.objectContaining({ type: "RESPONSE" }));
  expect(current().requestId).toBe("new-request");
  ready(first);
  expect(current().sessionId).toBe("new");
});

test("TC-08 absolute expiry despite activity, and idle expiry on response", () => {
  const a = start();
  vi.setSystemTime(900000);
  ready(a);
  expect(state).toEqual(home);
  send(select);
  for (const seconds of [800, 1600, 1800]) {
    vi.setSystemTime(900000 + seconds * 1000);
    send({ type: "ACTIVITY" });
  }
  expect(state).toEqual(home);
});

test("TC-04/08 mismatch clears fields, help and finish restore only the safe state", () => {
  ready(start());
  send({ type: "EVIDENCE", field: "deadline" });
  send({ type: "HELP" });
  send({ type: "FINISH" });
  send({ type: "BACK" });
  send({ type: "BACK" });
  expect(state.view).toMatchObject({ screen: "EVIDENCE", field: "deadline" });
  send({ type: "REPORT" });
  expect(state.view).toEqual({ screen: "HOLD", reason: "mismatch" });
  send({ type: "FINISH" });
  send({ type: "END" });
  expect(state).toEqual(home);
});
