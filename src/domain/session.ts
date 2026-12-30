import config from "../../fixtures/scenarios.json";
import { checkDraft, draft, type Draft, type Field, type Fixture, type InputError, type Method, type Scenario } from "./documents";
import { evaluate, type Answer } from "./validate-result";

export type Ids = { sessionId: string; requestId: string; attemptId: string };
export type Attempt = Ids & {
  fixture: Fixture;
  scenario: Scenario;
  startedAt: number;
  retriesUsed: 0 | 1;
};
type Failure = "TIMEOUT" | "NETWORK" | "PROCESS_FAILED";
export type Reply = Ids & ({ outcome: "failure"; code: Failure } | { outcome: "result"; result: unknown });
type Ready = { screen: "READY"; source: string; fields: Answer };
type Evidence = { screen: "EVIDENCE"; source: string; fields: Answer; field: Field };
type Safe =
  | { screen: "HOME" }
  | { screen: "INPUT"; input: Draft }
  | Ready | Evidence
  | { screen: "HOLD"; reason: "risk" | "date" | "mismatch" | "unknown" }
  | { screen: "ERROR_INPUT"; error: InputError }
  | { screen: "ERROR_RETRYABLE"; code: Failure; attempt: Attempt }
  | { screen: "CANCELLED" };
type Help = { screen: "HELP"; previous: Safe };
export type View = Safe | Help
  | { screen: "FINISH_CONFIRM"; previous: Safe | Help }
  | { screen: "PROCESSING"; attempt: Attempt }
  | { screen: "REVIEW_PENDING"; attempt: Attempt };

type Session = { id: string; start: number; activity: number };
export type State = { view: View; session?: Session };
export const home: State = { view: { screen: "HOME" } };
export type Action =
  | { type: "SELECT"; method: Method; revision: string; sessionId: string; interrupted?: boolean }
  | { type: "EDIT"; text: string; revision: string }
  | { type: "EXAMPLE"; scenario: Scenario; revision: string }
  | { type: "PHOTO"; file: File; revision: string }
  | { type: "PHOTO_CHECK"; revision: string; error: InputError | null }
  | { type: "INVALID"; error: InputError }
  | { type: "SUBMIT"; requestId: string; attemptId: string }
  | { type: "RETRY"; attemptId: string }
  | { type: "RESPONSE"; reply: Reply }
  | { type: "EVIDENCE"; field: Field }
  | { type: "CONFIRM" | "BACK" | "HELP" | "FINISH" | "END" | "CANCEL" | "REPORT" | "TICK" | "RESET" | "ACTIVITY" };

export function expiry(session: Session) {
  return Math.min(session.start + config.absoluteExpiryMs, session.activity + config.idleExpiryMs);
}

function sameAttempt(a: Attempt, b: Ids) {
  return a.sessionId === b.sessionId && a.requestId === b.requestId && a.attemptId === b.attemptId;
}

