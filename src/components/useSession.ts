import { useCallback, useEffect, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import { home, reducer, expiry, type Action, type State } from "../domain/session";
import { startAttempt } from "../services/mock";

export type Send = (action: Action) => void;

type Progress = { flow: State; events: string[] };
function progress(prev: Progress, step: { action: Action; now: number }): Progress {
  const flow = reducer(prev.flow, step);
  if (flow === prev.flow) return prev;
  const from = prev.flow.view;
  const to = flow.view;
  const action = step.action.type;
  if (action === "SELECT" || action === "RESET" || to.screen === "CANCELLED") return { flow, events: [] };
  let events = prev.events;
  function add(name: string) {
    if (!events.includes(name)) events = [...events, name];
  }
  if (action === "SUBMIT" && from.screen === "INPUT" && (to.screen === "PROCESSING" || to.screen === "HOLD")) add("explanation_start");
  if (to.screen === "READY") add("explanation_view");
  if (to.screen === "HOLD") add("explanation_hold");
  if (to.screen === "EVIDENCE") add("evidence_view");
  if (to.screen === "HELP" && to.previous.screen === "HOLD") add("official_help_view");
  if (to.screen === "HOME") {
    if (from.screen !== "FINISH_CONFIRM" || action !== "END" || !prev.flow.session || step.now >= expiry(prev.flow.session))
      return { flow, events: [] };
    const last = from.previous.screen === "HELP" ? from.previous.previous.screen : from.previous.screen;
    if ((last === "READY" || last === "EVIDENCE") && events.includes("evidence_view")) add("ready");
    if (last === "HOLD" && events.includes("official_help_view")) add("hold");
  }
  return { flow, events };
}

export function useSession() {
  const [{ flow: state, events }, dispatch] = useReducer(progress, { flow: home, events: [] });
  const sent = useRef(0);
  useEffect(() => {
    for (const detail of events.slice(sent.current)) {
      window.dispatchEvent(new CustomEvent("easy-life-step", { detail }));
    }
    sent.current = events.length;
  }, [events]);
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
