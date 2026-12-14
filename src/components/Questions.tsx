import { useEffect, useState } from "react";
import { Button } from "./Shell";
import s from "./ui.module.css";

export const questions = ["누가 대상인가요?", "정확한 마감일은 언제인가요?", "무엇을 준비하고 어디로 가야 하나요?"];

export function CopyQuestions({ listed = false }: { listed?: boolean }) {
  const [state, setState] = useState<"idle" | "copying" | "done" | "failed">("idle");
  useEffect(() => {
    if (state !== "done") return;
    const timer = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    setState("copying");
    try {
      await navigator.clipboard.writeText(questions.join("\n"));
      setState("done");
    } catch {
      setState("failed");
    }
  }

  return <>
    <Button onClick={copy} disabled={state === "copying" || state === "done"}>기관에 물어볼 질문 복사하기</Button>
    <div role="status" aria-live="polite" className={s.toast}>{state === "done" && "질문 3개를 복사했어요."}</div>
    {state === "failed" && <div className={s.warning} role="alert">
      복사가 안 돼요. {listed ? "위" : "아래"} 질문을 직접 선택해 주세요.
      {!listed && <p className={s.source}>{questions.join("\n")}</p>}
    </div>}
  </>;
}
