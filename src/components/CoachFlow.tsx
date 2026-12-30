import { useState } from "react";
import { fields, fieldKeys, type Field } from "../domain/documents";
import { noticeSentences, practiceLibrary, type PracticeNotice } from "../domain/practice-library";
import { ActionCardModal } from "./ActionCard";
import { Icon } from "./Artwork";
import { GlossaryBox } from "./GlossaryBox";
import { ReadAloud } from "./ReadAloud";
import { Button, Title } from "./Shell";
import s from "./ui.module.css";

type Props = {
  selectedId: string | null;
  completedIds: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onComplete: (id: string) => void;
  onBackToList: () => void;
  onHome: () => void;
};

function QuizAndResult({ notice, onComplete, onBackToList, onHome }: {
  notice: PracticeNotice;
  onComplete: (id: string) => void;
  onBackToList: () => void;
  onHome: () => void;
}) {
  const [stage, setStage] = useState<"quiz" | "result">("quiz");
  const [picked, setPicked] = useState<number | null>(null);
  const [activeField, setActiveField] = useState<Field | null>(null);
  const [showCard, setShowCard] = useState(false);

  const sentences = noticeSentences(notice.source);
  const targetEvidence = notice.fields[notice.quiz.field].evidence;
  const isCorrect = picked !== null && sentences[picked]?.includes(targetEvidence);

  function pickSentence(index: number) {
    setPicked(index);
    if (sentences[index]?.includes(targetEvidence)) {
      onComplete(notice.id);
    }
  }

  function openResult() {
    onComplete(notice.id);
    setStage("result");
  }

  const quote = activeField ? notice.fields[activeField].evidence : null;
  const start = quote ? notice.source.indexOf(quote) : -1;

  if (stage === "quiz") {
    return <>
      <div className={s.status}>{notice.category} · 스스로 찾기 연습</div>
      <Title>{notice.title}</Title>
      <p className={s.muted}>{notice.quiz.question}</p>
      <div className={s.options} role="group" aria-label="안내문 문장 고르기">
        {sentences.map((line, index) => {
          const chosen = picked === index;
          const right = chosen && line.includes(targetEvidence);
          return (
            <button
              key={line}
              type="button"
              className={`${s.sentence} ${chosen ? (right ? s.sentenceRight : s.sentenceWrong) : ""}`}
              aria-pressed={chosen}
              onClick={() => pickSentence(index)}
            >
              {line}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        isCorrect ? (
          <div role="status" aria-live="polite" className={s.brief}>
            <h2><Icon name="check" />정답이에요! 안내문에서 잘 찾았어요.</h2>
            <p><strong>{fields[notice.quiz.field]}:</strong> {notice.fields[notice.quiz.field].text}</p>
            <Button variant="primary" onClick={openResult}>전체 정리와 할 일 카드 보기</Button>
          </div>
        ) : (
          <div role="status" aria-live="polite" className={s.warning}>
            <strong>다시 한 번 찾아볼까요?</strong>
            <p>{notice.quiz.hint}</p>
          </div>
        )
      )}
      <GlossaryBox source={notice.source} />
      <ReadAloud text={notice.source} />
      <div className={s.actions}>
        {!isCorrect && <Button onClick={openResult}>어려워요 · 바로 정리 보기</Button>}
        <Button onClick={onBackToList}><Icon name="back" />다른 안내문 고르기</Button>
        <Button variant="plain" onClick={onHome}>처음으로 돌아가기</Button>
      </div>
    </>;
  }

  return <>
    <div className={s.status}>{notice.category} · 정리 완료</div>
    <Title>{notice.title}</Title>
    <section className={s.brief} aria-label="세 줄 요약">
      <h2><Icon name="check" />핵심 내용을 정리했어요</h2>
      <p>{notice.fields.audience.text}</p>
      <p><strong>{notice.fields.deadline.text}</strong></p>
      <span className={s.badge}>가상 날짜</span>
      <p>{notice.fields.action.text}</p>
    </section>
    <p className={s.muted}>항목을 누르면 아래 안내문에서 해당 문장이 노랗게 표시돼요.</p>
    <div className={s.fields}>
      {fieldKeys.map(field => (
        <button
          key={field}
          type="button"
          className={s.field}
          aria-pressed={activeField === field}
          onClick={() => setActiveField(activeField === field ? null : field)}
        >
          <span>{fields[field]}</span>
          <strong>{notice.fields[field].text}{field === "deadline" && <span className={s.badge}>가상 날짜</span>}</strong>
          <span className={s.read}>{activeField === field ? "표시 중" : "안내문에서 찾기"}<Icon name="next" /></span>
        </button>
      ))}
    </div>
    <section className={s.card} aria-label="연습용 안내문 원문">
      <h2>연습용 안내문</h2>
      <p className={s.source}>
        {quote && start >= 0
          ? <>{notice.source.slice(0, start)}<mark>{quote}</mark>{notice.source.slice(start + quote.length)}</>
          : notice.source}
      </p>
    </section>
    <GlossaryBox source={notice.source} />
    <ReadAloud
      text={`${notice.title}. 목적은 ${notice.fields.purpose.text}. 대상은 ${notice.fields.audience.text}. 기한은 ${notice.fields.deadline.text}. 해야 할 일은 ${notice.fields.action.text}.`}
      label="정리한 내용 소리로 듣기"
    />
    <p>가상 안내문이에요. 실제 신청 기한이나 개인 자격 확인이 아니에요.</p>
    <div className={s.actions}>
      <Button variant="primary" onClick={() => setShowCard(true)}><Icon name="card" />큰 글씨 할 일 카드 보기</Button>
      <Button onClick={onBackToList}><Icon name="back" />다른 안내문 연습하기</Button>
      <Button variant="plain" onClick={onHome}>처음으로 돌아가기</Button>
    </div>
    {showCard && <ActionCardModal data={notice.actionCard} onClose={() => setShowCard(false)} />}
  </>;
}

export function CoachFlow({ selectedId, completedIds, onSelect, onComplete, onBackToList, onHome }: Props) {
  const notice = selectedId ? practiceLibrary.find(item => item.id === selectedId) : undefined;
  if (notice) {
    return <QuizAndResult key={notice.id} notice={notice} onComplete={onComplete} onBackToList={onBackToList} onHome={onHome} />;
  }

  return <>
    <Title>생활 안내문 스스로 찾기</Title>
    <div className={s.status} role="status">
      연습 진행 · {practiceLibrary.length}개 중 {completedIds.size}개 완료
    </div>
    <p className={s.muted}>실생활에서 자주 받는 가상 안내문 9종이에요. 안내문을 읽고 기한이나 할 일을 직접 찾아보세요. 진행 기록은 새로고침하면 초기화돼요.</p>
    <div className={s.fields}>
      {practiceLibrary.map(item => {
        const done = completedIds.has(item.id);
        return (
          <button key={item.id} type="button" className={s.field} onClick={() => onSelect(item.id)}>
            <span>{item.category}{done ? " · 연습함" : ""}</span>
            <strong>{item.title}</strong>
            <span className={s.read}>{done ? "다시 보기" : "연습하기"}<Icon name="next" /></span>
          </button>
        );
      })}
    </div>
    <Button variant="plain" onClick={onHome}><Icon name="back" />처음으로 돌아가기</Button>
  </>;
}