function transition(view: View, session: Session | undefined, action: Action, now: number): View {
  if (view.screen === "PROCESSING" || view.screen === "REVIEW_PENDING") {
    const { attempt } = view;
    if (action.type === "CANCEL") return { screen: "CANCELLED" };
    // The clock also guards against a late completion winning a throttled watchdog.
    if (view.screen === "PROCESSING" && now - attempt.startedAt >= config.machineTimeoutMs) {
      return { screen: "ERROR_RETRYABLE", code: "TIMEOUT", attempt };
    }
    if (action.type !== "RESPONSE" || session?.id !== attempt.sessionId ||
        !sameAttempt(attempt, action.reply)) return view;
    const reply = action.reply;
    if (reply.outcome === "failure") {
      return view.screen === "PROCESSING" ? { screen: "ERROR_RETRYABLE", code: reply.code, attempt } : view;
    }
    const next = evaluate(attempt.fixture, reply.result);
    return next.screen === "REVIEW_PENDING" ? { screen: "REVIEW_PENDING", attempt } : next;
  }

  if (view.screen === "FINISH_CONFIRM") {
    if (action.type === "BACK") return view.previous;
    return action.type === "END" ? home.view : view;
  }
  if (action.type === "FINISH" && session && view.screen !== "INPUT") {
    return { screen: "FINISH_CONFIRM", previous: view };
  }
  if (view.screen === "HELP") return action.type === "BACK" ? view.previous : view;
  if (action.type === "HELP" && view.screen !== "INPUT") return { screen: "HELP", previous: view };
  if (action.type === "BACK") {
    if (view.screen === "EVIDENCE") return { screen: "READY", fields: view.fields, source: view.source };
    if (view.screen === "INPUT" || view.screen === "CANCELLED") return home.view;
  }
  if (view.screen === "READY" || view.screen === "EVIDENCE") {
    if (action.type === "REPORT") return { screen: "HOLD", reason: "mismatch" };
    if (action.type === "EVIDENCE" && view.screen === "READY") {
      return { ...view, screen: "EVIDENCE", field: action.field };
    }
    return view;
  }
  if (action.type === "SELECT") {
    const input = draft(action.method, action.revision);
    if (action.interrupted) input.interrupted = true;
    return { screen: "INPUT", input };
  }
  if (!session) return view;
  if (view.screen === "ERROR_RETRYABLE" && action.type === "RETRY") {
    const a = view.attempt;
    if (a.retriesUsed !== 0 || a.sessionId !== session.id || a.attemptId === action.attemptId) return view;
    return { screen: "PROCESSING", attempt: { ...a, attemptId: action.attemptId, startedAt: now, retriesUsed: 1 } };
  }
  if (view.screen !== "INPUT") return view;
  const { input } = view;
  switch (action.type) {
    case "EDIT":
      if (input.method !== "text") return view;
      return { screen: "INPUT", input: { ...draft("text", action.revision), text: action.text } };
    case "EXAMPLE":
      if (input.method !== "practice") return view;
      return { screen: "INPUT", input: draft("practice", action.revision, action.scenario) };
    case "PHOTO":
      if (input.method !== "photo") return view;
      return { screen: "INPUT", input: { ...draft("photo", action.revision), photo: action.file, checking: true } };
    case "PHOTO_CHECK":
      if (!input.checking || input.revision !== action.revision) return view;
      if (action.error && action.error !== "unsupported") return { screen: "ERROR_INPUT", error: action.error };
      return { screen: "INPUT", input: { ...input, checking: false, matchedPhoto: !action.error } };
    case "INVALID":
      return { screen: "ERROR_INPUT", error: action.error };
    case "CONFIRM":
    case "SUBMIT": {
      if (input.checking || (action.type === "SUBMIT" && !input.consent)) return view;
      const check = checkDraft(input);
      if ("error" in check) return { screen: "ERROR_INPUT", error: check.error };
      if (!check.fixture) return { screen: "HOLD", reason: "unknown" };
      if (action.type !== "SUBMIT") return { screen: "INPUT", input: { ...input, consent: !input.consent } };
      if (check.fixture === "SYN-03") return { screen: "HOLD", reason: "risk" };
      return { screen: "PROCESSING", attempt: {
        fixture: check.fixture, scenario: input.scenario, sessionId: session.id,
        requestId: action.requestId, attemptId: action.attemptId, retriesUsed: 0, startedAt: now,
      } };
    }
    default: return view;
  }
}

export function reducer(state: State, event: { action: Action; now: number }): State {
  const { action, now } = event;
  if (action.type === "RESET" || (state.session && now >= expiry(state.session))) return home;
  const view = transition(state.view, state.session, action, now);
  if (view.screen === "HOME") return home;
  if (view.screen === "CANCELLED") return { view };
  if (view === state.view && action.type !== "ACTIVITY") return state;
  if (action.type === "SELECT" && view.screen === "INPUT") {
    return { view, session: { id: action.sessionId, start: now, activity: now } };
  }
  const userEvent = !["TICK", "RESPONSE", "PHOTO_CHECK"].includes(action.type);
  const session = state.session && userEvent ? { ...state.session, activity: now } : state.session;
  return { view, session };
}
