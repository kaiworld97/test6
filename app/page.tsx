"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, choose, Home, Shell, Title, type TextSize } from "../src/components/Shell";
import { CoachFlow } from "../src/components/CoachFlow";
import { InputReview } from "../src/components/InputReview";
import { Review } from "../src/components/Review";
import { Help, Recovery } from "../src/components/Recovery";
import { ScamDrillFlow } from "../src/components/ScamDrill";
import { useSession } from "../src/components/useSession";
import { takeInterruptedAnalysis } from "../src/services/analysis-recovery";
import s from "../src/components/ui.module.css";

const steps = ["입력 확인 중", "원문 대조 중", "확인 내용 정리 중"];

type ExtraMode =
  | { kind: "core" }
  | { kind: "coach"; selectedId: string | null }
  | { kind: "scam"; selectedId: string | null };

function PracticeSteps({ retry }: { retry: boolean }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const second = window.setTimeout(() => setIndex(1), 800);
    const third = window.setTimeout(() => setIndex(2), 1600);
    return () => {
      window.clearTimeout(second);
      window.clearTimeout(third);
    };
  }, []);
  return <>
    <span className={s.spinner} aria-hidden="true" />
    <span>{retry ? "마지막 재시도" : "연습용"} · {index + 1}/{steps.length} {steps[index]}</span>
  </>;
}

function CoreScreen({ view, send, onFinishReady }: ReturnType<typeof useSession> & { onFinishReady: () => void }) {
  switch (view.screen) {
    case "HOME": return null;
    case "INPUT": return <InputReview input={view.input} send={send} />;
    case "PROCESSING":
    case "REVIEW_PENDING": {
      const waiting = view.screen === "REVIEW_PENDING";
      return <>
        <div className={s.status} role="status" aria-live="polite">
          {waiting ? "연습용 · 확인 대기" : <PracticeSteps key={view.attempt.attemptId} retry={!!view.attempt.retriesUsed} />}
        </div>
        <Title>{waiting ? "아직 확인이 끝나지 않았어요" : "안내문을 확인하고 있어요"}</Title>
        <div className={s.card}>
          {waiting ? "이 예제는 확인이 끝나지 않아 정리한 내용을 보여 드리지 않아요. 저절로 넘어가지 않으니 그만하셔도 돼요."
            : "가상 안내문을 미리 써 둔 정리와 비교하는 연습이에요. 한 번에 최대 30초가 걸려요."}
        </div>
        <Button onClick={() => send({ type: "CANCEL" })}>확인 그만하기</Button>
      </>;
    }
    case "READY":
    case "EVIDENCE": return <Review view={view} send={send} />;
    case "HOLD":
    case "ERROR_INPUT":
    case "ERROR_RETRYABLE": return <Recovery view={view} send={send} />;
    case "HELP": return <Help fromHome={view.previous.screen === "HOME"} send={send} />;
    case "FINISH_CONFIRM": {
      const prev = view.previous.screen === "HELP" ? view.previous.previous.screen : view.previous.screen;
      const fromReady = prev === "READY" || prev === "EVIDENCE";
      return <>
        <Title>안내문 확인을 마칠까요?</Title>
        <p>처음으로 돌아가면 입력한 내용과 정리한 내용이 사라져요. 실제 신청이나 납부가 완료되는 것은 아니에요.</p>
        <Button variant="primary" onClick={() => {
          if (fromReady) onFinishReady();
          send({ type: "END" });
        }}>처음으로 돌아가기</Button>
        <Button onClick={() => send({ type: "BACK" })}>이전 화면으로 돌아가기</Button>
      </>;
    }
    case "CANCELLED": return <>
      <Title>안내문 확인을 멈췄어요</Title>
      <p>이전 요청은 취소했어요. 결과가 늦게 도착해도 표시하지 않아요.</p>
      <Button variant="primary" onClick={() => send({ type: "BACK" })}>처음으로 돌아가기</Button>
      <Button onClick={() => choose(send, "practice")}>새 연습용 안내문 보기</Button>
    </>;
  }
}

