import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { flushSync } from "react-dom";
import config from "../../fixtures/scenarios.json";
import { expiry, type Action } from "../domain/session";
import { measuredHome, measuredReducer, type PracticeEvent } from "../domain/practice-measurement";
import { trackPracticeEvent } from "../services/measurement";
import { startAttempt } from "../services/mock";
import { leavingPage } from "../services/analysis-recovery";

export type Send = (action: Action) => void;

/** How long before expiry the reader is warned, so slow readers are not reset without notice. */
export const expiryWarningMs = 120_000;

export function useSession() {
  const [{ flow: state, events }, dispatch] = useReducer(measuredReducer, measuredHome);
  const reported = useRef(new WeakSet<PracticeEvent>());
  const send = useCallback<Send>(action => dispatch({ action, now: Date.now() }), []);
  const attempt = state.view.screen === "PROCESSING" ? state.view.attempt : null;
  const deadline = state.session && expiry(state.session);
  const [warnedFor, setWarnedFor] = useState<number | null>(null);
  // Activity only extends the idle limit; the absolute 30-minute limit always wins.
  const extendable = !!state.session &&
    state.session.activity + config.idleExpiryMs < state.session.start + config.absoluteExpiryMs;
  const expiring = deadline && warnedFor === deadline ? { extendable } : null;

  useEffect(() => {
    for (const event of events) {
      if (reported.current.has(event)) continue;
      reported.current.add(event);
      trackPracticeEvent(event);
    }
  }, [events]);

  useEffect(() => {
    if (attempt) return startAttempt(attempt, send);
  }, [attempt, send]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(() => send({ type: "TICK" }), Math.max(0, deadline - Date.now()));
    const warning = setTimeout(() => setWarnedFor(deadline), Math.max(0, deadline - expiryWarningMs - Date.now()));
    return () => {
      clearTimeout(timer);
      clearTimeout(warning);
    };
  }, [deadline, send]);

  useEffect(() => {
    const reset = () => flushSync(() => send({ type: "RESET" }));
    const hide = () => { leavingPage(); reset(); };
    const tick = () => send({ type: "TICK" });
    const activity = () => send({ type: "ACTIVITY" });
    window.addEventListener("popstate", reset);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", tick);
    document.addEventListener("visibilitychange", tick);
    document.addEventListener("keydown", activity);
    document.addEventListener("click", activity);
    document.addEventListener("wheel", activity, { passive: true });
    return () => {
      window.removeEventListener("popstate", reset);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", tick);
      document.removeEventListener("visibilitychange", tick);
      document.removeEventListener("keydown", activity);
      document.removeEventListener("click", activity);
      document.removeEventListener("wheel", activity);
    };
  }, [send]);

  return { view: state.view, send, expiring };
}
