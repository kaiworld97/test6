import { useCallback, useEffect, useReducer } from "react";
import { flushSync } from "react-dom";
import { home, reducer, expiry, type Action } from "../domain/session";
import { startAttempt } from "../services/mock";

export type Send = (action: Action) => void;

export function useSession() {
  const [state, dispatch] = useReducer(reducer, home);
  const send = useCallback<Send>(action => dispatch({ action, now: Date.now() }), []);
  const attempt = state.view.screen === "PROCESSING" ? state.view.attempt : null;
  const deadline = state.session && expiry(state.session);

  useEffect(() => {
    if (attempt) return startAttempt(attempt, send);
  }, [attempt, send]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(() => send({ type: "TICK" }), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, send]);

  useEffect(() => {
    const reset = () => flushSync(() => send({ type: "RESET" }));
    const tick = () => send({ type: "TICK" });
    const activity = () => send({ type: "ACTIVITY" });
    window.addEventListener("popstate", reset);
    window.addEventListener("pagehide", reset);
    window.addEventListener("pageshow", tick);
    document.addEventListener("visibilitychange", tick);
    document.addEventListener("keydown", activity);
    document.addEventListener("pointerdown", activity);
    document.addEventListener("wheel", activity, { passive: true });
    return () => {
      window.removeEventListener("popstate", reset);
      window.removeEventListener("pagehide", reset);
      window.removeEventListener("pageshow", tick);
      document.removeEventListener("visibilitychange", tick);
      document.removeEventListener("keydown", activity);
      document.removeEventListener("pointerdown", activity);
      document.removeEventListener("wheel", activity);
    };
  }, [send]);

  return { view: state.view, send };
}
