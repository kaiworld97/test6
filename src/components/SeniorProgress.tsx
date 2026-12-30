import { Icon } from "./Artwork";
import { Button } from "./Shell";
import s from "./ui.module.css";

export type ProgressStep = {
  label: string;
  done: boolean;
  active: boolean;
};

/**
 * Senior-friendly waiting panel: clearly explains WHAT is happening, WHY it takes a moment,
 * which step we are on, and gives one large button to stop anytime.
 */
export function SeniorProgress({
  title,
  reason,
  percent,
  steps,
  onStop,
  stopLabel = "잠깐 멈추기",
}: {
  title: string;
  reason: string;
  percent?: number;
  steps: readonly ProgressStep[];
  onStop?: () => void;
  stopLabel?: string;
}) {
  return (
    <div className={s.progressPanel} role="status" aria-live="polite">
      <div className={s.progressHead}>
        <span className={s.spinner} aria-hidden="true" />
        <strong>{title}{typeof percent === "number" ? ` (${percent}%)` : ""}</strong>
      </div>
      {typeof percent === "number" && (
        <progress className={s.meter} value={percent} max={100} aria-label={title} />
      )}
      <p className={s.progressReason}>{reason}</p>
      <ol className={s.stepList}>
        {steps.map(step => (
          <li
            key={step.label}
            className={step.done ? s.stepDone : step.active ? s.stepActive : s.stepPending}
          >
            <span className={s.stepMark} aria-hidden="true">
              {step.done ? <Icon name="check" /> : step.active ? "●" : "○"}
            </span>
            <span>{step.label}</span>
          </li>
        ))}
      </ol>
      {onStop && <Button onClick={onStop}>{stopLabel}</Button>}
    </div>
  );
}

/** Simple 2- or 3-step horizontal guide showing seniors where they are in the flow. */
export function FlowSteps({ labels, current }: { labels: readonly string[]; current: number }) {
  return (
    <ol className={s.flowBar} aria-label="진행 순서">
      {labels.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={done ? s.flowDone : active ? s.flowActive : s.flowPending}
          >
            <span>{done ? "✓" : index + 1}</span>
            <strong>{label}</strong>
          </li>
        );
      })}
    </ol>
  );
}
