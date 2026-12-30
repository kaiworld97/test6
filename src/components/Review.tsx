import { useState } from "react";
import { fields } from "../domain/documents";
import { practiceLibrary } from "../domain/practice-library";
import type { View } from "../domain/session";
import { ActionCardModal } from "./ActionCard";
import { Icon } from "./Artwork";
import { GlossaryBox } from "./GlossaryBox";
import { CopyQuestions } from "./Questions";
import { ReadAloud } from "./ReadAloud";
import { Button, Title } from "./Shell";
import type { Send } from "./useSession";
import s from "./ui.module.css";

function FakeDate() {
  return <span className={s.badge}>가상 날짜</span>;
}

function More({ send }: { send: Send }) {
  return <details className={s.disclosure}>
    <summary>더 궁금해요</summary>
    <div className={s.actions}>
      <CopyQuestions />
      <Button onClick={() => send({ type: "HELP" })}>공식 기관 확인 방법</Button>
      <Button onClick={() => send({ type: "REPORT" })}>내용이 다른 것 같아요</Button>
    </div>
  </details>;
}

const syn01ActionCard = practiceLibrary[0].actionCard;

export function Review({ view, send }: { view: Extract<View, { screen: "READY" | "EVIDENCE" }>; send: Send }) {
  const [showCard, setShowCard] = useState(false);
  const selected = view.screen === "EVIDENCE" ? view.field : null;
  const quote = selected && view.fields[selected].evidence;
  const start = quote ? view.source.indexOf(quote) : -1;
  return <>
    {selected && quote ? <>
      <Title>안내문에서 찾은 곳이에요</Title>
      <div className={s.status}>{fields[selected]} · {view.fields[selected].text}{selected === "deadline" && <FakeDate />}</div>
      <section className={s.card}>
        <h2>연습용 안내문</h2>
        <p className={s.source}>{view.source.slice(0, start)}<mark>{quote}</mark>{view.source.slice(start + quote.length)}</p>
      </section>
      <p className={s.muted}>노란색 바탕에 밑줄 친 문장이 ‘{fields[selected]}’이 적힌 곳이에요.</p>
      <Button variant="primary" onClick={() => send({ type: "BACK" })}><Icon name="back" />정리한 내용으로 돌아가기</Button>
      <GlossaryBox source={view.source} />
      <ReadAloud text={view.source} />
    </> : <>
      <Title>쉽게 정리했어요</Title>
      <section className={s.brief} aria-label="세 줄 요약">
        <h2><Icon name="check" />예제 안내문 요약</h2>
        <div className={s.summaryLine}><span>대상</span><p>{view.fields.audience.text}</p></div>
        <div className={s.summaryLine}><span>기한</span><div><p><strong>{view.fields.deadline.text}</strong></p><FakeDate /></div></div>
        <div className={s.summaryLine}><span>할 일</span><p>{view.fields.action.text}</p></div>
      </section>
      <div className={s.fields}>
        <h2>항목을 눌러 원문과 비교하세요</h2>
        {(["deadline", "purpose", "audience", "action"] as const).map(field => <button key={field} className={s.field} onClick={() => send({ type: "EVIDENCE", field })}>
          <span>{fields[field]}</span><strong>{view.fields[field].text}{field === "deadline" && <FakeDate />}</strong>
          <span className={s.read}>안내문에서 찾기<Icon name="next" /></span>
        </button>)}
      </div>
    </>}
    <p>예제의 날짜는 실제 신청 기한이 아니에요. 개인 자격이나 신청 완료를 뜻하지 않아요.</p>
    <div className={s.actions}>
      <Button variant={selected ? "secondary" : "primary"} onClick={() => send({ type: "FINISH" })}>안내문 확인 마치기</Button>
      {!selected && <Button onClick={() => setShowCard(true)}><Icon name="card" />큰 글씨 할 일 카드 보기</Button>}
      {!selected && <ReadAloud
        text={`쉽게 정리한 내용이에요. 목적은 ${view.fields.purpose.text}. 대상은 ${view.fields.audience.text}. 기한은 ${view.fields.deadline.text}. 해야 할 일은 ${view.fields.action.text}.`}
        label="정리한 내용 소리로 듣기"
      />}
      <More send={send} />
    </div>
    {showCard && <ActionCardModal data={syn01ActionCard} onClose={() => setShowCard(false)} />}
  </>;
}
