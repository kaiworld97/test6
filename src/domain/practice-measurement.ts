import { expiry, home, reducer, type State } from "./session";

export type PracticeEvent =
  | { event: "explanation_start" }
  | { event: "explanation_view" }
  | { event: "explanation_hold" }
  | { event: "evidence_view" }
  | { event: "official_help_view" }
  | { event: "task_complete"; path_type: "ready" | "hold" };

type MeasuredSession = { flow: State; events: readonly PracticeEvent[] };
export const measuredHome: MeasuredSession = { flow: home, events: [] };

export function measuredReducer(state: MeasuredSession, update: Parameters<typeof reducer>[1]): MeasuredSession {
  const flow = reducer(state.flow, update);
  if (flow === state.flow) return state;
  const before = state.flow.view;
  const after = flow.view;
  let events = state.events;

  if (update.action.type === "SELECT" || update.action.type === "RESET" || after.screen === "CANCELLED") {
    return { flow, events: [] };
  }

  function record(event: PracticeEvent) {
    if (!events.some(item => item.event === event.event)) events = [...events, event];
  }

  if (update.action.type === "SUBMIT" && before.screen === "INPUT" &&
      (after.screen === "PROCESSING" || after.screen === "HOLD")) {
    record({ event: "explanation_start" });
  }
  if (after.screen === "READY") record({ event: "explanation_view" });
  if (after.screen === "HOLD") record({ event: "explanation_hold" });
  if (after.screen === "EVIDENCE") record({ event: "evidence_view" });
  if (after.screen === "HELP" && after.previous.screen === "HOLD") record({ event: "official_help_view" });

  if (after.screen === "HOME") {
    if (before.screen !== "FINISH_CONFIRM" || update.action.type !== "END" ||
        !state.flow.session || update.now >= expiry(state.flow.session)) return { flow, events: [] };
    const previous = before.previous.screen === "HELP" ? before.previous.previous.screen : before.previous.screen;
    if ((previous === "READY" || previous === "EVIDENCE") && events.some(event => event.event === "evidence_view")) {
      record({ event: "task_complete", path_type: "ready" });
    }
    if (previous === "HOLD" && events.some(event => event.event === "official_help_view")) {
      record({ event: "task_complete", path_type: "hold" });
    }
  }
  return { flow, events };
}
