import { fields, fieldKeys } from "../domain/documents";
import type { View } from "../domain/session";
import { Icon } from "./Artwork";
import { CopyQuestions } from "./Questions";
import { Button, Title } from "./Shell";
import type { Send } from "./useSession";
import s from "./ui.module.css";

export function Review({ view, send }: { view: Extract<View, { screen: "READY" | "EVIDENCE" }>; send: Send }) {
  const selected = view.screen === "EVIDENCE" ? view.field : null;
  const quote = selected && view.fields[selected].evidence;
  const start = quote ? view.source.indexOf(quote) : -1;
  return <>
    {selected && quote ? <>
      <Title>원문을 확인해 보세요</Title>
      <div className={s.status}>{fields[selected]} · {view.fields[selected].text}</div>
      <section className={s.card}>
        <h2>연습용 원문</h2>
        <p className={s.source}>{view.source.slice(0, start)}<mark>{quote}</mark>{view.source.slice(start + quote.length)}</p>
      </section>
      <p className={s.muted}>밑줄 친 문구가 ‘{fields[selected]}’의 근거예요.</p>
      <Button variant="primary" onClick={() => send({ type: "BACK" })}><Icon name="back" />해설로 돌아가기</Button>
    </> : <>
      <Title>해설 예시가 준비됐어요</Title>
      <section className={s.brief} aria-label="세 줄 요약">
        <h2><Icon name="check" />예제 원문과 일치해요</h2>
        <p>{view.fields.audience.text}</p>
        <p><strong>{view.fields.deadline.text}</strong></p>
        <p>{view.fields.action.text}</p>
      </section>
      <p className={s.muted}>가상 안내문으로 미리 만든 해설이에요. 각 항목을 눌러 원문과 비교해 보세요.</p>
      <div className={s.fields}>
        {fieldKeys.map(field => <button key={field} className={s.field} onClick={() => send({ type: "EVIDENCE", field })}>
          <span>{fields[field]}</span><strong>{view.fields[field].text}</strong>
          <span className={s.read}>원문 근거 보기<Icon name="next" /></span>
        </button>)}
      </div>
    </>}
    <p>예제의 날짜는 실제 신청 기한이 아니에요. 개인 자격이나 신청 완료를 뜻하지 않아요.</p>
    <div className={s.actions}>
      <Button variant={selected ? "secondary" : "primary"} onClick={() => send({ type: "FINISH" })}>안내문 확인 마치기</Button>
      <Button onClick={() => send({ type: "HELP" })}>확인이 더 필요해요</Button>
      {!selected && <CopyQuestions />}
      <Button variant="plain" onClick={() => send({ type: "REPORT" })}>내용이 다른 것 같아요</Button>
    </div>
  </>;
}