export default function Page() {
  const session = useSession();
  const { send } = session;
  const [textSize, setTextSize] = useState<TextSize>("normal");
  const [mode, setMode] = useState<ExtraMode>({ kind: "core" });
  const [completedNotices, setCompletedNotices] = useState<ReadonlySet<string>>(() => new Set());
  const [completedScams, setCompletedScams] = useState<ReadonlySet<string>>(() => new Set());
  const wasExpiring = useRef(false);

  const markNoticeDone = useCallback((id: string) => {
    setCompletedNotices(prev => (prev.has(id) ? prev : new Set([...prev, id])));
  }, []);

  const markScamDone = useCallback((id: string) => {
    setCompletedScams(prev => (prev.has(id) ? prev : new Set([...prev, id])));
  }, []);

  useEffect(() => {
    const method = takeInterruptedAnalysis();
    if (window.location.hash !== "#practice") {
      if (method) send({ type: "SELECT", method, interrupted: true, sessionId: crypto.randomUUID(), revision: crypto.randomUUID() });
      return;
    }
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search);
    choose(send, "practice");
  }, [send]);

  useEffect(() => {
    const resetExtra = () => setMode({ kind: "core" });
    window.addEventListener("popstate", resetExtra);
    window.addEventListener("pagehide", resetExtra);
    return () => {
      window.removeEventListener("popstate", resetExtra);
      window.removeEventListener("pagehide", resetExtra);
    };
  }, []);

  useEffect(() => {
    if (wasExpiring.current && !session.expiring && document.activeElement === document.body) {
      document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
    }
    wasExpiring.current = !!session.expiring;
  }, [session.expiring]);

  const inCore = session.view.screen !== "HOME";
  const screenKey = inCore
    ? session.view.screen === "INPUT" ? "INPUT:" + session.view.input.method : session.view.screen
    : mode.kind === "coach"
      ? (mode.selectedId ? `COACH:${mode.selectedId}` : "COACH_LIST")
      : mode.kind === "scam"
        ? (mode.selectedId ? `SCAM:${mode.selectedId}` : "SCAM_LIST")
        : "HOME";

  return (
    <Shell screen={screenKey} textSize={textSize} onTextSize={setTextSize}>
      {session.expiring && <div role="alert" className={s.warning}>
        <strong>조금 뒤 처음 화면으로 돌아가요.</strong>
        <p>{session.expiring.extendable
          ? "한동안 아무것도 누르지 않으면 입력한 내용을 지워요. 더 보시려면 아래 버튼을 눌러 주세요."
          : "연습을 시작한 지 30분이 다 되어 가요. 입력한 내용은 곧 지워져요."}</p>
        {session.expiring.extendable && <Button onClick={() => send({ type: "ACTIVITY" })}>계속 볼게요</Button>}
      </div>}
      {inCore ? (
        <CoreScreen {...session} onFinishReady={() => markNoticeDone("SYN-01")} />
      ) : mode.kind === "coach" ? (
        <CoachFlow
          selectedId={mode.selectedId}
          completedIds={completedNotices}
          onSelect={id => setMode({ kind: "coach", selectedId: id })}
          onComplete={markNoticeDone}
          onBackToList={() => setMode({ kind: "coach", selectedId: null })}
          onHome={() => setMode({ kind: "core" })}
        />
      ) : mode.kind === "scam" ? (
        <ScamDrillFlow
          selectedId={mode.selectedId}
          completedIds={completedScams}
          onSelect={id => setMode({ kind: "scam", selectedId: id })}
          onComplete={markScamDone}
          onBackToList={() => setMode({ kind: "scam", selectedId: null })}
          onHome={() => setMode({ kind: "core" })}
        />
      ) : (
        <Home
          send={send}
          completedNotices={completedNotices.size}
          completedScams={completedScams.size}
          onOpenCoach={() => setMode({ kind: "coach", selectedId: null })}
          onOpenScam={() => setMode({ kind: "scam", selectedId: null })}
        />
      )}
    </Shell>
  );
}
