"use client";

import { useEffect, useState } from "react";
import { Button, choose, Home, Shell, Title } from "../src/components/Shell";
import { InputReview } from "../src/components/InputReview";
import { Review } from "../src/components/Review";
import { Help, Recovery } from "../src/components/Recovery";
import { useSession } from "../src/components/useSession";
import s from "../src/components/ui.module.css";

const steps = ["입력 확인 중", "원문 대조 중", "확인 내용 정리 중"];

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

function Screen({ view, send }: ReturnType<typeof useSession>) {
  switch (view.screen) {
    case "HOME": return <Home send={send} />;
    case "INPUT": return <InputReview input={view.input} send={send} />;
    case "PROCESSING":
    case "REVIEW_PENDING": {
      const waiting = view.screen === "REVIEW_PENDING";
      return <>
        <div className={s.status} role="status" aria-live="polite">
          {waiting ? "연습용 · 승인 대기" : <PracticeSteps key={view.attempt.attemptId} retry={!!view.attempt.retriesUsed} />}
        </div>
        <Title>{waiting ? "승인을 기다리고 있어요" : "안내문을 확인하고 있어요"}</Title>
        <div className={s.card}>
          {waiting ? "이 예제는 승인되지 않아 해설을 보여 드리지 않아요. 자동으로 승인되지 않으니 확인을 그만해도 돼요."
            : "가상 안내문과 미리 작성한 해설을 대조하는 연습이에요. 한 번에 최대 30초가 걸려요."}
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
    case "FINISH_CONFIRM": return <>
      <Title>안내문 확인을 마칠까요?</Title>
      <p>처음으로 돌아가면 입력한 내용과 해설이 사라져요. 실제 신청이나 납부가 완료되는 것은 아니에요.</p>
      <Button variant="primary" onClick={() => send({ type: "END" })}>처음으로 돌아가기</Button>
      <Button onClick={() => send({ type: "BACK" })}>이전 화면으로 돌아가기</Button>
    </>;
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
  useEffect(() => {
    if (window.location.hash !== "#practice") return;
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search);
    choose(send, "practice");
  }, [send]);
  return <Shell screen={session.view.screen}><Screen {...session} /></Shell>;
}
