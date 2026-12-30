import { errors, practiceText } from "../domain/documents";
import type { View } from "../domain/session";
import { Button, choose, Title } from "./Shell";
import { CopyQuestions, questions } from "./Questions";
import type { Send } from "./useSession";
import s from "./ui.module.css";

const holds = {
  date: ["날짜를 확정하기 어려워요.", "‘다음 주 금요일’이라고 적혀 있지만 작성일이 없어요. 정확한 마감일은 안내문을 보낸 기관에 확인해 주세요."],
  risk: ["여기서 확인하지 않는 것이 안전해요.", "계좌 정보나 인증 정보를 요구하는 안내예요. 정보를 입력하거나 보내지 말고 기관에 직접 확인해 주세요."],
  mismatch: ["안내문과 정리한 내용이 다를 수 있어요.", "내용이 맞는지 확인할 때까지 정리한 내용을 보여 드리지 않아요. 안내문을 다시 살펴보거나 기관에 문의해 주세요."],
  unknown: ["등록된 안내문이 아니에요.", "이 글은 연습용 예제와 일치하지 않아 정리한 내용을 보여 드릴 수 없어요. 실제 안내문은 아직 읽지 못해요."],
};
const failures = {
  TIMEOUT: "30초 안에 확인하지 못했어요.",
  NETWORK: "연결이 끊긴 상황을 연습하고 있어요.",
  PROCESS_FAILED: "확인 중 문제가 생겼어요.",
};

export function Recovery({ view, send }: { view: Extract<View, { screen: "HOLD" | "ERROR_INPUT" | "ERROR_RETRYABLE" }>; send: Send }) {
  const hold = view.screen === "HOLD" && view.reason;
  const retry = view.screen === "ERROR_RETRYABLE";
  const alternate = view.screen === "ERROR_INPUT" || hold === "unknown";
  return <>
    <div role="alert" className={s.alert}>
      <span>{hold ? "안전 안내" : retry ? "연결 문제 (연습)" : "입력 확인"}</span>
      <Title>{hold ? holds[hold][0] : retry ? "지금은 안내문을 확인하지 못했어요" : "안내문을 다시 확인해 주세요."}</Title>
    </div>
    <div className={s.warning}>
      {view.screen === "ERROR_INPUT" ? errors[view.error] : retry ? failures[view.code] : holds[view.reason][1]}
      {retry && <p><strong>{view.attempt.retriesUsed ? "다시 시도할 수 있는 횟수를 모두 썼어요." : "한 번만 다시 시도할 수 있어요."}</strong></p>}
    </div>
    {hold === "mismatch" && <details className={s.card}><summary>안내문 다시 보기</summary><p className={s.source}>{practiceText("NORMAL")}</p></details>}
    <div className={s.actions}>
      {retry && !view.attempt.retriesUsed && <Button variant="primary" onClick={() => send({ type: "RETRY", attemptId: crypto.randomUUID() })}>다시 시도하기 (1회 남음)</Button>}
      {alternate && <>
        <Button variant="primary" onClick={() => choose(send, "practice")}>연습용 안내문 보기</Button>
        <Button onClick={() => choose(send, "photo")}>사진 다시 선택하기</Button>
        <Button onClick={() => choose(send, "text")}>글자로 확인하기</Button>
      </>}
      {retry && <Button onClick={() => choose(send, "text")}>다른 방법으로 확인하기</Button>}
      <Button variant={hold && !alternate ? "primary" : "secondary"} onClick={() => send({ type: "HELP" })}>공식 기관 확인 방법</Button>
      <Button variant="plain" onClick={() => send({ type: "FINISH" })}>{retry ? "그만하기" : "안내문 확인 마치기"}</Button>
    </div>
  </>;
}

export function Help({ fromHome, send }: { fromHome: boolean; send: Send }) {
  return <>
    <Title>{fromHome ? "어떻게 사용하나요?" : "공식 기관 확인 방법"}</Title>
    {fromHome && <p>사진에서 글자를 읽거나 안내문을 붙여 넣으세요. ‘쉬운 말로 정리하기’를 누르면 모델을 받지 않고 관련 문장을 볼 수 있어요. 결과는 원본과 비교하세요.</p>}
    <section className={s.card}>
      <h2>안내문을 보낸 기관에 물어보세요</h2>
      <p>평소 이용하던 공식 홈페이지나 대표번호, 방문 창구를 이용하세요. 출처를 모르는 문자 속 링크나 연락처는 이용하지 마세요.</p>
      <ol>{questions.map(question => <li key={question}>{question}</li>)}</ol>
      <CopyQuestions listed />
    </section>
    <p className={s.muted}>연습 예제에는 미리 작성한 해설을 사용해요. 일반 안내문 정리는 참고용이며 사람이 검토하지 않아요.</p>
    <Button variant="primary" onClick={() => send({ type: "BACK" })}>이전 화면으로 돌아가기</Button>
    {!fromHome && <Button onClick={() => send({ type: "FINISH" })}>안내문 확인 마치기</Button>}
  </>;
}
